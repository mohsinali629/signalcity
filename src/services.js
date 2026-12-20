export const serviceLabs = {
  S13: {
    title: 'One channel, three homes',
    summary:
      'Count the live video copies crossing the river and compare on-demand playback.',
    stops: [
      'Start the live channel',
      'Join the group',
      'Add two viewers',
      'Change channel',
      'Watch on demand',
    ],
    variants: {
      group: 'Multicast tree',
      individual: 'Individual streams',
      slow: 'Constrained on-demand link',
    },
    question: 'Where should the live stream split?',
    answer:
      'Replicate at the west branch. One copy crosses the bridge while each home still receives a full stream.',
  },
  S14: {
    title: 'A connected crossing',
    summary:
      'Compare the response time of a roadside application with the regional service.',
    stops: [
      'Measure the queue',
      'Send the report',
      'Compute the recommendation',
      'Return the result',
    ],
    variants: {
      edge: 'Local breakout',
      remote: 'Regional service',
      busy: 'Overloaded edge',
      raw: 'Raw sensor samples',
    },
    question: 'Can the closer server finish later?',
    answer:
      'Yes. Queueing at an overloaded server can exceed the propagation time saved.',
  },
  S15: {
    title: 'Voice, video and downloads',
    summary:
      'Inspect the finite queue and compare scheduling policies on a shared 16 Mbit/s trunk.',
    stops: [
      'Admit the flows',
      'Fill the link',
      'Inspect voice',
      'Inspect video',
      'Inspect downloads',
      'Reconcile the queue',
    ],
    variants: {
      fifo: 'First in, first out',
      priority: 'Bounded voice priority',
      slice: 'Two service slices',
    },
    question: 'Can priority increase the physical link rate?',
    answer:
      'No. It changes who waits or loses data. Slice admission and queue scheduling are separate decisions.',
  },
  S16: {
    title: 'Program the network',
    summary:
      'Place a virtual media service and steer new sessions without interrupting existing calls.',
    stops: [
      'Inspect current rules',
      'Request a policy',
      'Install forwarding rules',
      'Start an instance',
      'Steer new sessions',
      'Drain existing sessions',
    ],
    variants: {
      alternate: 'Move video to R4',
      main: 'Keep video on R2',
      paused: 'Pause controller',
    },
    question: 'Which packets can move while the controller is paused?',
    answer:
      'Installed persistent rules continue to forward. A new rule waits for the controller.',
  },
  S17: {
    title: 'Match day at River Park',
    summary:
      'Keep the bus call, stadium search and three live screens working through a bridge failure.',
    stops: [
      'Map shared services',
      'Measure normal demand',
      'Cut the fibre',
      'Converge on the hill',
      'Trace the search',
      'Compare outcomes',
    ],
    variants: {
      cut: 'Unicast · bridge cut',
      clean: 'Clean baseline',
      group: 'Enable multicast',
      priority: 'Protect voice',
      edge: 'Serve search at the edge',
      restore: 'Restore bridge',
      radio: 'Independent radio gap',
    },
    question: 'Which services share the westbound crossing?',
    answer:
      'The three homes, background downloads, the west-sector call leg and search replies use the crossing. A local search cache avoids that last trip.',
  },
}
for (const lab of Object.values(serviceLabs)) lab.prompt = 'Experiment'
export function edgeDelay(profile) {
  const remote = profile === 'remote',
    raw = profile === 'raw'
  const bytes = raw ? 12000 : 120
  const transmission = ((bytes + 80) * 8) / 10000
  const propagation = (2 * (remote ? 1800 : 8)) / 200
  const queue = profile === 'busy' ? 32 : 1
  const processing = 4
  return {
    transmission,
    propagation,
    queue,
    processing,
    total: transmission + propagation + queue + processing,
    bytes,
  }
}
// One unit is 1,000 useful bits. Service opportunities occur every millisecond.
export function trunk(profile, match = false, limit = 160) {
  if (!Number.isInteger(limit) || limit < 4 || limit > 1000) throw Error('Invalid queue limit')
  const group = profile === 'group',
    priority = ['priority', 'slice'].includes(profile)
  const streams = group ? 1 : 3
  const stats = Object.fromEntries(
    ['voice', 'video', 'bulk', 'search'].map((k) => [
      k,
      { offered: 0, sent: 0, dropped: 0, wait: 0, queued: 0 },
    ]),
  )
  const queue = []
  let minimum = 250,
    buffer = 250,
    late = 0,
    searchTime = null,
    burst = 0,
    capacity = 0
  for (let t = 0; t < 1000; t++) {
    const cut = match && profile !== 'clean' && t >= 200
    const restored = profile === 'restore' && t >= 500
    const rate = cut && !restored ? (t < 280 ? 0 : 16) : match ? 100 : 16
    capacity += rate
    function push(kind, n) {
      const row = stats[kind]
      row.offered += n
      for (let i = 0; i < n; i++) {
        if (
          !rate ||
          queue.length >= (priority && kind !== 'voice' ? limit-2 : limit)
        ) {
          row.dropped++
          if (kind === 'voice') late++
          continue
        }
        queue.push({ kind, t })
      }
    }
    if (t % 10 === 0) push('voice', 1)
    push('video', streams * 6)
    push('bulk', profile === 'slice' ? 2 : 4)
    if (match && t >= 350 && profile !== 'edge' && burst < 24) {
      push('search', 1)
      burst++
    }
    if (
      match &&
      t >= 400 &&
      t % 20 === 0 &&
      stats.search.dropped &&
      burst < 24 + stats.search.dropped
    ) {
      push('search', 1)
      burst++
    }
    for (let i = 0; i < rate && queue.length; i++) {
      const first = priority ? queue.findIndex((p) => p.kind === 'voice') : -1
      const p = queue.splice(Math.max(0, first), 1)[0],
        row = stats[p.kind]
      row.sent++
      row.wait += t - p.t
      if (
        p.kind === 'voice' &&
        (t - p.t > 8 || (profile === 'radio' && t >= 600 && t < 700))
      )
        late++
      if (p.kind === 'video') buffer += 1 / (6 * streams)
      if (p.kind === 'search' && row.sent === 24) searchTime = t - 350 + 1
    }
    buffer = Math.max(0, buffer - 1)
    minimum = Math.min(minimum, buffer)
  }
  for (const p of queue) stats[p.kind].queued++
  return {
    stats,
    capacity,
    load: 6 * streams + 4 + 0.1,
    gap: late * 10,
    minimum: Math.round(minimum),
    searchTime: profile === 'edge' ? 5 : searchTime,
  }
}
export function serviceTrace(id, profile, limit=160) {
  if (!Object.hasOwn(serviceLabs[id].variants, profile))
    throw Error('Unknown service profile')
  const events = []
  let via = 'R2'
  function emit(
    step,
    protocol,
    at,
    to,
    action,
    fields = {},
    timeMs = events.length * 10,
  ) {
    events.push({
      id: 'F' + String(events.length + 1).padStart(3, '0'),
      step,
      protocol,
      at,
      to,
      action,
      fields,
      timeMs,
      state: { via },
      unit: '',
    })
  }
  if (id === 'S13') {
    const uni = profile === 'individual'
    emit(0, 'IPTV', 'WEB', 'R3', 'Start the live match', {
      Channel: 'River Sports',
      Rate: '6 Mbit/s',
    })
    emit(
      1,
      uni ? 'HTTP' : 'IGMP',
      'PC',
      'GW',
      uni ? 'Request a private stream' : 'Report group membership',
      { Destination: uni ? '203.0.113.80' : '239.1.1.7' },
    )
    emit(
      1,
      'Forwarding',
      'R3',
      'R1',
      uni ? 'Open a viewer session' : 'Install distribution tree',
      { Copies: 1 },
    )
    for (const n of [2, 3])
      emit(2, 'IPTV', 'R3', 'R1', 'Add viewer ' + n, {
        Viewers: n,
        'Trunk copies': uni ? n : 1,
        'Trunk Mbit/s': uni ? 6 * n : 6,
        'Branch Mbit/s': 6 * n,
      })
    emit(
      3,
      uni ? 'HTTP' : 'IGMP',
      'GW',
      'R1',
      'Switch one viewer to River News',
      { Remaining: 2, Old: 'River Sports' },
    )
    emit(
      3,
      uni ? 'HTTP' : 'IGMP',
      'R1',
      'GW',
      uni
        ? 'Close remaining sessions'
        : 'Last listeners leave · query before pruning',
      { Listeners: 0 },
    )
    emit(3, 'Forwarding', 'R1', 'R3', 'Remove unused channel after expiry', {
      Copies: 0,
    })
    const rate = profile === 'slow' ? 2 : 10
    let buffer = 2
    for (const [i, quality] of [6, rate < 6 ? 1.5 : 6].entries()) {
      const transfer = (2 * quality) / rate,
        stall = Math.max(0, transfer - buffer)
      buffer = Math.max(0, buffer - transfer) + 2
      emit(
        4,
        'HTTP',
        i ? 'R1' : 'WEB',
        'PC',
        i ? 'Fetch next segment from cache' : 'Fetch first segment from origin',
        {
          Representation: quality + ' Mbit/s',
          Link: rate + ' Mbit/s',
          Buffer: buffer.toFixed(1) + ' s',
          Rebuffer: stall.toFixed(1) + ' s',
        },
      )
    }
  } else if (id === 'S14') {
    const d = edgeDelay(profile),
      server = profile === 'remote' ? 'WEB' : 'R1'
    emit(
      0,
      'Sensor',
      'SENSOR',
      'WEST',
      'Count vehicles at the crossing',
      {
        Queue: '17 vehicles',
        Payload: d.bytes + ' bytes',
        Upstream: d.bytes * 8 * 10 + ' bit/s at 10 reports/s',
        Privacy: profile === 'raw' ? 'Synthetic raw samples' : 'Count only',
      },
      0,
    )
    emit(1, 'Radio', 'WEST', 'UPF', 'Carry report to user plane', {}, 0.01)
    emit(
      1,
      'Breakout',
      'UPF',
      server,
      server === 'R1'
        ? 'Use local breakout'
        : 'Cross river to regional application',
      {},
      0.02,
    )
    emit(
      2,
      'Compute',
      server,
      server,
      'Calculate display recommendation',
      { Queue: d.queue + ' ms', Compute: '4 ms' },
      d.total - 0.1,
    )
    emit(
      3,
      'Display',
      server,
      'SENSOR',
      'Display congestion advisory',
      {
        Transmission: d.transmission + ' ms',
        Propagation: d.propagation + ' ms',
        Queue: d.queue + ' ms',
        Processing: '4 ms',
        Total: d.total.toFixed(2) + ' ms',
      },
      d.total,
    )
  } else if (id === 'S15') {
    const result = trunk(profile,false,limit)
    emit(0, 'Admission', 'R3', 'R3', 'Admit service traffic', {
      Policy:
        profile === 'slice'
          ? 'Interactive slice via relay · bulk slice capped at 2 Mbit/s'
          : 'Voice 0.1 · video 18 · bulk 4 Mbit/s',
      Physical: 'One shared 16 Mbit/s link',
    })
    emit(1, 'Queue', 'R3', 'R2', 'Schedule one second of traffic', {
      Buffer: limit+' × 1 kbit',
      Policy:
        profile === 'fifo'
          ? 'FIFO'
          : 'Reserve two entries for voice · source bounded at 0.1 Mbit/s',
    })
    for (const [i, k] of ['voice', 'video', 'bulk'].entries()) {
      const r = result.stats[k]
      emit(i + 2, 'QoS', 'R3', 'R2', 'Inspect ' + k, {
        Offered: r.offered / 1000 + ' Mbit/s',
        Delivered: r.sent / 1000 + ' Mbit/s',
        Dropped: r.dropped + ' kbit',
        'Loss': (100*r.dropped/Math.max(1,r.offered)).toFixed(2)+'%',
        Queued: r.queued + ' kbit',
        'Mean wait': (r.wait / Math.max(1, r.sent)).toFixed(2) + ' ms',
      })
    }
    emit(
      5,
      'Accounting',
      'R2',
      'R1',
      'Account for every offered bit',
      Object.fromEntries(
        ['offered', 'sent', 'dropped', 'queued'].map((k) => [
          k,
          Object.values(result.stats).reduce((n, r) => n + r[k], 0) + ' kbit',
        ]),
      ),
      1000,
    )
  } else if (id === 'S16') {
    const paused = profile === 'paused'
    emit(0, 'Flow table', 'R1', 'R2', 'Read persistent forwarding entry', {
      Video: 'R2',
      Existing: 'Host A · 4/4 units',
    })
    emit(1, 'SDN', 'CTRL', 'R1', 'Request video policy', {
      Controller: paused ? 'Paused' : 'Running',
    })
    if (profile === 'alternate') via = 'R4'
    emit(
      2,
      'SDN',
      'R1',
      via,
      paused
        ? 'Keep installed rule · new decision pending'
        : 'Install video forwarding rule',
      { Video: via, Default: 'R2' },
    )
    emit(3, 'NFV', 'CTRL', 'WEB', 'Instantiate a second media function', {
      Placement: 'Host B · 4 units',
      Setup: '120 ms',
    })
    emit(
      4,
      'Forwarding',
      'R1',
      via,
      paused
        ? 'Existing flow continues · new session waits'
        : 'Steer new session to B',
      { Existing: 'Host A', New: paused ? 'Waiting' : 'Host B' },
      150,
    )
    emit(
      5,
      'NFV',
      'WEB',
      'WEB',
      'Drain old sessions without moving their state',
      { A: '0/4 units', B: paused ? '0/4 units' : '1/4 units', Rule: via },
      300,
    )
  } else {
    const result = trunk(profile, true),
      cut = profile !== 'clean'
    emit(
      0,
      'Shared path',
      'WEB',
      'R3',
      'Start the match and stadium search',
      {
        Seed: 517,
        Viewers: '3 west homes',
        Call: 'Bilal · west cell',
        Control: 'IMS',
        Media: 'East relay → west access',
      },
      0,
    )
    emit(0,'IMS','IMS','R1','Locate Bilal on the west access network',{Role:'Service signalling only'},10)
    emit(0,'RTP','MEDIA','R3','Inject east relay speech',{Budget:'0.1 Mbit/s'},20)
    emit(0,'RTP','R3','R1','Cross the shared trunk',{Via:'R2'},30)
    emit(0,'RTP','R1','WEST','Forward to serving site',{Bearer:'Connected'},40)
    emit(0,'RTP','WEST','BUS','Deliver speech to Bilal',{Sector:'West'},50)
    emit(
      1,
      'Traffic',
      'R3',
      'R1',
      'Measure steady westbound demand',
      { Input: result.load + ' Mbit/s', Capacity: '100 Mbit/s' },
      100,
    )
    emit(
      2,
      'Link',
      'R2',
      'R3',
      cut
        ? 'Cut bridge fibre · interrupt forwarding'
        : 'Keep bridge operational',
      { Interruption: cut ? '80 ms' : '0 ms' },
      200,
    )
    if (cut) via = 'R4'
    emit(
      3,
      'Routing',
      'R3',
      via,
      'Install forwarding path',
      {
        Via: via,
        Capacity: cut ? '16 Mbit/s' : '100 Mbit/s',
        Headroom: ((cut ? 16 : 100) - result.load).toFixed(1) + ' Mbit/s',
      },
      280,
    )
    emit(
      4,
      'HTTPS',
      'PC',
      profile === 'edge' ? 'R1' : 'WEB',
      'Amina requests River Park stadium',
      { Burst: '24 kbit excluded from steady load' },
      350,
    )
    if (profile === 'restore') {
      via = 'R2'
      emit(
        4,
        'Link',
        'R2',
        'R3',
        'Restore primary crossing',
        { Capacity: '100 Mbit/s' },
        500,
      )
    }
    if (profile === 'radio')
      emit(
        4,
        'Radio',
        'WEST',
        'BUS',
        'Independent radio impairment',
        { Duration: '100 ms' },
        600,
      )
    if (result.searchTime)
      emit(
        4,
        'HTTPS',
        profile === 'edge' ? 'R1' : 'WEB',
        'PC',
        'Deliver search response',
        { Elapsed: result.searchTime + ' ms' },
        350 + result.searchTime,
      )
    emit(
      5,
      'Evidence',
      via,
      'R1',
      'Compare the one-second observation window',
      metrics(result),
      1000,
    )
  }
  return events
}
export function metrics(r) {
  return {
    'Call gaps': r.gap + ' ms',
    Search: r.searchTime ? r.searchTime + ' ms' : 'Pending at 1 s',
    'Trunk load': r.load + ' Mbit/s',
    'Minimum buffer': r.minimum + ' ms',
  }
}
