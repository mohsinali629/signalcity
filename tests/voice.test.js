import test from 'node:test'
import assert from 'node:assert/strict'
import { callTrace, releaseCall, voiceLabs } from '../src/voice.js'
for (const [id, lab] of Object.entries(voiceLabs)) {
  test(id + ' call lifecycle, failures and early release', () => {
    for (const condition of Object.keys(lab.variants)) {
      const trace = callTrace(id, condition)
      assert.equal(trace.at(-1).state.phase, 'Idle')
      assert.equal(trace.at(-1).state.slot, 'Free')
      assert.equal(trace.filter((e) => e.step === 1).at(-1).state.digits, '204')
      assert(
        !trace.some((e) => e.fields.Caption && e.state.phase !== 'Answered'),
      )
      if (
        ['busy', 'full', 'signal', 'unanswered', 'missing'].includes(condition)
      )
        assert(!trace.some((e) => e.fields.Caption))
      for (const event of trace.slice(0, -1)) {
        const end = releaseCall(id, event, event.step + 1, 5)
        assert.equal(end.at(-1).state.slot, 'Free')
        assert.equal(end.at(-1).state.media, 'Silent')
      }
    }
  })
}
test('call control and media conversion are separately inspectable', () => {
  const events = callTrace('S07', 'normal')
  assert(events.some((e) => e.protocol === 'ISUP' && e.at === 'CTRL'))
  assert(events.some((e) => e.protocol === 'Mapping' && e.at === 'MG'))
  assert(events.some((e) => e.protocol === 'RTP' && e.at === 'MG'))
  const late = (condition) =>
    callTrace('S06', condition).filter((e) => e.fields.Playout === 'Late · gap')
  assert.equal(late('jitter').length, 1)
  assert.equal(late('buffer').length, 0)
})
