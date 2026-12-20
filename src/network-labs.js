import { search } from './engine.js'

export const labs = {
  S02: {
    title: 'Joining the network',
    summary:
      'Join Wi-Fi, acquire a lease and test what the laptop can actually reach.',
    stops: [
      'Join the wireless LAN',
      'Acquire a DHCP lease',
      'Deliver to the printer',
      'Reach the campus',
      'Change the gateway',
      'Restore connectivity',
    ],
    variants: { home: 'West Homes Wi-Fi', campus: 'Campus guest Wi-Fi' },
    prompt: 'Teaching Wi-Fi network',
    question: 'Which IP does ARP resolve for the remote campus server?',
    answer:
      'The gateway on the laptop’s subnet. The printer, in contrast, is resolved directly.',
  },
  S03: {
    title: 'A fibre cut at the bridge',
    summary:
      'Interrupt a crossing, inspect the forwarding table and recover the campus route.',
    stops: [
      'Inspect the access link',
      'Choose a crossing',
      'Cut the bridge fibre',
      'Converge via the hill',
      'Lose both crossings',
      'Restore the bridge',
    ],
    variants: {
      both: 'Both crossings available',
      bridge: 'Bridge span down',
      hill: 'Hill span down',
      neither: 'Both spans down',
    },
    prompt: 'Initial crossing state',
    question: 'Which router replaces R2 after the bridge fibre fails?',
    answer:
      'R4, while both hill links are available. The surviving path costs 40 and has two transit links.',
  },
  S04: {
    title: 'IPv6 and QUIC',
    summary:
      'Compare address discovery, protected transport and two streams sharing a connection.',
    stops: [
      'Configure the client',
      'Resolve the endpoint',
      'Forward the request',
      'Establish transport',
      'Request two streams',
      'Lose one packet',
      'Recover the response',
    ],
    variants: {
      v4: 'IPv4 · HTTP/2 over TCP',
      v6: 'IPv6 · HTTP/2 over TCP',
      quic: 'IPv6 · HTTP/3 over QUIC',
    },
    prompt: 'Protocol profile',
    question:
      'Can the second stream be delivered while the first has missing bytes?',
    answer:
      'With QUIC it can, when its own data and dependencies are complete. Both streams still share congestion control.',
  },
}

function join(variant, emit, {host=20,mask=24,wrong=254}) {
  const subnet = variant === 'campus' ? '192.168.20.' : '192.168.10.'
  const ip = subnet + host,
    gateway = subnet + '1',
    printer = subnet + '30'
  const lease = {
    Address: ip,
    Mask: '255.255.255.'+(256-2**(32-mask)),
    Gateway: gateway,
    DNS: '198.51.100.53',
    Lifetime: '3600 s',
  }
  emit(0, 'Wi-Fi', 'PC', 'Disconnect laptop', {
    Association: 'Offline',
    Address: 'Unassigned',
  })
  emit(
    0,
    'Wi-Fi',
    'PC',
    'Select teaching network',
    { SSID: labs.S02.variants[variant] },
    'AP',
  )
  emit(
    0,
    'Wi-Fi',
    'AP',
    'Associate and complete simplified link authentication',
    { SSID: labs.S02.variants[variant], Address: 'Unassigned' },
    'PC',
  )
  for (const [i, action] of [
    'Discover',
    'Offer',
    'Request',
    'Acknowledge',
  ].entries()) {
    const client = i % 2 === 0
    emit(
      1,
      'DHCP',
      client ? 'PC' : 'GW',
      action,
      i === 0
        ? { Source: '0.0.0.0:68', Destination: '255.255.255.255:67' }
        : i === 2
          ? { 'Requested address': ip, Server: gateway }
          : lease,
      client ? 'GW' : 'PC',
    )
  }
  function deliver(step, remote, configured) {
    const destination = remote ? '203.0.113.80' : printer
    const target = remote ? configured : destination
    emit(step, 'IPv4', 'PC', 'Compare destination with the connected /'+mask, {
      Destination: destination,
      'ARP target': target,
    })
    emit(
      step,
      'ARP',
      'PC',
      'Broadcast neighbour request',
      { Target: target },
      'SW',
    )
    emit(
      step,
      'Ethernet',
      'SW',
      'Learn laptop port and flood broadcast',
      { Learned: 'PC → access0', Egress: 'Other LAN ports' },
      remote ? 'GW' : 'PR',
    )
    if (remote && configured !== gateway) {
      emit(step, 'ARP', 'PC', 'Gateway lookup times out', {
        Target: target,
        Outcome: 'Remote delivery failed',
      })
      return
    }
    const peer = remote ? 'GW' : 'PR'
    emit(step, 'ARP', peer, 'Reply to laptop', { Address: target }, 'SW')
    emit(
      step,
      'Ethernet',
      'SW',
      'Learn peer port and unicast reply',
      {
        Learned: peer + ' → ' + (remote ? 'gateway0' : 'printer0'),
        Egress: 'access0',
      },
      'PC',
    )
    emit(
      step,
      'Ethernet',
      'SW',
      'Forward data on learned unicast port',
      { Destination: destination, Port: remote ? 'gateway0' : 'printer0' },
      peer,
    )
    emit(
      step,
      'IPv4',
      remote ? 'GW' : 'PR',
      remote ? 'Forward to campus' : 'Deliver local print job',
      { Destination: destination, Outcome: 'Delivered' },
      remote ? 'WEB' : 'PR',
    )
  }
  deliver(2, false, gateway)
  deliver(3, true, gateway)
  emit(4, 'ARP', 'PC', 'Clear neighbour cache for repeat probe', {
    Reason: 'Observe resolution again',
  })
  emit(4, 'Config', 'PC', 'Set incorrect default gateway', {
    Gateway: subnet + wrong,
  })
  deliver(4, false, subnet + wrong)
  deliver(4, true, subnet + wrong)
  emit(5, 'Config', 'PC', 'Restore leased gateway', lease)
  deliver(5, true, gateway)
}

export function bestRoute(bridge, hill, {main=10,north=20}={}) {
  const candidates = [
    { via: 'R2', up: bridge, cost: main * 2, next: '10.0.0.2' },
    { via: 'R4', up: hill, cost: north * 2, next: '10.0.0.10' },
  ]
  return (
    candidates.filter((r) => r.up).sort((a, b) => a.cost - b.cost)[0] ?? null
  )
}
function crossing(variant, emit, config) {
  let bridge = ['both', 'hill'].includes(variant),
    hill = ['both', 'bridge'].includes(variant)
  function send(step, proto, at, action, fields = {}, to = at) {
    emit(
      step,
      proto,
      at,
      action,
      {
        'Bridge span': bridge ? 'Up' : 'Down',
        'Hill span': hill ? 'Up' : 'Down',
        'Preferred path':bestRoute(bridge,hill,config)?.via ?? 'None',
        ...fields,
      },
      to,
    )
  }
  function forward(step) {
    const r = bestRoute(bridge, hill, config)
    if (!r) {
      send(step, 'IPv4', 'R1', 'No route to campus', {
        Destination: '203.0.113.80',
        Outcome: 'Dropped',
      })
      return
    }
    send(
      step,
      'IPv4',
      'R1',
      'Forward via ' + r.via,
      {
        'Matched prefix': '203.0.113.0/24',
        'Next hop': r.next,
        Cost: r.cost,
        'TTL out': 62,
      },
      r.via,
    )
    send(
      step,
      'IPv4',
      r.via,
      'Forward to R3',
      {
        'Matched prefix': '203.0.113.0/24',
        'Next hop': r.via === 'R2' ? '10.0.0.6' : '10.0.0.14',
        'TTL in': 62,
        'TTL out': 61,
      },
      'R3',
    )
    send(
      step,
      'IPv4',
      'R3',
      'Deliver to campus',
      { Outcome: 'Delivered', Via: r.via, Cost: r.cost },
      'WEB',
    )
  }
  function converge(step, at) {
    send(
      step,
      'OSPF',
      at,
      'Flood link-state update',
      { Area: 0, Timing: 'Illustrative detection and installation intervals' },
      'R1',
    )
    const r = bestRoute(bridge, hill, config)
    send(
      step,
      'OSPF',
      'R1',
      r ? 'Install least-cost route' : 'Withdraw service route',
      {
        Prefix: '203.0.113.0/24',
        Via: r?.via ?? 'None',
        Cost: r?.cost ?? 'Unreachable',
      },
    )
  }
  send(
    0,
    'Ethernet',
    'GW',
    'Send electrical Ethernet frame',
    { Medium: 'Copper', Length: '2 m', Rate: '1 Gbit/s', Queue: '0 packets' },
    'ONT',
  )
  send(
    0,
    'Optical',
    'ONT',
    'Convert electrical signalling to light',
    { Medium: 'Fibre', Length: '1 km', Rate: '1 Gbit/s', Queue: '0 packets' },
    'R1',
  )
  forward(1)
  const previouslySelected = bestRoute(bridge,hill,config)?.via
  const wasUp = bridge
  bridge = false
  send(
    2,
    'Link',
    'R2',
    wasUp ? 'Cut R2–R3 fibre' : 'Confirm R2–R3 already down',
    {
      Interfaces: 'R2 east0 / R3 west0 down',
      Outcome: !wasUp ? 'Link unavailable' :
        previouslySelected==='R2' ? 'In-flight packet lost' : 'Traffic remains on R4',
    },
  )
  converge(3, 'R2')
  forward(3)
  hill = false
  send(4, 'Link', 'R4', 'Disable hill crossing', {
    Interfaces: 'R4 east0 / R3 hill0 down',
  })
  converge(4, 'R4')
  forward(4)
  bridge = true
  hill = true
  send(5, 'Link', 'R2', 'Restore both spans', { Interfaces: 'Operational' })
  converge(5, 'R2')
  forward(5)
}

function modern(profile, query, emit) {
  const v6 = profile !== 'v4',
    quic = profile === 'quic',
    ip = v6 ? 'IPv6' : 'IPv4'
  const source = v6 ? '2001:db8:10::20' : '192.168.10.20',
    dst = v6 ? '2001:db8:80::80' : '203.0.113.80'
  if (v6)
    emit(
      0,
      'ICMPv6',
      'GW',
      'Receive router advertisement',
      {
        Prefix: '2001:db8:10::/64',
        'Default router': 'fe80::1',
        'Client address': source,
        'Other family': 'IPv4 lease active',
      },
      'PC',
    )
  else
    emit(0, ip, 'PC', 'Use existing IPv4 lease', {
      Address: source,
      Gateway: '192.168.10.1',
    })
  emit(
    0,
    v6 ? 'ICMPv6' : 'ARP',
    'PC',
    v6 ? 'Solicit neighbour advertisement' : 'Resolve gateway hardware address',
    { Target: v6 ? 'fe80::1' : '192.168.10.1' },
    'GW',
  )
  emit(
    0,
    v6 ? 'ICMPv6' : 'ARP',
    'GW',
    v6 ? 'Return neighbour advertisement' : 'Reply to ARP',
    { MAC: '02:53:43:00:00:03' },
    'PC',
  )
  emit(
    1,
    'DNS',
    'PC',
    'Query search.example',
    { Type: v6 ? 'AAAA' : 'A' },
    'DNS',
  )
  emit(1, 'DNS', 'DNS', 'Return service address', { Address: dst }, 'PC')
  for (const [i, at] of ['GW', 'R1', 'R2', 'R3'].entries())
    emit(
      2,
      ip,
      at,
      'Forward towards service',
      {
        Source: v6 ? source : '192.0.2.2',
        Destination: dst,
        [v6 ? 'Hop Limit' : 'TTL']: 63 - i,
        Translation: v6 ? 'None' : 'Home gateway mapping',
      },
      ['R1', 'R2', 'R3', 'WEB'][i],
    )
  if (quic) {
    emit(
      3,
      'QUIC',
      'PC',
      'Send QUIC Initial with TLS ClientHello',
      { Carrier: 'UDP', Port: 443 },
      'WEB',
    )
    emit(
      3,
      'QUIC',
      'WEB',
      'Complete integrated TLS 1.3 handshake',
      { ALPN: 'h3' },
      'PC',
    )
  } else {
    for (const [i, a] of ['SYN', 'SYN–ACK', 'ACK'].entries())
      emit(
        3,
        'TCP',
        i === 1 ? 'WEB' : 'PC',
        a,
        { Port: 443 },
        i === 1 ? 'PC' : 'WEB',
      )
    emit(
      3,
      'TLS',
      'WEB',
      'Authenticate service and establish keys',
      { ALPN: 'h2' },
      'PC',
    )
  }
  const app = quic ? 'HTTP/3' : 'HTTP/2'
  for (const stream of ['Results', 'Map'])
    emit(
      4,
      app,
      'PC',
      'Request ' + stream.toLowerCase(),
      { Query: query, Stream: stream, 'Response bytes': 1200 },
      'WEB',
    )
  emit(5, quic ? 'QUIC' : 'TCP', 'R2', 'Drop first results packet', {
    Stream: 'Results',
    Bytes: 1200,
  })
  emit(5, app, 'PC', 'Receive complete map payload', {
    Stream: 'Map',
    Delivery: quic ? 'Delivered' : 'Buffered behind missing TCP bytes',
    'Shared congestion control': 'Yes',
  })
  emit(
    6,
    quic ? 'QUIC' : 'TCP',
    'WEB',
    'Retransmit missing results bytes',
    { Bytes: 1200 },
    'PC',
  )
  emit(6, app, 'PC', 'Render both responses', {
    Results:
      search(query)
        .map((r) => r.title)
        .join(' · ') || 'No matches',
    'Delivered bytes': 2400,
    'Map released': quic ? 'Before recovery' : 'After recovery',
  })
}
export function networkTrace(id, variant, query = 'River Park opening hours', config = {}) {
  const lab = labs[id]
  if (!lab || !Object.hasOwn(lab.variants, variant))
    throw new Error('Unknown networking lesson configuration')
  const events = []
  function emit(step, protocol, at, action, fields = {}, to = at) {
    const n = events.length + 1
    events.push({
      id: 'E' + String(n).padStart(3, '0'),
      step,
      protocol,
      at,
      to,
      action,
      fields,
      timeMs: n * 2,
      state: {},
      unit: '',
    })
  }
  const {host=20,mask=24,wrong=254,main=10,north=20}=config
  if(![host,mask,wrong,main,north].every(Number.isInteger) || mask<24 || mask>27 || Math.min(host,wrong)<2 ||
    Math.max(host,wrong)>=2**(32-mask)-1 || new Set([host,wrong,30]).size<3 ||
    Math.min(main,north)<1 || Math.max(main,north)>100) throw Error('Check LAN hosts, prefix and route costs')
  if (id === 'S02') join(variant, emit, config)
  if (id === 'S03') crossing(variant, emit,config)
  if (id === 'S04') modern(variant, query, emit)
  return events
}
