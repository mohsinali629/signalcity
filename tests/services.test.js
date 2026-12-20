import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceLabs, serviceTrace, trunk, edgeDelay } from '../src/services.js'
test('all F profiles have a complete, replayable trace', () => {
  for (const [id, lab] of Object.entries(serviceLabs))
    for (const profile of Object.keys(lab.variants)) {
      const t = serviceTrace(id, profile)
      assert.deepEqual(t, serviceTrace(id, profile))
      assert.equal(t.at(-1).step, lab.stops.length - 1)
      assert(
        t.every((e, i) => !i || e.timeMs >= t[i - 1].timeMs),
        profile,
      )
    }
})
test('replication location and on-demand stall', () => {
  for (const [p, n] of [
    ['group', 6],
    ['individual', 18],
  ])
    assert.equal(
      serviceTrace('S13', p).findLast((e) => e.step === 2).fields[
        'Trunk Mbit/s'
      ],
      n,
    )
  assert.equal(
    serviceTrace('S13', 'slow').find((e) => e.step === 4).fields.Rebuffer,
    '4.0 s',
  )
})
test('local breakout wins until edge queue dominates', () => {
  assert(edgeDelay('edge').total < edgeDelay('remote').total)
  assert(edgeDelay('busy').total > edgeDelay('remote').total)
  assert.equal(edgeDelay('raw').bytes, 100 * edgeDelay('edge').bytes)
})
test('finite queue conserves traffic under each scheduler and failure profile', () => {
  for (const id of ['S15', 'S17'])
    for (const p of Object.keys(serviceLabs[id].variants)) {
      const { stats, capacity } = trunk(p, id === 'S17')
      for (const s of Object.values(stats))
        assert.equal(s.offered, s.sent + s.dropped + s.queued)
      assert(Object.values(stats).reduce((n, s) => n + s.sent, 0) <= capacity)
    }
  assert(trunk('priority').stats.voice.wait < trunk('fifo').stats.voice.wait)
})
test('pause leaves installed entries and existing sessions intact', () => {
  const t = serviceTrace('S16', 'paused')
  assert.equal(t[2].fields.Video, 'R2')
  assert.equal(t[4].fields.New, 'Waiting')
  assert.equal(serviceTrace('S16', 'alternate')[4].fields.Existing, 'Host A')
})
test('match day steady traffic excludes the separate search burst', () => {
  const cut = trunk('cut', true),
    group = trunk('group', true)
  assert.equal(cut.load, 22.1)
  assert.equal(group.load, 10.1)
  assert.equal(group.stats.search.sent, 24)
  assert(group.gap < cut.gap)
  assert.equal(trunk('clean', true).gap, 0)
})
