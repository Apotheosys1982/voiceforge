import http from 'node:http'
import {randomBytes} from 'node:crypto'
import {resolve,extname,sep} from 'node:path'
import fs from 'node:fs'
import {type Project,prepare,page,hash} from './projects.ts'
export const local='127.0.0.1'
const types:Record<string,string>={'.woff2':'font/woff2','.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.json':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav','.glb':'model/gltf-binary','.ico':'image/x-icon','.mjs':'application/javascript','.avif':'image/avif'}
export function staticFile(res:http.ServerResponse,root:string,name:string){
 const path=resolve(root,name),type=types[extname(path)]
 if(!type||!path.startsWith(resolve(root)+sep)||!fs.existsSync(path)||fs.realpathSync(path)!==path||!fs.statSync(path).isFile())throw Error('File unavailable')
 res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(path).size})
 fs.createReadStream(path).on('error',()=>res.destroy()).pipe(res)
}
const refreshers=new Map<string, Set<http.ServerResponse>>()
const refreshScript='<script>(()=>{const feed=new EventSource("./_voiceforge");feed.onmessage=e=>{if(e.data==="refresh"){feed.close();location.reload()}};window.addEventListener("pagehide",()=>feed.close())})()</script>'
function served(html:string){return html+refreshScript}
export function refresh(p:Project){
 for(const r of refreshers.get(p.id)||[])r.write("data: refresh\n\n")
}
const servers=new Map<string,Promise<string>>()
export async function launch(p:Project){
 prepare(p)
 if(!servers.has(p.id))servers.set(p.id,start(p).catch(e=>{servers.delete(p.id);throw e}))
 p.developmentURL=await servers.get(p.id)!
 return p.developmentURL
}
async function start(p:Project):Promise<string>{
 const key='/'+randomBytes(18).toString('hex')+'/'
 return new Promise((ok,fail)=>{
  const s=http.createServer((req,res)=>{
   res.setHeader('Cache-Control','no-store')
   res.setHeader('Content-Security-Policy',"default-src 'self' data: blob: 'unsafe-inline' ; object-src 'none'; frame-src 'none'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
   res.setHeader('Referrer-Policy','no-referrer')
   try{
    if(req.headers.host!==local+':'+req.socket.localPort||!['GET','HEAD'].includes(req.method||''))throw Error()
    const url=decodeURIComponent(new URL(req.url!,'http://localhost').pathname)
    if(!url.startsWith(key))throw Error()
    const name=url.slice(key.length)
    if(name==='_voiceforge'){
     res.writeHead(200,{'Content-Type':'text/event-stream'})
     res.write(': connected\n\n')
     if(!refreshers.has(p.id))refreshers.set(p.id,new Set())
     refreshers.get(p.id)!.add(res)
     res.on('close',()=>refreshers.get(p.id)?.delete(res))
     return
    }
    if(!name||name==='index.html'){
     const html=page(p)
     res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-VoiceForge-Revision':p.revision})
     res.end(served(html))
    }else throw Error()
   }catch{res.writeHead(404).end()}
  })
  s.once('error',fail)
  s.listen(0,local,()=>{const addr=s.address() as {port:number};ok('http://'+local+':'+addr.port+key)})
 })
}
export async function verify(p:Project){
 const url=await launch(p)
 const response=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:'error'})
 const text=await response.text()
 if(!response.ok||!/<(?:html|title|!doctype)\b/i.test(text)||hash(text)!==hash(served(page(p))))throw Error('Preview integrity check failed')
 return {status:response.status,bytes:Buffer.byteLength(text),sha256:hash(text),revision:p.revision,at:new Date().toISOString()}
}
