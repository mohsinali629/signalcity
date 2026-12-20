import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const list = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((d) => d.isFile())
  .map((d) =>
    (d.parentPath + '/' + d.name).replaceAll('\\', '/').replace(/^dist\//, ''),
  )
  .sort()
const hash = createHash('sha256')
for (const file of list) hash.update(await readFile('dist/' + file))
const version = hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const name='signal-city-${version}'
const assets=${JSON.stringify(list)}
self.addEventListener('install',ev=>ev.waitUntil(caches.open(name).then(c=>c.addAll(assets))))
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('signal-city-')&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url)
 if(url.origin!==location.origin||ev.request.method!=='GET')return
 ev.respondWith((async()=>{
 const cache=await caches.open(name)
 const cached=await cache.match(ev.request.mode==='navigate'?'index.html':ev.request,{ignoreSearch:true})
 return cached||fetch(ev.request)
 })())
})
`,
)
