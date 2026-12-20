import { index, scenarios } from './content.js'

export const address = {
  PC: '192.168.10.20',
  GW: '192.0.2.2',
  DNS: '198.51.100.53',
  WEB: '203.0.113.80',
}
export const mac = (n) => '02:53:43:00:00:' + n.toString(16).padStart(2, '0')
const routes = {
  GW: [['0.0.0.0/0', '192.0.2.1', 'wan0', 4, 5, 'R1']],
  R1: [
    ['203.0.113.0/24', '10.0.0.2', 'core0', 6, 7, 'R2'],
    ['198.51.100.0/24', 'on-link', 'dns0', 12, 13, 'DNS'],
  ],
  R4: [['203.0.113.0/24', '10.0.0.14', 'east0', 16, 17, 'R3']],
  R2: [
    ['203.0.113.0/24', '10.0.0.6', 'east0', 8, 9, 'R3'],
    ['192.0.2.0/30', '10.0.0.1', 'west0', 7, 6, 'R1'],
  ],
  R3: [
    ['203.0.113.0/24', 'on-link', 'lan0', 10, 11, 'WEB'],
    ['192.0.2.0/30', '10.0.0.5', 'west0', 9, 8, 'R2'],
  ],
}
const ip = (s) => s.split('.').reduce((n, b) => (n << 8) | Number(b), 0) >>> 0
export function lookup(router, dst, backup = false) {
  if (backup && router === 'R1' && ip(dst) >>> 8 === ip(address.WEB) >>> 8)
    return ['203.0.113.0/24', '10.0.0.10', 'hill0', 14, 15, 'R4']
  return routes[router]
    .filter(([cidr]) => {
      const [net, bits] = cidr.split('/')
      const mask = Number(bits) ? -1 << (32 - Number(bits)) : 0
      return (ip(net) & mask) === (ip(dst) & mask)
    })
    .sort((a, b) => Number(b[0].split('/')[1]) - Number(a[0].split('/')[1]))[0]
}
export function search(query) {
  const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])]
  return index
    .map(([title, site, snippet]) => ({
      title,
      site,
      snippet,
      score: words.reduce(
        (n, w) =>
          n +
          (title.toLowerCase().includes(w) ? 3 : 0) +
          (snippet.toLowerCase().includes(w) ? 1 : 0),
        0,
      ),
    }))
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
}
// Immutable event boundaries allow rewind, replay, and both playback modes to share a trace.
export function simulate(
  query = 'River Park opening hours',
  scenario = 'cold',
) {
  if (!Object.hasOwn(scenarios, scenario)) throw new Error('Unknown scenario')
  query = String(query).trim().slice(0, 160)
  const transit = scenario === 'backup' ? 'R4' : 'R2'
  const warm = ['warm', 'reuse'].includes(scenario),
    reused = scenario === 'reuse'
  const state = {
    arp: null,
    switching: {},
    dnsLifetime: warm ? 270 : 0,
    resolverLifetime: scenario === 'resolver' ? 240 : 0,
    udp: null,
    tcp: reused ? '192.0.2.2:40001' : null,
    connection: reused ? 'established' : 'closed',
    secure: reused,
    delivered: 0,
    results: [],
    error: null,
  }
  const events = []
  let step = 0,
    t = 0
  function add(protocol, at, action, fields = {}, to = at, ms = 1, unit = '') {
    t += ms
    events.push({
      id: 'E' + String(events.length + 1).padStart(3, '0'),
      step,
      timeMs: Math.round(t * 1000) / 1000,
      protocol,
      at,
      to,
      action,
      fields,
      unit,
      state: structuredClone(state),
    })
  }
  const skip = (at, reason) => add('Cache', at, reason)
  add('Browser', 'PC', 'Submit local search', { host: 'search.example', query })
  step++
  add(
    'DNS',
    'PC',
    warm ? 'Browser DNS cache hit' : 'Select configured resolver',
    {
      resolver: address.DNS,
      'Local prefix': '192.168.10.0/24',
      'Next hop': '192.168.10.1',
      Cache: warm ? 'valid' : scenario === 'expired' ? 'expired' : 'empty',
    },
  )
  step++
  add(
    'ARP',
    'PC',
    'Who owns 192.168.10.1?',
    { 'Destination MAC': 'ff:ff:ff:ff:ff:ff', 'Sender MAC': mac(1) },
    'AP',
  )
  add('ARP', 'AP', 'Bridge the broadcast to Ethernet', {}, 'SW')
  state.switching[mac(1)] = 'access0'
  add('ARP', 'SW', 'Flood the LAN broadcast', {}, 'GW')
  state.arp = mac(3)
  state.switching[mac(3)] = 'gateway0'
  add(
    'ARP',
    'GW',
    'Reply with gateway hardware address',
    { 'Gateway MAC': state.arp },
    'PC',
  )
  step++
  if (warm) skip('PC', 'Cached address bypasses the DNS question')
  else {
    add(
      'DNS',
      'PC',
      'Send question over Wi-Fi',
      {
        name: 'search.example',
        type: 'A',
        'AP receiver': mac(2),
        'LAN destination': mac(3),
      },
      'AP',
    )
    add(
      'DNS',
      'AP',
      'Bridge the question onto Ethernet',
      { 'Source MAC': mac(1), 'Destination MAC': mac(3) },
      'SW',
    )
    add(
      'DNS',
      'SW',
      'Forward on learned gateway port',
      { Port: state.switching[mac(3)] },
      'GW',
    )
  }
  step++
  if (warm) skip('GW', 'No DNS datagram or UDP mapping required')
  else {
    state.udp = '192.0.2.2:40000'
    add(
      'UDP',
      'GW',
      'Translate DNS datagram',
      {
        Inside: '192.168.10.20:53000',
        Outside: state.udp,
        Destination: '198.51.100.53:53',
      },
      'ONT',
    )
    add('Optical', 'ONT', 'Carry the frame over fibre', {}, 'R1')
    add(
      'IPv4',
      'R1',
      'Deliver to resolver subnet',
      { prefix: '198.51.100.0/24' },
      'DNS',
    )
  }
  step++
  if (scenario === 'failure') {
    state.error =
      'Name resolution timed out. The browser has no service address.'
    add('DNS', 'DNS', 'Resolver timed out', { outcome: state.error }, 'PC', 240)
    return events
  }
  if (warm)
    skip(
      'PC',
      'Reuse browser address record • ' + state.dnsLifetime + ' s remaining',
    )
  else {
    if (!state.resolverLifetime) {
      add(
        'DNS',
        'DNS',
        'Query the simulated root',
        { referral: '.example' },
        'DNS',
        4,
      )
      add(
        'DNS',
        'DNS',
        'Follow top-level delegation',
        { referral: 'search.example' },
        'DNS',
        4,
      )
      state.resolverLifetime = 300
      add(
        'DNS',
        'DNS',
        'Read authoritative A record',
        { address: address.WEB, Lifetime: '300 s' },
        'DNS',
        4,
      )
    } else skip('DNS', 'Use valid recursive cache entry')
    add(
      'UDP',
      'DNS',
      'Return A record to translated port',
      { destination: state.udp },
      'GW',
    )
    state.dnsLifetime = state.resolverLifetime
    add(
      'DNS',
      'GW',
      'Reverse UDP mapping and deliver answer',
      { address: address.WEB, Lifetime: state.dnsLifetime + ' s' },
      'PC',
    )
  }
  const remote = address.WEB + ':443',
    inside = address.PC + ':51514'
  step++
  if (reused) skip('PC', 'Reuse eligible open connection')
  else {
    state.connection = 'SYN sent'
    add(
      'TCP',
      'PC',
      'Mark first connection request',
      { source: inside, destination: remote, TTL: 64 },
      'AP',
      1,
      'SYN-1',
    )
    add('TCP', 'AP', 'Bridge the marked SYN', { TTL: 64 }, 'SW', 0.2, 'SYN-1')
    add('TCP', 'SW', 'Forward the marked SYN', { TTL: 64 }, 'GW', 0.2, 'SYN-1')
  }
  step++
  if (reused) skip('WEB', 'Established connection bypasses SYN forwarding')
  else {
    let ttl = 64,
      src = inside,
      inSrc = mac(1),
      inDst = mac(3)
    for (const at of ['GW', 'R1', transit, 'R3']) {
      const [prefix, hop, port, sm, dm, to] = lookup(
        at,
        address.WEB,
        transit === 'R4',
      )
      if (at === 'GW') {
        state.tcp = '192.0.2.2:40001'
        src = state.tcp
      }
      add(
        'IPv4',
        at,
        'Forward marked SYN to ' + to,
        {
          Destination: remote,
          'Source in': at === 'GW' ? inside : src,
          'Source out': src,
          'TTL in': ttl,
          'TTL out': ttl - 1,
          'Matched prefix': prefix,
          'Next hop': hop === 'on-link' ? address.WEB : hop,
          Ingress: {
            GW: 'lan0',
            R1: 'access0',
            R2: 'west0',
            R4: 'west0',
            R3: transit === 'R4' ? 'hill0' : 'west0',
          }[at],
          Egress: port,
          'Frame in': inSrc + ' → ' + inDst,
          'Frame out': mac(sm) + ' → ' + mac(dm),
          Queue: '0 packets',
          'Link rate': '1 Gbit/s',
        },
        to,
        0.125,
        'SYN-1',
      )
      ttl--
      inSrc = mac(sm)
      inDst = mac(dm)
    }
  }
  step++
  if (reused) skip('PC', 'No new transport handshake')
  else {
    add(
      'TCP',
      'WEB',
      'Originate SYN–ACK',
      { source: remote, destination: state.tcp, TTL: 64 },
      'R3',
      1,
      'SYNACK-2',
    )
    for (const [at, to, ttl] of [
      ['R3', transit, 63],
      [transit, 'R1', 62],
      ['R1', 'GW', 61],
      ['GW', 'PC', 60],
    ])
      add(
        'TCP',
        at,
        'Return SYN–ACK to ' + to,
        { TTL: ttl, destination: at === 'GW' ? inside : state.tcp },
        to,
        0.125,
        'SYNACK-2',
      )
    state.connection = 'established'
    add(
      'TCP',
      'PC',
      'Acknowledge server sequence',
      { source: inside, destination: remote },
      'WEB',
      1,
      'ACK-3',
    )
  }
  step++
  if (reused) skip('PC', 'Reuse authenticated TLS session')
  else {
    add(
      'TLS',
      'PC',
      'Send ClientHello',
      { version: 'TLS 1.3', ALPN: 'h2' },
      'WEB',
    )
    add(
      'TLS',
      'WEB',
      'Send ServerHello and certificate',
      { identity: 'search.example' },
      'PC',
    )
    add('TLS', 'PC', 'Validate service identity', {
      trust: 'Simulated lab trust anchor',
    })
    state.secure = true
    add('TLS', 'PC', 'Complete handshake', { application: 'HTTP/2' }, 'WEB')
  }
  step++
  add(
    'HTTP/2',
    'PC',
    'Send protected search request',
    { method: 'GET', query },
    'GW',
  )
  add(
    'TLS',
    transit,
    'Forward encrypted application data',
    { destination: remote, payload: 'Protected bytes' },
    'R3',
  )
  step++
  const found = search(query)
  add('HTTP/2', 'WEB', 'Rank local index and assemble response', {
    query,
    matches: found.length,
    status: 200,
  })
  step++
  const bytes = new TextEncoder().encode(JSON.stringify(found)).length + 96,
    half = Math.ceil(bytes / 2)
  for (const part of [1, 2]) {
    const size = part === 1 ? half : bytes - half
    add(
      'TCP',
      'WEB',
      'Send response segment ' + part,
      { bytes: size, sequence: part === 1 ? 1 : half + 1 },
      'R3',
      1,
      'DATA-' + part,
    )
    for (const [at, to] of [
      ['R3', transit],
      [transit, 'R1'],
      ['R1', 'GW'],
      ['GW', 'PC'],
    ]) {
      if (scenario === 'loss' && part === 1 && at === transit) {
        add(
          'TCP',
          at,
          'Drop segment 1',
          { reason: 'Injected loss' },
          at,
          1,
          'DATA-1',
        )
        break
      }
      add(
        'TCP',
        at,
        'Forward response segment ' + part,
        { destination: at === 'GW' ? inside : state.tcp, bytes: size },
        to,
        0.125,
        'DATA-' + part,
      )
    }
  }
  if (scenario === 'loss')
    add(
      'TCP',
      'WEB',
      'Retransmit missing first segment',
      { sequence: 1, bytes: half },
      'PC',
      80,
      'DATA-1-R',
    )
  state.delivered = bytes
  add(
    'TCP',
    'PC',
    'Acknowledge complete byte stream',
    { ack: bytes + 1 },
    'WEB',
  )
  step++
  state.results = found
  add(
    'HTTP/2',
    'PC',
    found.length ? 'Render search results' : 'Render empty result page',
    { matches: found.length, 'Delivered bytes': bytes },
  )
  return events
}
export function boundary(events, step) {
  const i = events.findIndex(
    (e) =>
      e.step === step &&
      ((step === 7 && ['R2', 'R4'].includes(e.at)) ||
        (step === 12 && ['R2', 'R4'].includes(e.at))),
  )
  return i >= 0 ? i : events.findIndex((e) => e.step === step)
}
