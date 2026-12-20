import test from 'node:test'
import assert from 'node:assert/strict'
import { mobileTrace, mobileLabs } from '../src/mobile.js'
test('all mobile branches are deterministic with ordered checkpoints', () => {
  for (const [id, lab] of Object.entries(mobileLabs))
    for (const profile of Object.keys(lab.variants)) {
      const events = mobileTrace(id, profile)
      assert.deepEqual(events, mobileTrace(id, profile))
      assert.equal(events.at(-1).state.voice, false)
      assert.equal(
        new Set(events.map((e) => e.step)).size,
        events.at(-1).step + 1,
      )
      for (const [i, e] of events.entries())
        if (i) assert(e.timeMs >= events[i - 1].timeMs)
    }
})
test('packet voice stays on the user plane after confirmation', () => {
  for (const [id, profile] of [
    ['S08', 'lte'],
    ['S09', 'nr'],
    ['S09', 'fallback'],
    ['S09', 'nsa'],
  ]) {
    const t = mobileTrace(id, profile),
      speech = t.filter((e) => e.protocol === 'RTP')
    assert.equal(speech.at(-1).to, 'A')
    assert(
      speech.every(
        (e) =>
          e.state.call === 'Confirmed' &&
          !['MME', 'HSS', 'IMS', 'SMF', 'AMF'].includes(e.at),
      ),
    )
    assert.equal(
      speech.some((e) => e.at === 'UPF'),
      profile === 'nr',
    )
    assert.equal(
      speech.some((e) => e.at === 'SGW'),
      profile !== 'nr',
    )
    if (profile === 'nr')
      for (const port of ['N3', 'N6'])
        assert(speech.some((e) => e.fields.Interface === port))
  }
  assert(!mobileTrace('S08', 'active').some((e) => e.protocol === 'Paging'))
  for (const [id, k] of [
    ['S08', 'offline'],
    ['S08', 'unregistered'],
    ['S09', 'blocked'],
  ])
    assert(!mobileTrace(id, k).some((e) => e.protocol === 'RTP'))
})
test('sustained advantage triggers a single switch with stable identity', () => {
  const t = mobileTrace('S10', 'ride')
  const h = t.filter((e) => e.protocol === 'Handover')
  assert.equal(h.length, 5)
  assert(h.every((e) => e.state.call === 'Connected · C204' && e.state.x > 0))
  assert.equal(t.at(-1).state.serving, 'EAST')
  assert(
    mobileTrace('S10', 'recover').some((e) => e.action.includes('recovered')),
  )
  assert.equal(mobileTrace('S10', 'drop').at(-1).fields.Outcome, 'Dropped')
  assert(
    mobileTrace('S10', 'ride', { margin: 6, trigger: 600 }).find(
      (e) => e.protocol === 'Handover',
    ).timeMs > h[0].timeMs,
  )
})
