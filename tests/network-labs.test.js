import test from 'node:test'
import assert from 'node:assert/strict'
import { networkTrace, labs, bestRoute } from '../src/network-labs.js'
import { simulate } from '../src/engine.js'
for (const [id, lab] of Object.entries(labs)) {
  test(id + ' variants have deterministic, complete event boundaries', () => {
    for (const variant of Object.keys(lab.variants)) {
      const run = networkTrace(id, variant)
      assert.deepEqual(run, networkTrace(id, variant))
      assert.equal(new Set(run.map((e) => e.step)).size, lab.stops.length)
      assert.equal(new Set(run.map((e) => e.id)).size, run.length)
    }
  })
}
test('association, lease, on-link delivery, gateway failure and repair', () => {
  const t = networkTrace('S02', 'home')
  assert.deepEqual(
    t.filter((e) => e.protocol === 'DHCP').map((e) => e.action),
    ['Discover', 'Offer', 'Request', 'Acknowledge'],
  )
  assert.equal(
    t.find((e) => e.action === 'Acknowledge').fields.Address,
    '192.168.10.20',
  )
  assert.equal(
    t.find((e) => e.step === 2 && e.protocol === 'ARP').fields.Target,
    '192.168.10.30',
  )
  assert.equal(
    t.find((e) => e.step === 3 && e.protocol === 'ARP').fields.Target,
    '192.168.10.1',
  )
  assert(
    t.some(
      (e) => e.step === 4 && e.at === 'PR' && e.fields.Outcome === 'Delivered',
    ),
  )
  assert(
    t.some(
      (e) => e.step === 4 && e.fields.Outcome === 'Remote delivery failed',
    ),
  )
  assert.equal(t.at(-1).fields.Outcome, 'Delivered')
})
test('both fibre states drive forwarding, withdrawal and restoration', () => {
  assert.equal(bestRoute(true, true).cost, 20)
  assert.equal(bestRoute(false, true).cost, 40)
  assert.equal(bestRoute(false, false), null)
  const t = networkTrace('S03', 'both')
  assert.equal(t.find((e) => e.step === 3 && e.protocol === 'IPv4').to, 'R4')
  assert(t.some((e) => e.step === 4 && e.fields.Outcome === 'Dropped'))
  assert.equal(t.at(-1).fields.Via, 'R2')
  const backup = simulate(undefined, 'backup')
  assert.equal(
    backup.find((e) => e.step === 7 && e.at === 'R4').fields['Next hop'],
    '10.0.0.14',
  )
  assert(!backup.some((e) => e.at === 'R2' || e.to === 'R2'))
  assert.equal(backup.at(-1).state.results.length, 2)
})
test('address family and transport comparisons control one factor at a time', () => {
  const tcp = networkTrace('S04', 'v6'),
    quic = networkTrace('S04', 'quic')
  assert.deepEqual(
    tcp.filter((e) => e.step < 3),
    quic.filter((e) => e.step < 3),
  )
  assert(quic.some((e) => e.fields.Type === 'AAAA'))
  assert.deepEqual(
    quic.filter((e) => e.protocol === 'IPv6').map((e) => e.fields['Hop Limit']),
    [63, 62, 61, 60],
  )
  assert(!quic.some((e) => e.protocol === 'TCP'))
  assert.equal(tcp.at(-1).fields['Map released'], 'After recovery')
  assert.equal(quic.at(-1).fields['Map released'], 'Before recovery')
  assert.equal(
    tcp.at(-1).fields['Delivered bytes'],
    quic.at(-1).fields['Delivered bytes'],
  )
})
