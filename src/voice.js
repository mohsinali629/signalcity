const stops = [
  'Lift receiver',
  'Dial the extension',
  'Route the call',
  'Alert the far end',
  'Answer and connect',
  'Carry the conversation',
  'Hang up and release',
]
const variants = { normal: 'Available line', busy: 'Subscriber busy' }
export const voiceLabs = Object.fromEntries(
  [
    [
      'S05',
      'The red telephone booth',
      'Follow a copper loop into a reserved digital trunk.',
      {
        ...variants,
        unanswered: 'No answer',
        full: 'All trunk slots occupied',
      },
      'What occupies a time slot during silence?',
      'The call retains its slot in every frame until release.',
    ],
    [
      'S06',
      'Voice over IP',
      'Trace registration, call negotiation and packet playout.',
      {
        ...variants,
        jitter: 'Variable delay · 20 ms buffer',
        buffer: 'Same delay · 60 ms buffer',
        missing: 'Media path interrupted',
      },
      'Does successful signalling guarantee audible speech?',
      'Media packets must reach the receiver before their playout deadlines.',
    ],
    [
      'S07',
      'Across the voice gateway',
      'Connect an IP caller to Bilal at the market booth.',
      {
        ...variants,
        signal: 'Control gateway unavailable',
        missing: 'Media gateway interruption',
      },
      'Which function converts speech between the two networks?',
      'The media gateway maps RTP payloads to the reserved circuit slot. The control gateway translates call signalling.',
    ],
  ].map(([id, title, summary, variants, question, answer]) => [
    id,
    {
      title,
      summary,
      variants,
      question,
      answer,
      stops,
      prompt: 'Call condition',
    },
  ]),
)

export function callTrace(id, condition) {
  if (!voiceLabs[id]?.variants[condition]) throw Error('Unknown call profile')
  const circuit = id === 'S05',
    gateway = id === 'S07',
    slot = circuit || gateway
  const caller = circuit ? 'BOOTH' : 'IP1',
    callee = gateway ? 'BOOTH' : 'TEL'
  const events = [],
    state = {
      voiceLesson: id,
      phase: 'Idle',
      slot: 'Free',
      media: 'Silent',
      digits: '',
    }
  function emit(step, protocol, at, to, action, fields = {}) {
    const n = events.length + 1
    events.push({
      id: 'V' + String(n).padStart(3, '0'),
      timeMs: n * 10,
      step,
      protocol,
      at,
      to,
      action,
      fields: { ...fields },
      state: { ...state },
      unit: '',
    })
  }
  state.phase = 'Off hook'
  if (circuit)
    emit(0, 'Local loop', caller, 'EX', 'Close the copper loop', {
      Cue: 'Dial tone',
      Caller: 'Amina',
    })
  else
    for (const phone of gateway ? [caller] : [caller, callee])
      emit(0, 'SIP', phone, 'CTRL', 'REGISTER · 200 OK', { Contact: phone })
  for (const digit of '204') {
    state.digits += digit
    emit(
      1,
      circuit ? 'DTMF' : 'Keypad',
      caller,
      circuit ? 'EX' : caller,
      'Collect digit ' + digit,
      { Digits: state.digits },
    )
  }
  state.phase = 'Routing'
  emit(
    2,
    circuit ? 'Exchange' : 'SIP',
    caller,
    circuit ? 'EX' : 'CTRL',
    circuit ? 'Analyse local number' : 'INVITE with SDP offer',
    {
      Extension: '204',
      Destination: gateway ? 'Market booth' : 'Bilal’s line',
      Codec: 'G.711',
    },
  )
  if (slot && condition !== 'full' && condition !== 'signal') {
    state.slot = 'Trunk A · slot 7'
    emit(
      2,
      'ISUP',
      gateway ? 'CTRL' : 'EX',
      'TERM',
      'Initial Address Message',
      {
        Circuit: state.slot,
        Role: gateway
          ? 'SIP → ISUP control translation'
          : 'Exchange signalling',
      },
    )
  }
  const failed = ['busy', 'full', 'signal', 'unanswered'].includes(condition)
  if (!failed || condition === 'unanswered') {
    state.phase = 'Ringing'
    if (slot)
      emit(
        3,
        'ISUP',
        'TERM',
        gateway ? 'CTRL' : 'EX',
        'Address Complete Message',
      )
    if (!circuit) emit(3, 'SIP', 'CTRL', caller, '180 Ringing')
    emit(3, 'Alert', slot ? 'TERM' : 'CTRL', callee, 'Alert Bilal', {
      Called: 'Far-end ringing',
      Caller: 'Ringback in receiver',
    })
  }
  if (failed) {
    state.phase = 'Failed'
    const cause = {
      busy: 'Subscriber busy',
      full: 'No free trunk circuit',
      signal: 'Gateway signalling unavailable',
      unanswered: 'Answer timer expired',
    }[condition]
    emit(
      condition === 'unanswered' ? 4 : 3,
      circuit ? 'Exchange' : 'SIP',
      circuit ? 'TERM' : 'CTRL',
      caller,
      cause,
      { Cause: cause, Recovery: 'Clear the call and select Available line' },
    )
  } else {
    state.phase = 'Answered'
    if (slot)
      emit(4, 'ISUP', 'TERM', gateway ? 'CTRL' : 'EX', 'Answer Message', {
        Ringing: 'Stopped',
      })
    if (!circuit) {
      emit(4, 'SIP', 'CTRL', caller, '200 OK with SDP answer', {
        Codec: 'PCMU / 8000',
        Endpoint: gateway ? 'Media gateway' : 'Bilal’s IP phone',
      })
      emit(4, 'SIP', caller, 'CTRL', 'ACK')
    }
    if (gateway)
      emit(4, 'Mapping', 'MG', 'TERM', 'Bind RTP endpoint to trunk slot', {
        RTP: '192.0.2.40:49170',
        Circuit: state.slot,
      })
    state.media = condition === 'missing' ? 'Interrupted' : 'Two-way speech'
    if (condition === 'missing')
      emit(
        5,
        'Media',
        gateway ? 'MG' : caller,
        callee,
        'Media path interrupted',
        { Signalling: 'Connected', Playout: 'Silent · no media received' },
      )
    else if (circuit)
      emit(5, 'G.711', caller, callee, 'Sample, encode and play speech', {
        Sampling: '8000 samples/s × 8 bits',
        Rate: '64 kbit/s each direction',
        Frame: 'Slot 7 repeats every 125 µs',
        Caption: 'Hello Bilal. Can you hear me?',
      })
    else {
      const buffer = condition === 'buffer' ? 60 : 20
      for (let i = 0; i < 3; i++) {
        const delay =
          i === 1 && ['jitter', 'buffer'].includes(condition) ? 45 : 5
        emit(
          5,
          'RTP',
          caller,
          gateway ? 'MG' : callee,
          'Receive voice packet',
          {
            Sequence: 100 + i,
            Timestamp: 8000 + 160 * i,
            Payload: '160 bytes',
            Rate: '50 packets/s · 80 kbit/s with IPv4/UDP/RTP headers',
            Buffer: buffer + ' ms',
            Delay: delay + ' ms',
            Playout: delay > buffer ? 'Late · gap' : 'On time',
            Caption: 'Hello Bilal. Can you hear me?',
          },
        )
      }
    }
    if (gateway && condition !== 'missing') {
      emit(
        5,
        'G.711',
        'MG',
        callee,
        'Play converted speech on the local loop',
        { Circuit: state.slot },
      )
      emit(5, 'G.711', callee, 'MG', 'Sample the return voice', {
        Circuit: state.slot,
      })
    }
    if (condition !== 'missing')
      emit(
        5,
        circuit ? 'G.711' : 'RTP',
        gateway ? 'MG' : callee,
        caller,
        'Play return speech',
        { Caption: 'Yes, I can hear you.' },
      )
  }
  const end = events.at(-1).step + 1
  state.phase = 'Releasing'
  state.media = 'Silent'
  if (!circuit && !failed) {
    emit(end, 'SIP', caller, 'CTRL', 'BYE')
    emit(end, 'SIP', 'CTRL', caller, '200 OK · dialog closed')
  }
  if (state.slot !== 'Free') {
    emit(end, 'ISUP', gateway ? 'CTRL' : 'EX', 'TERM', 'Release')
    state.slot = 'Free'
    emit(end, 'ISUP', 'TERM', gateway ? 'CTRL' : 'EX', 'Release Complete')
  }
  state.phase = 'Idle'
  emit(end, 'Handset', caller, caller, 'Return handset to cradle', {
    Slot: state.slot,
    Media: state.media,
    Dialog: 'Closed',
  })
  return events
}

export function releaseCall(id, prior, step, offset) {
  const circuit = id === 'S05',
    caller = circuit ? 'BOOTH' : 'IP1',
    state = { ...prior.state, phase: 'Releasing', media: 'Silent' },
    out = []
  function add(protocol, at, to, action) {
    const n = offset + out.length + 1
    out.push({
      id: 'V' + String(n).padStart(3, '0'),
      step,
      protocol,
      at,
      to,
      action,
      timeMs: n * 10,
      fields: { Slot: state.slot, Media: state.media },
      state: { ...state },
      unit: '',
    })
  }
  if (!circuit && prior.step >= 2 && prior.state.phase !== 'Failed') {
    add(
      'SIP',
      caller,
      'CTRL',
      prior.state.phase === 'Answered' ? 'BYE' : 'CANCEL',
    )
    add('SIP', 'CTRL', caller, '200 OK')
  }
  if (state.slot !== 'Free') {
    add('ISUP', circuit ? 'EX' : 'CTRL', 'TERM', 'Release')
    state.slot = 'Free'
    add('ISUP', 'TERM', circuit ? 'EX' : 'CTRL', 'Release Complete')
  }
  state.phase = 'Idle'
  add('Handset', caller, caller, 'Return handset to cradle')
  return out
}
