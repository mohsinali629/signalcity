// Run the bundled production files on loopback without npm or internet access.
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'

const types={
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.wav':'audio/wav',
  '.svg':'image/svg+xml',
  '.txt':'text/plain; charset=utf-8'
}
const root=new URL('./dist/',import.meta.url)
const files=new Map()
for(const name of readdirSync(root,{recursive:true}).map(n=>n.replaceAll('\\','/'))){
  const type=types[extname(name)]
  if(type)files.set('/'+name,{type,data:readFileSync(new URL(name,root))})
}
if(!files.has('/index.html')||!files.has('/sw.js'))throw Error('Missing production files in dist')
const port=Number(process.argv[2]||4173)
createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const entry=files.get(path==='/'?'/index.html':path)
  if(!entry||!['GET','HEAD'].includes(req.method)||req.headers.host!=='127.0.0.1:'+port){
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':entry.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Length':entry.data.length})
  res.end(req.method==='GET'?entry.data:undefined)
}).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port+'/  ·  Ctrl+C to stop'))
