import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 900 } })
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  await p.addInitScript(() => {
    window.sources = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.sources.push(this)
      return start.apply(this, args)
    }
  })
  await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5180/')
  const select = (id, v) => p.locator('#' + id).selectOption(v)
  const click = (s) => p.locator(s).click()
  const read = (id) => p.locator('#' + id).innerText()
  const slider = (id, v) =>
    p.locator('#' + id).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
  await select('lesson', 'S11')
  await p.waitForFunction(() =>
    document
      .querySelector('#scope')
      ?.getContext('2d')
      .getImageData(0, 0, 820, 370)
      .data.some((x) => x),
  )
  await p.screenshot({ path: 'evidence/radio.png' })
  assert.equal(await p.evaluate(() => window.sources.length), 0)
  await click('#listen')
  await p.waitForFunction(() => window.sources.length)
  const audible = () =>
    p.evaluate(() =>
      window.sources
        .at(-1)
        .buffer.getChannelData(0)
        .some((x) => Math.abs(x) > 0.01),
    )
  assert(await audible())
  await click('[data-monitor="0"]')
  await click('[data-monitor="2"]')
  await slider('tuning', 10)
  assert(!(await audible()))
  await click('[data-receiver="1"]')
  assert(await audible())
  await click('#power')
  assert(!(await audible()))
  await click('[data-receiver="0"]')
  assert.match(await read('reception'), /No lock/)
  await click('#retune')
  assert(await audible())
  await click('[data-monitor="1"]')
  await slider('depth', 140)
  assert.match(await read('reception'), /Overmodulated/)
  await select('track', 'sunset')
  await p.waitForFunction(() => window.sources.at(-1).buffer.duration > 11)
  assert(await audible())
  await click('#freeze')
  await click('#listen')
  await select('lesson', 'S12')
  await select('band', 'ir')
  await select('wall', 'solid')
  assert.match(await read('budget'), /Disconnected/)
  await click('#reflection')
  assert.match(await read('budget'), /Connected/)
  await select('wall', 'door')
  await slider('angle', 30)
  assert.match(await read('budget'), /Disconnected/)
  await click('#repair')
  assert.match(await read('budget'), /Connected/)
  await select('band', 'dish')
  await select('wall', 'solid')
  assert.match(await read('budget'), /Disconnected/)
  await p.screenshot({ path: 'evidence/propagation.png' })
  await slider('height', 20)
  assert.match(await read('budget'), /Connected/)
  await p.setViewportSize({ width: 390, height: 844 })
  for (const id of ['S11', 'S12']) {
    await select('lesson', id)
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  await select('lesson', 'S01')
  assert(await p.locator('#guide-main').isVisible())
  assert.deepEqual(errors, [])
  console.log(
    'Passed radio, mute, tuning, both tracks, independent receivers, obstruction, recovery, mobile and return to S01',
  )
} finally {
  await browser.close()
}
