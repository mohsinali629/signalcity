import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.BROWSER_PATH || (existsSync(edge) ? edge : undefined),
  args: ['--disable-webgl'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const external = [],
    errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (new URL(req.url()).hostname !== '127.0.0.1') external.push(req.url())
  })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled')
      },
    })
  })
  await page.goto(process.env.LAB_URL || 'http://127.0.0.1:5173/', {
    waitUntil: 'networkidle',
  })
  assert(await page.locator('#diagram').isVisible())
  await page.locator('#query').fill('<qzzxv>')
  await page.locator('#query').press('Enter')
  await page.locator('#play').click()
  await page.locator('[data-step="13"]').click()
  assert.match(
    await page.locator('#guide-content').innerText(),
    /No matching documents/,
  )
  await page.locator('[data-nav="devices"]').click()
  await page.locator('#device-search').fill('bridge')
  await page.locator('#device-list [data-inspect="R2"]').press('Enter')
  assert.match(await page.locator('#drawer').innerText(), /10.0.0.6/)
  await page.keyboard.press('Escape')
  await page.locator('[data-nav="notes"]').click()
  await page.locator('[data-answer="gw"]').press('Enter')
  assert.match(await page.locator('#answer1').innerText(), /Correct/)
  await page.keyboard.press('Escape')
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log(
    'Passed topology fallback, storage disabled, local-only requests, empty search, narrow display and keyboard inspection',
  )
} finally {
  await browser.close()
}
