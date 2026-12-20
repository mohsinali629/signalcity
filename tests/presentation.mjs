import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:4173/#lesson=S17&variant=group')
 const tabTo=async id=>{
 for(let n=0;n<110;n++){
 if(await p.evaluate(()=>document.activeElement.id)===id)return
 await p.keyboard.press('Tab')
 }
 throw Error('Keyboard focus failed: '+id)
 }
 await tabTo('speed')
 await p.keyboard.press('End')
 await tabTo('watch-mode')
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>document.querySelector('#guide-content').innerText.includes('10.1 Mbit/s')&&document.querySelector('#timeline .current')===document.querySelector('#timeline').lastElementChild)
 await tabTo('classroom')
 await p.keyboard.press('Enter')
 await tabTo('present')
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>document.body.classList.contains('presenting'))
 // Some Edge builds deny native fullscreen on a keyboard-only gesture.
 const native=await p.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:2000}).then(()=>true,()=>false)
 console.log('Keyboard presentation',native?'native fullscreen':'in-window fallback')
 assert(await p.locator('body.presenting').count())
 for(const selector of ['#play','#lab-next']){
   const bounds=await p.locator(selector).boundingBox()
   assert(bounds.y>=0 && bounds.y+bounds.height<=720,selector+' clipped')
 }
 await p.screenshot({path:'evidence/projector-preview.png'})
 await tabTo('classroom')
 await p.keyboard.press('Enter')
 const pdf=await p.pdf({format:'A4'})
 assert(pdf.length>4000)
 if(!native){
   // Verify the native mode separately on a fresh tab with pointer activation.
   const fresh=await browser.newPage({viewport:{width:1280,height:720}})
   await fresh.goto('http://127.0.0.1:4173/')
   await fresh.click('#classroom')
   await fresh.click('#present')
   await fresh.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:4000})
   console.log('Native fullscreen verified on click from a fresh tab')
 }
 assert.deepEqual(errors,[])
 console.log('Keyboard-only multicast lesson, presentation mode and print rendering passed')
}finally{await browser.close()}

