import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { labs } from '../src/network-labs.js'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (error) => errors.push(error.message))
  await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5180/')
  await p.waitForFunction(() => window.signalLab?.state.pose)
  await p.locator('#speed').selectOption('4')
  for (const [id, lab] of Object.entries(labs)) {
    await p.locator('#lesson').selectOption(id)
    for (const variant of Object.keys(lab.variants)) {
      await p.locator('#experiment').click()
      await p.locator('#scenario').selectOption(variant)
      await p.locator('#apply').click()
      await p.locator('#watch-mode').click()
      await p.waitForFunction(
        (n) =>
          window.signalLab.state.step === n && window.signalLab.state.settled,
        lab.stops.length - 1,
        { timeout: 45000 },
      )
      const guide = await p.locator('#guide-content').innerText()
      assert.match(guide, id === 'S04' ? /River Park/ : /Delivered/)
      console.log('Completed', id, variant)
    }
    await p.locator('[data-view="topology"]').click()
    const device = id === 'S02' ? 'PR' : id === 'S03' ? 'R4' : 'WEB'
    await p.locator('#diagram [data-inspect="' + device + '"]').click()
    assert(await p.locator('#drawer').isVisible())
    await p.keyboard.press('Escape')
    await p.locator('[data-view="city"]').click()
    await p.locator('[data-nav="notes"]').click()
    assert.match(await p.locator('#drawer').innerText(), /Evidence worksheet/)
    await p.keyboard.press('Escape')
  }
  await p.locator('#lesson').selectOption('S01')
  assert.match(await p.locator('h1').innerText(), /web search/)
  await p.locator('#experiment').click()
  await p.locator('#scenario').selectOption('backup')
  await p.locator('#apply').click()
  await p.locator('[data-step="7"]').click()
  assert.match(await p.locator('#guide-content').innerText(), /Hill router/)
  await p.locator('#guide-content .guide-device').click()
  assert.match(await p.locator('#drawer').innerText(), /10\.0\.0\.14/)
  await p.keyboard.press('Escape')
  await p.locator('#watch-mode').click()
  await p.waitForFunction(
    () => window.signalLab.state.step === 13 && window.signalLab.state.settled,
  )
  assert.match(
    await p.locator('#guide-content').innerText(),
    /River Park walking trail/,
  )
  console.log('Confirmed S01 search over R4 and lesson worksheets')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
