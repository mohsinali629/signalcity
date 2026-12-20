import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const results=[]
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  })
  const p = await context.newPage(),
    errors = [],
    external = []
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.log(err.message)
  })
  p.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('blob:'))
      external.push(r.url())
  })
  await p.goto('http://127.0.0.1:4173/')
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  for (let i = 1; i <= 17; i++) {
    const lesson = 'S' + String(i).padStart(2, '0')
    await p.reload()
    console.log('Starting', lesson)
    await p.locator('#lesson').selectOption(lesson)
    if (i === 11) {
      await p.locator('#listen').click()
      await p.waitForFunction(() =>
        document
          .querySelector('#scope')
          .getContext('2d')
          .getImageData(0, 0, 820, 370)
          .data.some((x) => x),
      )
      await p.locator('#retune').click()
    } else if (i === 12) {
      await p.locator('#band').selectOption('ir')
      await p.locator('#wall').selectOption('solid')
      assert.match(await p.locator('#budget').innerText(), /Disconnected/)
      await p.locator('#repair').click()
    } else {
      await p.click('#classroom')
      await p.click('#quality')
      await p.locator('#speed').selectOption('4')
      const n = await p.locator('#timeline button').count()
      await p.evaluate(()=>{
        const times=window.samples=[]
        document.querySelector('#watch-mode').addEventListener('click',()=>{
          let prev=performance.now()
          function measure(t){
            if(t>prev)times.push(t-prev)
            prev=t
            if(document.querySelector('#play').ariaLabel!=='Play lesson')requestAnimationFrame(measure)
          }
          requestAnimationFrame(measure)
        },{once:true})
      })
      if (i === 1) await p.locator('#watch-mode').press('Enter')
      else await p.locator('#watch-mode').click()
      await p.waitForFunction(
        (n) =>
          document.querySelector('#timeline .current') ===
            document.querySelector('#timeline').lastElementChild &&
          document.querySelector('#play').ariaLabel === 'Play lesson',
        n,
        { timeout: 45000 },
      )
      if (i === 1)
        assert.match(
          await p.locator('#guide-content').innerText(),
          /River Park walking trail/,
        )
      const timing=await p.evaluate(()=>{
        const times=window.samples.sort((a,b)=>a-b)
        const ms=times.reduce((a,b)=>a+b,0)
        return {seconds:ms/1000,frames:times.length,fps:1000*times.length/ms,p95:times[Math.floor(times.length*.95)]}
      })
      results.push({lesson,...timing})
      console.log(lesson, timing.fps.toFixed(1),timing.p95?.toFixed(1))
      if (i === 17) {
        await p.locator('#investigation').scrollIntoViewIfNeeded()
        await p.screenshot({ path: 'evidence/match-day.png', fullPage: true })
        await p.locator('#classroom').press('Enter')
        for (const selector of ['#snapshot', '#csv']) {
          const wait = p.waitForEvent('download')
          await p.locator(selector).press('Enter')
          const file = await wait
          assert.equal(await file.failure(), null)
        }
        await p.locator('#present').click()
        assert(await p.locator('body.presenting').count())
      }
    }
    console.log('Offline complete', lesson)
  }
  await writeFile('evidence/offline-timings.json',JSON.stringify({browser:browser.version(),viewport:'1366x768',speed:4,quality:'low',results},null,2))
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
} finally {
  await browser.close()
}
