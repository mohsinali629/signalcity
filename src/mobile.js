const setup = [
  'Register the phones',
  'Call Bilal',
  'Locate the receiver',
  'Reserve voice quality',
  'Answer and confirm',
  'Trace speech both ways',
  'Release voice resources',
]
export const mobileLabs = {
  S08: {
    title: 'A voice call over LTE',
    summary:
      'Call Bilal from the west bank and follow the voice bearer across the packet core.',
    stops: setup,
    variants: {
      lte: 'LTE · idle receiver',
      active: 'Already radio-connected',
      offline: 'Receiver unreachable',
      unregistered: 'Missing IMS registration',
    },
    question: 'Can mobile data work when calling fails?',
    answer:
      'Yes. IP connectivity can remain active without registration with the IP Multimedia Subsystem (IMS).',
  },
  S09: {
    title: 'Standalone 5G voice',
    summary:
      'Compare Voice over New Radio (VoNR), LTE fallback and LTE-anchored 5G.',
    stops: setup,
    variants: {
      nr: 'Standalone · VoNR',
      fallback: 'VoNR off · LTE fallback',
      blocked: 'VoNR off · no fallback',
      nsa: 'Non-standalone · LTE anchor',
    },
    question: 'Does a 5G icon identify the voice path?',
    answer:
      'Voice availability, registration and the deployment profile determine which radio and core carry speech.',
  },
  S10: {
    title: 'The moving call',
    summary:
      'Ride across the bridge with Bilal. Watch signal power, handover and speech continuity.',
    stops: [
      'Board the bus',
      'Pass the obstruction',
      'Compare the cells',
      'Prepare the target',
      'Switch the radio path',
      'Check continuity',
      'Finish the journey',
    ],
    variants: {
      ride: 'Normal crossing',
      recover: 'Short coverage gap',
      drop: 'Fast bus · extended gap',
    },
    question: 'Why wait before switching cells?',
    answer:
      'A margin and a sustained advantage reject brief changes. Waiting too long can leave the old cell unusable.',
  },
}
export const mobileNodes = {
  A: ['Amina', 'West homes', 'Handset'],
  B: ['Bilal', 'East campus', 'Handset'],
  WEST: ['West cell', 'Market', 'Radio access'],
  EAST: ['East cell', 'East campus', 'Radio access'],
  MME: ['MME', 'Provider yard', 'Mobility Management Entity'],
  HSS: ['HSS', 'Provider yard', 'Subscriber database'],
  SGW: ['Serving gateway', 'Provider yard', 'LTE transport'],
  PGW: ['Packet gateway', 'Provider yard', 'External packet access'],
  IMS: ['IMS', 'Provider yard', 'IP Multimedia Subsystem'],
  AMF: ['AMF', 'Provider yard', 'Access and Mobility Management Function'],
  SMF: ['SMF', 'Provider yard', 'Session Management Function'],
  UPF: ['UPF', 'Provider yard', 'User Plane Function'],
  MEDIA: ['Media relay', 'East campus', 'Operator media path'],
  BUS: ['Bilal’s bus', 'Bridge corridor', 'Connected handset'],
}
export function mobileTrace(id, profile, { margin = 3, trigger = 400 } = {}) {
  if (!Object.hasOwn(mobileLabs[id].variants, profile))
    throw Error('Unknown profile')
  const events = [],
    state = {
      mobile: id,
      profile,
      call: 'Idle',
      radio: id === 'S09' && profile !== 'nsa' ? '5G SA' : 'LTE',
      serving: 'WEST',
      x: -27,
      voice: false,
    }
  function add(step, protocol, at, to, action, fields = {}) {
    const n = events.length + 1
    state.previousX = events.at(-1)?.state.x ?? state.x
    events.push({
      id: 'M' + String(n).padStart(3, '0'),
      step,
      protocol,
      at,
      to,
      action,
      fields: {
        ...fields,
        Call: state.call,
        ...(state.voice ? { Speech: 'Hello Bilal. Can you hear me?' } : {}),
      },
      state: { ...state },
      timeMs: state.clock ?? n * 20,
      unit: '',
    })
  }
  if (id === 'S10') {
    state.call = 'Connected · C204'
    state.voice = true
    const speed = profile === 'drop' ? 30 : 15
    let held = 0,
      gap = 0,
      switched = false
    for (let i = 0; i <= 18; i++) {
      const x = -27 + 3 * i,
        interval = 3000 / speed
      state.clock = i * interval
      state.x = x
      const shadow = i === 5,
        blocked =
          profile === 'drop'
            ? i >= 8 && i <= 14
            : profile === 'recover' && i >= 8 && i <= 9
      const west = -86 - x - (shadow ? 32 : 0) - (blocked ? 55 : 0),
        east = -86 + x - (blocked ? 55 : 0)
      const step =
        i < 4 ? 0 : i < 7 ? 1 : i < 11 ? 2 : i < 12 ? 3 : i < 16 ? 4 : 5
      const lost = Math.max(west, east) < -110
      gap = lost ? gap + interval : 0
      held = !lost && east - west >= margin ? held + interval : 0
      state.voice = !lost
      state.west = west
      state.east = east
      const fields = {
        Position: x + 27 + ' m',
        'West / east': west + ' / ' + east + ' dBm',
        Quality: lost
          ? 'Below threshold'
          : Math.max(west, east) > -85
            ? 'Good'
            : 'Fair',
        Serving: state.serving,
        Timer: held + ' / ' + trigger + ' ms',
        Speed: speed + ' m/s',
      }
      add(
        step,
        'Measurement',
        'BUS',
        state.serving,
        lost
          ? 'Coverage gap · speech interrupted'
          : shadow
            ? 'Concrete obstruction weakens the nearer west cell'
            : i > 0 && events.at(-1).state.voice === false
              ? 'Radio recovered · resume speech'
              : 'Report serving and neighbour power',
        fields,
      )
      if (!lost && i % 4 === 0)
        add(
          step,
          'RTP',
          state.serving,
          'BUS',
          'Play voice on the moving handset',
          { Sequence: 100 + i, Serving: state.serving },
        )
      if (gap >= 600) {
        state.call = 'Dropped'
        state.serving = 'None'
        add(step, 'Release', 'BUS', 'BUS', 'Recovery deadline exceeded', {
          Outage: gap + ' ms',
          Outcome: 'Dropped',
        })
        return events
      }
      if (!switched && held >= trigger) {
        state.dual = true
        add(step, 'Handover', 'WEST', 'EAST', 'Prepare target resources', {
          Margin: margin + ' dB',
        })
        add(step, 'Handover', 'WEST', 'BUS', 'Send handover command')
        state.serving = 'EAST'
        add(step, 'Handover', 'BUS', 'EAST', 'Synchronise with target radio')
        add(step, 'Handover', 'EAST', 'SGW', 'Switch bearer path')
        state.dual = false
        switched = true
        add(
          step,
          'Handover',
          'EAST',
          'WEST',
          'Complete transfer and release old resources',
          { Serving: 'EAST' },
        )
      }
    }
    state.voice = false
    state.call = 'Released'
    add(6, 'Release', 'BUS', state.serving, 'Hang up at campus', {
      Outcome: 'Completed',
      Serving: state.serving,
    })
    return events
  }
  const sa = state.radio === '5G SA',
    control = sa ? 'AMF' : 'MME'
  add(0, 'Access', 'A', 'WEST', 'Camp on eligible cells', {
    Amina: 'West',
    Bilal: 'East',
    Access: profile === 'nsa' ? '5G NSA · LTE anchor' : state.radio,
  })
  add(
    0,
    'Registration',
    control,
    sa ? 'SMF' : 'HSS',
    'Authenticate subscribers and establish data connectivity',
    {
      Session: sa ? '5G PDU session' : 'LTE default bearer',
      Receiver: profile === 'active' ? 'Connected' : 'Radio idle',
    },
  )
  add(
    0,
    'IMS',
    'A',
    'IMS',
    profile === 'unregistered'
      ? 'Voice registration missing'
      : 'Register both users for voice',
    { Data: 'Available' },
  )
  state.call = 'Dialling'
  add(1, 'Contacts', 'A', 'WEST', 'Select Bilal · request radio signalling')
  if (profile === 'blocked' || profile === 'unregistered') {
    state.call = 'Unavailable'
    add(
      1,
      'Release',
      'A',
      'A',
      profile === 'blocked'
        ? 'VoNR unavailable and LTE fallback disabled'
        : 'IMS registration required',
      { Data: 'Available', Outcome: 'Unavailable' },
    )
    return events
  }
  if (profile === 'fallback') {
    state.radio = 'LTE'
    add(1, 'Fallback', 'AMF', 'MME', 'Transition to LTE for voice', {
      VoNR: 'Disabled',
      Bearer: 'LTE packet service',
    })
  }
  const nr = state.radio === '5G SA'
  add(1, 'SIP', 'A', 'IMS', 'Send INVITE over packet service', {
    Access: state.radio,
  })
  add(2, 'IMS', 'IMS', nr ? 'AMF' : 'MME', 'Locate terminating service')
  if (profile !== 'active')
    add(2, 'Paging', 'EAST', 'B', 'Page idle receiver in the east area')
  if (profile === 'offline') {
    state.call = 'Unreachable'
    add(2, 'Release', 'IMS', 'A', 'Paging timed out', {
      Outcome: 'Unreachable',
    })
    return events
  }
  add(
    2,
    'Radio',
    'B',
    'EAST',
    profile === 'active'
      ? 'Reuse radio connection'
      : 'Restore radio connection',
  )
  add(
    3,
    'QoS',
    nr ? 'SMF' : 'MME',
    nr ? 'UPF' : 'SGW',
    'Activate conversational voice policy',
    { Resource: nr ? '5G QoS flow · 5QI 1' : 'Dedicated LTE bearer · QCI 1' },
  )
  state.call = 'Ringing'
  add(3, 'SIP', 'B', 'A', '180 Ringing')
  state.call = 'Answered'
  add(4, 'SIP', 'B', 'A', '200 OK · Bilal answers')
  state.call = 'Confirmed'
  state.voice = true
  add(4, 'SIP', 'A', 'B', 'ACK · session confirmed')
  const leg = nr ? ['UPF'] : ['SGW', 'PGW']
  const path = [
    'A',
    'WEST',
    ...leg,
    'MEDIA',
    ...leg.slice().reverse(),
    'EAST',
    'B',
  ]
  for (const direction of ['Outbound', 'Return']) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      add(5, 'RTP', a, b, 'Carry speech from ' + a + ' to ' + b, {
        Direction: direction,
        Access: nr ? 'gNB · VoNR' : 'eNodeB · VoLTE',
        Interface:
          nr && [a, b].includes('UPF')
            ? [a, b].includes('MEDIA')
              ? 'N6'
              : 'N3'
            : 'Voice bearer',
      })
    }
    path.reverse()
  }
  state.voice = false
  state.call = 'Released'
  add(6, 'SIP', 'A', 'IMS', 'BYE · release call resources', {
    Outcome: 'Completed',
    Access: state.radio,
    Registration: 'Retained',
  })
  return events
}
