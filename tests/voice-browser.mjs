import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { voiceLabs } from '../src/voice.js'
const b = await chromium.launch({ channel: 'msedge' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5180/')
  await p.waitForFunction(() => window.signalLab?.state.pose)
  for (const [id, lab] of Object.entries(voiceLabs)) {
    await p.locator('#lesson').selectOption(id)
    for (const scenario of Object.keys(lab.variants)) {
      await p.locator('#call-settings').click()
      await p.locator('#scenario').selectOption(scenario)
      await p.locator('#apply').click()
      const next = p.locator('#voice-action')
      await next.click()
      if (id === 'S05' && scenario === 'normal') {
        await p.waitForFunction(
          () => Math.abs(window.signalLab.state.pose[2] - 13.1) < 0.04,
        )
        await p.screenshot({ path: 'evidence/telephone-booth.png' })
        await p.locator('#call-sound').click()
      }
      await p.locator('[data-digit="2"]').click()
      await p.keyboard.press('0')
      await p.keyboard.press('4')
      assert.equal(await p.locator('.phone-display strong').innerText(), '204')
      const observed = []
      for (
        let i = 0;
        i < 8 && !(await next.innerText()).includes('another');
        i++
      ) {
        await next.click()
        observed.push(await p.locator('#guide-content').innerText())
      }
      assert.match(observed.at(-1), /Idle/)
      assert.match(observed.at(-1), /Free/)
      if (scenario === 'busy')
        assert(observed.some((s) => s.includes('Subscriber busy')))
      if (scenario === 'missing')
        assert(observed.some((s) => s.includes('Silent · no media received')))
      if (scenario === 'normal')
        assert(observed.some((s) => s.includes('Two-way speech')))
      console.log(id, scenario, 'dialled 204 and cleared')
    }
  }
  await p.locator('#lesson').selectOption('S05')
  await p.locator('#voice-action').click()
  for (const d of '204') await p.keyboard.press(d)
  await p.locator('#voice-action').click()
  await p.locator('#end-call').click()
  assert.match(await p.locator('#guide-content').innerText(), /Idle/)
  assert.match(await p.locator('#guide-content').innerText(), /Free/)
  for (const name of ['caller', 'reply', 'caller-gap']) {
    assert(
      await p.evaluate(async (n) => {
        const ctx = new AudioContext()
        try {
          return (
            (
              await ctx.decodeAudioData(
                await (await fetch('/' + n + '.wav')).arrayBuffer(),
              )
            ).duration > 0.5
          )
        } finally {
          await ctx.close()
        }
      }, name),
    )
  }
  console.log('Verified early release and all three packaged audio clips')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
