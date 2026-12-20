import test from 'node:test'
import assert from 'node:assert/strict'
import {
  link,
  pathLoss,
  wavelength,
  scope,
  reception,
} from '../src/wave-model.js'
test('radio reference values and invalid distances', () => {
  assert.equal(wavelength(100), 3)
  assert.equal(wavelength(2400), 0.125)
  assert.equal(pathLoss(100, 1000), 72.45)
  assert.throws(() => pathLoss(100, 0))
  assert.throws(() => wavelength(-1))
})
test('only obstacles on the segment affect the receiver', () => {
  const s = {
    band: 'ir',
    angle: 0,
    wall: 'solid',
    position: 0,
    height: 10,
    rain: 0,
    gain: true,
  }
  assert(!link(s).connected)
  for (const change of [
    { reflection: true },
    { wall: 'door' },
    { wall: 'glass' },
    { position: 6 },
  ])
    assert(link({ ...s, ...change }).connected)
  assert(!link({ ...s, wall: 'clear', angle: 25 }).connected)
  assert(link({ ...s, band: 'low' }).connected)
  assert(!link({ ...s, band: 'wifi' }).connected)
  assert(!link({ ...s, band: 'dish' }).connected)
  assert(link({ ...s, band: 'dish', height: 20 }).connected)
})
test('AM depth, FM phase and tuning', () => {
  const x = [-1, 0, 1]
  assert(scope(x, 'AM', 1.2).envelope[0] < 0)
  assert(scope(x, 'AM', 0.7).envelope[0] > 0)
  assert.notDeepEqual(
    scope(x, 'FM', 0.7).modulated,
    scope(x, 'FM', 0.7).carrier,
  )
  const r = { mode: 'FM', noise: 0, on: true, distance: 5, offset: 0 }
  assert(reception(r).locked)
  assert(!reception({ ...r, offset: 10 }).locked)
  assert(!reception({ ...r, on: false }).locked)
})
