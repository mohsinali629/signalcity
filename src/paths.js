// Display state derived from the same event used by the inspector.
export function describePath(lesson, scenario, e) {
  const {at, to, protocol, fields, state} = e
  const cut = lesson === 'S17' && fields.Interruption === '80 ms'
  const down = fields['Bridge span'] === 'Down' || scenario === 'backup' ||
    cut || (lesson === 'S17' && state.via === 'R4')
  const hillDown = fields['Hill span'] === 'Down'
  const blocked = cut || (down && hillDown)
  const backup = !blocked && (down || state.via === 'R4' || fields['Preferred path'] === 'R4')
  const failed = (protocol === 'Link' && (cut || /down/i.test(fields.Interfaces))) ||
    /lost|no route|unavailable|failed|dropped/i.test(fields.Outcome || '') ||
    state.phase === 'Failed' || state.error || /interrupted/i.test(e.action)
  const air = (at === 'PC' && to === 'AP') || (to === 'PC' && at === 'AP') ||
    ([at,to].some(x=>['WEST','EAST'].includes(x)) &&
     [at,to].some(x=>['A','B','BUS','SENSOR'].includes(x)))
  const type = failed ? 'failure' : /^(RTP|G\.711|Speech)$/.test(protocol) ? 'speech' :
    /^(Local loop|Keypad|Exchange|Alert|Access|Contacts|Release|Fallback|Measurement|Wi-Fi|SIP|SDP|ISUP|DTMF|SS7|OSPF|ARP|DHCP|ICMPv6|IGMP|RRC|NAS|IMS|Paging|Control|SDN|Policy|Handover|Routing|Link|Handset|Registration|Bearer|QoS)/i.test(protocol) ? 'control' : 'data'
  const [color, symbol, name] = {
    failure:['#ff907c','×','Interrupted'], speech:['#7affa5','⇄','Speech'],
    control:['#ffc167','◆','Control'], data:['#61e8ff','➜','Data']
  }[type]
  return {lesson, type, air, color, symbol, name, down, hillDown, backup, blocked,
    backbone: ['S01','S03','S04','S13','S15','S16','S17'].includes(lesson)}
}
