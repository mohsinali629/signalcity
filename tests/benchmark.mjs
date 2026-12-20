import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const software = process.argv.includes('--software')
const browser = await chromium.launch({
  channel: 'msedge',
  args: software
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
  })
  await page.routeWebSocket('**/*', () => {})
  await page.goto(process.env.LAB_URL || 'http://127.0.0.1:5180/')
  await page.waitForFunction(() => window.signalLab?.state.pose?.length === 6)
  const gpu = await page.evaluate(() => {
    const gl = document.querySelector('#scene canvas').getContext('webgl2')
    return gl.getParameter(
      gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
    )
  })
  for (const lesson of process.argv.includes('--release-d')
    ? ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07']
    : process.argv.includes('--release-c')
      ? ['S01', 'S02', 'S03', 'S04']
      : ['S01']) {
    await page.locator('#lesson').selectOption(lesson)
    if(process.argv.includes('--low')){
      await page.locator('#classroom').click()
      await page.locator('#quality').click()
    }
    const count = await page.locator('#timeline button').count()
    console.log('Starting', lesson)
    console.log('Starting cold Watch route on', gpu)
    const metrics = await page.evaluate(
      (count) =>
        new Promise((resolve) => {
          const samples = [],
            seen = new Set()
          document.querySelector('#watch-mode').click()
          let previous = performance.now()
          function frame(now) {
            if (now > previous) samples.push(now - previous)
            previous = now
            const state = window.signalLab.state
            seen.add(state.step)
            if (state.step !== count - 1 || !state.settled)
              return requestAnimationFrame(frame)
            const total = samples.reduce((a, b) => a + b, 0)
            samples.sort((a, b) => a - b)
            resolve({
              frames: samples.length,
              seconds: total / 1000,
              fps: (samples.length * 1000) / total,
              medianMs: samples[Math.floor(samples.length * 0.5)],
              p95Ms: samples[Math.floor(samples.length * 0.95)],
              stops: seen.size,
              following: state.following,
            })
          }
          requestAnimationFrame(frame)
        }),
      count,
    )
    assert.equal(metrics.stops, count)
    assert.equal(metrics.following, true)
    assert.match(
      await page.locator('#guide-content').innerText(),
      lesson === 'S01' || lesson === 'S04'
        ? /River Park walking trail/
        : lesson >= 'S05'
          ? /Idle/
          : /Delivered/,
    )
    const report = {
      gpu,
      browser: browser.version(),
      viewport: '1366 × 768, DPR 1',
      quality:process.argv.includes('--low')?'low':'adaptive', ...metrics,
    }
    console.log(report)
    await writeFile(
      'evidence/' +
        (software ? 'software' : 'gpu') +
        '-' +
        (process.argv.includes('--final') ? (process.argv.includes('--low')?'final-low':'final') : process.argv.includes('--release-d')
          ? 'release-d-' + lesson
          : process.argv.includes('--release-c')
            ? 'release-c-' + lesson
            : process.argv.includes('--release-b')
              ? 'release-b'
              : process.argv.includes('--before')
                ? 'before'
                : 'after') +
        '.json',
      JSON.stringify(report, null, 2),
    )
  }
} finally {
  await browser.close()
}
