import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const localEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  executablePath:
    process.env.BROWSER_PATH || (existsSync(localEdge) ? localEdge : undefined),
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
  ],
})
const page = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  deviceScaleFactor: 1,
})
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning')
    console.log(msg.type(), msg.text())
})
try {
  await page.goto(process.env.LAB_URL || 'http://127.0.0.1:5173/', {
    waitUntil: 'networkidle',
  })
  await page.waitForFunction(() => window.signalLab?.state.pose?.length === 6)
  await mkdir('evidence', { recursive: true })
  await page.screenshot({ path: 'evidence/city-overview.png' })
  await page
    .locator('#viewport')
    .screenshot({
      path: 'evidence/riverside.png',
      style:
        '.view-top,.view-bottom,.scene-info,.mapbox,.labels{visibility:hidden!important}',
    })
  console.log('Captured wide city view')
  if (process.argv.includes('--capture-only')) process.exitCode = 0
  else {
    const state = () => page.evaluate(() => window.signalLab.state)
    await page.locator('#follow').click()
    const fixed = (await state()).pose
    await page.locator('#speed').selectOption('4')
    await page.locator('#guide-main').click()
    for (let step = 0; step < 14; step++) {
      await page.waitForFunction(
        (step) =>
          window.signalLab.state.step === step &&
          window.signalLab.state.settled,
        step,
        { timeout: 30000 },
      )
      assert.deepEqual((await state()).pose, fixed)
      if (step < 13) await page.locator('#next').click()
    }
    assert.match(await page.locator('#guide-content').innerText(), /06:00/)
    console.log('Completed 14 manual stops with a frozen camera')
    await page.locator('[data-step="7"]').click()
    await page
      .locator('#guide-content .guide-device[data-inspect="R2"]')
      .click()
    assert.match(await page.locator('#drawer').innerText(), /10\.0\.0\.6/)
    assert.match(
      await page.locator('#drawer').innerText(),
      /203\.0\.113\.0\/24/,
    )
    await page.screenshot({ path: 'evidence/r2-decision.png' })
    await page.locator('#focus-device').click()
    await page.waitForFunction(
      () => {
        const p = window.signalLab.state.pose
        return Math.abs(p[0] + 28.8) < 0.04 && Math.abs(p[2] + 0.85) < 0.04
      },
      null,
      { timeout: 30000 },
    )
    await page.screenshot({ path: 'evidence/r2-device.png' })
    await page.locator('#replay').click()
    await page.waitForFunction(() => window.signalLab.state.settled)
    assert.equal((await state()).step, 7)
    await page.locator('#experiment').click()
    await page.locator('#scenario').selectOption('warm')
    await page.locator('#apply').click()
    await page.locator('#follow').click()
    await page.locator('#watch-mode').click()
    await page.waitForFunction(
      () =>
        window.signalLab.state.step === 13 && window.signalLab.state.settled,
      null,
      { timeout: 90000 },
    )
    assert.match(
      await page.locator('#guide-content').innerText(),
      /River Park walking trail/,
    )
    console.log('Completed 14 Watch stops with warm DNS')
    await page.locator('#experiment').click()
    await page.locator('#scenario').selectOption('failure')
    await page.locator('#apply').click()
    await page.locator('#play').click()
    await page.waitForFunction(
      () => window.signalLab.state.step === 5 && window.signalLab.state.settled,
      null,
      { timeout: 30000 },
    )
    assert.match(await page.locator('#guide-content').innerText(), /timed out/)
    await page.locator('#guide-main').click()
    assert.equal((await state()).scenario, 'cold')
    await page.locator('#speed').selectOption('1')
    await page.evaluate(() => {
      window.frameSample = new Promise((resolve) => {
        const samples = []
        const start = performance.now()
        let prev = start
        function frame(now) {
          if (now > prev) samples.push(now - prev)
          prev = now
          if (now - start < 60000) requestAnimationFrame(frame)
          else {
            samples.sort((a, b) => a - b)
            resolve({
              seconds: (now - start) / 1000,
              frames: samples.length,
              meanMs: (now - start) / samples.length,
              p50Ms: samples[Math.floor(samples.length * 0.5)],
              p95Ms: samples[Math.floor(samples.length * 0.95)],
            })
          }
        }
        requestAnimationFrame(frame)
      })
    })
    await page.locator('#play').click()
    const frames = await page.evaluate(() => window.frameSample)
    console.log('60-second software renderer profile', frames)
    await writeFile(
      'evidence/performance.json',
      JSON.stringify(
        {
          browser: browser.version(),
          renderer: 'Headless Chromium / SwiftShader software WebGL',
          viewport: '1366 × 768, DPR 1',
          mode: 'Watch, cold DNS, camera follow, 1×',
          ...frames,
        },
        null,
        2,
      ),
    )
    await page.waitForFunction(
      () =>
        window.signalLab.state.step === 13 && window.signalLab.state.settled,
      null,
      { timeout: 60000 },
    )
    console.log('Completed cold Watch with follow camera')
    await page.locator('#experiment').click()
    await page.locator('#apply').click()
    await page.locator('[data-view="topology"]').click()
    await page.locator('#diagram [data-inspect="GW"]').click()
    assert.match(await page.locator('#drawer').innerText(), /Translation table/)
    await page.keyboard.press('Escape')
    await page.locator('[data-view="city"]').click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: 'evidence/mobile.png', fullPage: true })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    assert.deepEqual(errors, [])
    console.log(
      'Passed failure and repair, topology inspection, narrow layout and runtime error checks',
    )
  }
} finally {
  await browser.close()
}
