import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, search, boundary, lookup } from '../src/engine.js'
import { devices, scenarios } from '../src/content.js'
const cold = simulate()
test('all fourteen stops have deterministic, ordered and independent checkpoints', () => {
  assert.deepEqual(
    [...new Set(cold.map((e) => e.step))],
    Array.from({ length: 14 }, (_, i) => i),
  )
  assert.deepEqual(simulate(), cold)
  for (const [i, e] of cold.entries()) {
    assert(devices[e.at] && devices[e.to])
    if (i) assert(e.timeMs > cold[i - 1].timeMs)
  }
  assert.equal(cold[0].state.arp, null)
  assert.equal(cold.at(-1).state.results.length, 2)
  assert(cold.at(-1).state.secure)
})
test('ARP resolves the gateway and the simulated DNS walk returns a 300 s address record', () => {
  assert.match(cold.find((e) => e.protocol === 'ARP').action, /192.168.10.1/)
  assert.deepEqual(
    cold
      .filter((e) => e.step === 5 && e.at === 'DNS' && e.protocol === 'DNS')
      .map((e) => Object.values(e.fields)[0]),
    ['.example', 'search.example', '203.0.113.80'],
  )
  assert.equal(cold.findLast((e) => e.step === 5).state.dnsLifetime, 300)
})
test('marked SYN preserves the destination, applies NAT once and replaces each routed envelope', () => {
  const syn = cold.filter((e) => e.unit === 'SYN-1')
  assert.deepEqual(
    syn.slice(0, 3).map((e) => e.fields.TTL),
    [64, 64, 64],
  )
  const routed = syn.slice(3)
  assert.deepEqual(
    routed.map((e) => e.fields['TTL out']),
    [63, 62, 61, 60],
  )
  for (const [i, e] of routed.entries()) {
    assert.equal(e.fields.Destination, '203.0.113.80:443')
    assert.equal(e.fields['Source out'], '192.0.2.2:40001')
    if (i) assert.equal(e.fields['Frame in'], routed[i - 1].fields['Frame out'])
  }
  const r2 = cold[boundary(cold, 7)]
  assert.equal(r2.at, 'R2')
  assert.equal(r2.fields['Next hop'], '10.0.0.6')
  assert.equal(r2.fields['Matched prefix'], '203.0.113.0/24')
  assert.equal(lookup('R1', '198.51.100.53')[2], 'dns0')
  assert.equal(r2.state.udp, '192.0.2.2:40000')
  assert.equal(cold.find((e) => e.unit === 'SYNACK-2').fields.TTL, 64)
})
test('only endpoints expose the query and reverse translation delivers response bytes', () => {
  const q = '<script>local-only</script>'
  for (const e of simulate(q))
    if (!['PC', 'WEB'].includes(e.at))
      assert(!JSON.stringify(e.fields).includes(q))
  const final = cold.at(-1).state
  assert(final.delivered > 0)
  assert(
    cold.some(
      (e) =>
        e.at === 'GW' &&
        e.unit === 'DATA-1' &&
        e.fields.destination === '192.168.10.20:51514',
    ),
  )
  assert.deepEqual(search('qzzxv'), [])
  assert.deepEqual(search(''), [])
})
test('browser cache, recursive cache, expiry and reuse have distinct traces', () => {
  const warm = simulate(undefined, 'warm'),
    resolver = simulate(undefined, 'resolver'),
    expired = simulate(undefined, 'expired'),
    reuse = simulate(undefined, 'reuse')
  assert(!warm.some((e) => e.protocol === 'UDP'))
  assert(warm.some((e) => e.unit === 'SYN-1'))
  assert.equal(warm.at(-1).state.results.length, 2)
  assert(resolver.some((e) => e.protocol === 'UDP'))
  assert(!resolver.some((e) => e.action.includes('simulated root')))
  assert(expired.some((e) => e.action.includes('simulated root')))
  assert(!reuse.some((e) => e.unit === 'SYN-1'))
  assert(!reuse.some((e) => e.action.includes('ClientHello')))
})
test('resolver failure stops before transport, a missing document returns a page, and loss recovers', () => {
  const failed = simulate(undefined, 'failure')
  assert.equal(failed.at(-1).step, 5)
  assert(failed.at(-1).state.error)
  assert.equal(failed.at(-1).state.tcp, null)
  const empty = simulate('qzzxv').at(-1)
  assert.equal(empty.step, 13)
  assert.deepEqual(empty.state.results, [])
  assert.equal(empty.state.error, null)
  const loss = simulate(undefined, 'loss')
  assert(loss.some((e) => e.unit === 'DATA-1-R'))
  assert.equal(loss.at(-1).state.delivered, cold.at(-1).state.delivered)
})
test('every supported branch has valid device references and seekable boundaries', () => {
  for (const s of Object.keys(scenarios)) {
    const trace = simulate(undefined, s)
    for (let i = 0; i <= trace.at(-1).step; i++)
      assert.equal(trace[boundary(trace, i)].step, i)
    for (const e of trace) assert(devices[e.at] && devices[e.to])
  }
  assert.throws(() => simulate('x', 'oops'))
})
