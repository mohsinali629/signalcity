import {test} from 'node:test'
import assert from 'node:assert/strict'
import {describePath} from '../src/paths.js'
import {networkTrace} from '../src/network-labs.js'
import {serviceTrace,trunk} from '../src/services.js'
import {anchors} from '../src/city.js'
import {simulate,boundary} from '../src/engine.js'
import {scenarios} from '../src/content.js'
import {labs} from '../src/network-labs.js'
import {serviceLabs} from '../src/services.js'
import {voiceLabs,callTrace} from '../src/voice.js'
import {mobileLabs,mobileTrace} from '../src/mobile.js'

for(const [catalogue,build] of [
  [{S01:{variants:scenarios}},(_,v)=>simulate('River Park opening hours',v)],
  [labs,networkTrace],[voiceLabs,callTrace],[mobileLabs,mobileTrace],[serviceLabs,serviceTrace],
]){
  for(const [lesson,lab] of Object.entries(catalogue)){
    test(lesson+' has valid city endpoints and reachable boundaries for every profile',()=>{
      for(const key of Object.keys(lab.variants)){
        const events=build(lesson,key)
        assert.equal(events.length,new Set(events.map(e=>e.id)).size)
        for(let i=0;i<events.length;i++){
          const e=events[i]
          assert(anchors[e.at] && anchors[e.to],key+' '+e.at+' → '+e.to)
          assert(e.timeMs >= (events[i-1]?.timeMs??0),key+' '+e.id)
          const r=describePath(lesson,key,e)
          assert(!(r.blocked && r.backup))
          assert(r.name && r.color)
        }
        for(let step=events.at(-1).step;step>=0;step--){
          assert.equal(events[boundary(events,step)]?.step,step,key)
        }
      }
    })
  }
}

test('editable addresses, masks and gateway stay in the synthetic LAN',()=>{
  const t=networkTrace('S02','home','',{mask:27,wrong:29,host:22})
  const lease=t.find(e=>e.action==='Offer').fields
  assert.equal(lease.Address,'192.168.10.22')
  assert.equal(lease.Mask,'255.255.255.224')
  assert.equal(t.find(e=>e.action.includes('times out')).fields.Target,'192.168.10.29')
  for(const config of [{mask:27},{wrong:30},{host:1},{host:5.5},{host:255},{mask:23}])
    assert.throws(()=>networkTrace('S02','home','',config))
})
test('alternate cost can move the primary route without marking the bridge down',()=>{
  const t=networkTrace('S03','both','',{main:35})
  const r=describePath('S03','both',t[0])
  assert(r.backup && !r.down)
  assert.equal(t.find(e=>e.step===1).to,'R4')
  assert.equal(t.find(e=>e.step===2).fields.Outcome,'Traffic remains on R4')
  assert(t.filter(e=>e.step===4).every(e=>describePath('S03','both',e).blocked))
  assert.throws(()=>networkTrace('S03','both','',{north:-1}))
})
test('queue settings affect overflow and preserve accounting',()=>{
  const a=trunk('fifo',false,32), b=trunk('fifo',false,320)
  const drops=r=>Object.values(r.stats).reduce((n,c)=>n+c.dropped,0)
  assert(drops(a)>drops(b))
  assert.equal(serviceTrace('S15','fifo',32).at(-1).fields.dropped,drops(a)+' kbit')
  assert.throws(()=>trunk('fifo',false,0))
})
test('match day distinguishes speech, route interruption, backup and restoration',()=>{
  const t=serviceTrace('S17','restore').map(e=>describePath('S17','restore',e))
  assert(t.some(r=>r.type==='speech' && r.air))
  assert(t.some(r=>r.blocked && r.type==='failure'))
  assert(t.some(r=>r.backup && r.down))
  assert(!t.at(-1).down && !t.at(-1).backup)
})
