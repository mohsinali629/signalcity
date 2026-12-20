import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mobileLabs, mobileTrace } from '../src/mobile.js'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5180/')
  await p.waitForFunction(() => window.signalLab?.state.pose)
  await p.locator('#speed').selectOption('4')
  for (const [id, lab] of Object.entries(mobileLabs)) {
    await p.locator('#lesson').selectOption(id)
    for (const variant of Object.keys(lab.variants)) {
      await p.locator('#experiment').click()
      await p.locator('#scenario').selectOption(variant)
      if (variant === 'recover') await p.locator('#margin').selectOption('6')
      await p.locator('#apply').click()
      await p.locator('#watch-mode').click()
      const last = mobileTrace(id, variant).at(-1)
      await p.waitForFunction(
        (step) =>
          window.signalLab.state.step === step &&
          window.signalLab.state.settled,
        last.step,
        { timeout: 30000 },
      )
      const result = await p.locator('#guide-content').innerText()
      assert(result.includes(last.fields.Outcome), result)
      if (variant === 'fallback') assert(result.includes('LTE'))
      console.log(id, variant, last.fields.Outcome)
      if (variant === 'ride')
        await p.screenshot({ path: 'evidence/moving-call.png' })
      await p.locator('[data-view="topology"]').click()
      assert((await p.locator('#diagram .node').count()) >= 4)
      await p.locator('[data-view="city"]').click()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
