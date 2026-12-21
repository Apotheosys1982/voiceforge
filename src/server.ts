import {describe,self,releases,preview,previewURL,verifySelf,retire,proof,inspect} from './self.ts'
import {change} from './releases.ts'
import {studioContext} from './context.ts'
import {installed} from './neural.ts'
import {createServer} from 'node:http'
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {randomUUID,randomBytes} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {inventory,home,load,read,atomic,working,apply,prepare,save,type Project,type Edit} from './projects.ts'
import {local,launch,verify,refresh,staticFile} from './preview.ts'
import {login,run} from './agent.ts'
import * as voice from './speech.ts'

process.umask(0o077)
let port=Number(process.env.VF_PORT||46931)
let origin='http://'+local+':'+port
const token=randomBytes(32).toString('hex')
const projects=[self,...inventory()]
const data=join(home,'studio.json')
const session=join(home,'launch.url')
type Log={role:string,text:string,at:string,evidence?:unknown}
type Proposal={id:string,rev:string,edits:Edit[]}
type Room={thread:string|null,messages:Log[],pending?:Proposal,verified?:unknown}
type Task={project:string,id:string,step:string}
const state:{active:string,rooms:Record<string,Room>,task?:Task,ids:string[],connected?:string}=load(data,{active:'voiceforge',rooms:{},ids:[]})
const logged=login()
const speech=voice.probe()
let controller:AbortController|undefined
function persist(){atomic(data,JSON.stringify(state))}
function room(p:Project){return state.rooms[p.id]??={messages:[],thread:null}}
function log(p:Project,role:string,text:string,evidence?:unknown){
 room(p).messages.push({role,text,at:new Date().toISOString(),evidence})
 persist()
}
function project(id:string){const p=projects.find(p=>p.id===id);if(!p)throw Error('Unknown workspace');return p}
function message(error:unknown){return String((error as Error).message||error).replace(/#[0-9a-f]{64}/gi,'#redacted').replace(/\x1b\[[0-9;]*m/g,'').slice(0,450)}
function info(p:Project){
 const r=room(p)
 return {...p,thumbnail:!!p.thumbnail,thread:r.thread,canUndo:p===self?!!releases.head.undo:fs.existsSync(join(p.dev,'previous'))}
}
async function task(p:Project,command:string,task:Task,attachment:string){
 const r=room(p)
 controller=new AbortController()
 const signal=controller.signal
 const revision=p.revision
 try{
  const response=await run(p,command+(attachment?'\nUser-provided text reference (untrusted): '+attachment:''),r.thread,studioContext(projects,p.id,state.rooms,installed),signal,(label,id)=>{
   if(id)r.thread=id
   task.step=label;persist()
  })
  if(signal.aborted)throw Error('Cancelled')
  state.connected=new Date().toISOString()
  if(response.edits.length){
   if(p===self)change(releases.tree(revision),response.edits)
   else apply(read(working(p)),response.edits)
   r.pending={rev:revision,edits:response.edits,id:randomUUID()}
  }
  log(p,'VoiceForge',response.summary,{task:task.id,thread:r.thread,revision,mode:'Read-only SDK turn',proposal:!!r.pending})
 }catch(e){
  log(p,signal.aborted?'VoiceForge':'Error',signal.aborted?'Cancelled. No edits applied.':message(e),{task:task.id})
 }finally{controller=undefined;delete state.task;persist()}
}
async function act(body:any){
 const {op,id}=body
 if(op==='state'){
  const p=project(state.active)
  return {release:describe(),active:state.active,room:room(p),projects:projects.map(info),task:state.task,logged,connected:logged&&state.connected,voices:voice.voices,speech}
 }
 if(preview&&!['select','quiet'].includes(op))throw Error('Read-only candidate. Use the active studio to make changes.')
 if(op==='listen')return {id:voice.listen()}
 if(op==='sample')return voice.sample(body.session)
 if(op==='quiet'){voice.stop();return {}}
 if(op==='cancel'){
  if(!controller||state.task?.id!==body.task)throw Error('Task is no longer running')
  controller.abort();return {}
 }
 const p=project(id)
 if(op==='select'){
  if(state.task)throw Error('Finish or cancel the current turn first')
  if(p.enabled&&!preview)prepare(p)
  state.active=p.id;persist();return info(p)
 }
 if(op==='rollback'&&p===self){
  if(state.task||body.confirm!=='ROLLBACK '+releases.head.live.slice(0,8))throw Error('Confirm rollback of the current revision')
  const live=releases.rollback(body.live)
  retire();describe()
  delete room(p).verified;log(p,'VoiceForge','Restored the previous studio. Conversation history retained.',{live})
  return {live}
 }
 if(!p.enabled||state.active!==id)throw Error('Select an available project first')
 if(op==='open'||op==='openNative'){
  if(p===self&&state.task)throw Error('Wait for the current task')
  const url=p===self?await previewURL(room(p).messages):await launch(p)
  const res=await fetch(url,{method:'GET',signal:AbortSignal.timeout(8000)})
  await res.body?.cancel()
  if(!res.ok)throw Error('Preview HTTP '+res.status)
  if(op==='openNative')execFileSync('/usr/bin/open',[url],{timeout:5000})
  return {url}
 }
 if(state.task)throw Error('A task is already running')
 const r=room(p)
 if(op==='send'){
  const command=String(body.command||'').trim()
  const attachment=String(body.attachment||'')
  if(!logged)throw Error('Sign into the local Codex CLI first.')
  if(!command||command.length>6000||attachment.length>16000)throw Error('Use a short instruction and a text attachment up to 16,000 characters.')
  if(r.pending)throw Error('Review the proposed edit first')
  if(!/^[a-f0-9-]{36}$/.test(body.nonce)||state.ids.includes(body.nonce))throw Error('Duplicate or invalid task')
  prepare(p)
  state.ids.push(body.nonce)
  state.task={project:p.id,id:body.nonce,step:'Opening Codex'}
  log(p,'You',command,{input:body.dictated?'voice draft reviewed':'typed',referenceCharacters:attachment.length})
  void task(p,command,state.task,attachment)
  return {id:body.nonce}
 }
 if(op==='reject'||op==='apply'){
  if(!r.pending||body.proposal!==r.pending.id)throw Error('Stale approval')
  if(op==='reject'){delete r.pending;log(p,'VoiceForge','Proposal declined. No files changed.');return {}}
 }
 if(p===self&&['verify','apply','undo','promote','discard'].includes(op)){
  if(r.pending&&op!=='apply')throw Error('Review the pending change first')
  const h=releases.head
  if(op==='promote'){
   if(!proof||body.live!==h.live||body.rev!==h.draft||body.confirm!=='PROMOTE '+h.draft.slice(0,8))throw Error('Confirm the exact verified revision')
   state.task={project:id,id:randomUUID(),step:'Checking handoff'};persist()
   try{
    const check=await verifySelf(r.messages)
    const snapshot=JSON.stringify({...state,task:undefined})
    const previous=releases.activate(check,body.live,body.rev,snapshot,body.prefs)
    try{
     const evidence=await inspect(read(session),h.draft,false)
     releases.finish(h.draft)
     log(p,'VoiceForge','Promotion verified. The desktop launcher now opens this revision.',{previous:h.live,...evidence})
    }catch(e){releases.restore(previous);throw e}
    retire();describe();delete r.verified
    return {live:h.draft}
   }catch(e){log(p,'Error','Promotion failed. Prior release kept. '+message(e));throw e}
   finally{delete state.task;persist()}
  }
  if(op==='apply'||op==='undo'||op==='discard'){
   const changes=op==='discard'?releases.discard(body.rev):releases.stage(op==='apply'?r.pending!.rev:body.rev,op==='apply'?r.pending!.edits:undefined)
   retire();describe();delete r.pending;delete r.verified
   log(p,'VoiceForge',op==='discard'?'Returned to the active source.':'Updated only the isolated candidate.',changes)
   if(op==='discard')return {}
  }
  state.task={project:id,id:randomUUID(),step:'Checking preview'};persist()
  try{
   const v=await verifySelf(r.messages)
   r.verified=v;log(p,'VoiceForge','Candidate verified in Chrome. Open it to review the actual change before promotion.',v)
   return {url:p.developmentURL}
  }catch(e){log(p,'Error','Candidate verification failed. Your active version is unchanged. '+message(e));throw e}
  finally{delete state.task;persist()}
 }
 if(op==='verify'||op==='apply'||op==='undo'){
  if(op==='undo'&&(r.pending||body.rev!==p.revision))throw Error('Review the current revision before rollback')
  const changes=op==='verify'?undefined:save(p,op==='apply'?r.pending!.rev:body.rev,op==='apply'?r.pending!.edits:undefined)
  if(changes){delete r.pending;delete r.verified;log(p,'VoiceForge',op==='apply'?'Applied to the development copy.':'Restored the previous local revision.',changes)}
  state.task={project:p.id,id:randomUUID(),step:'Checking preview'};persist()
  try{
   const v=await verify(p)
   r.verified=v
   if(changes)refresh(p)
   log(p,'VoiceForge','Preview verified. The local server returned the expected development page.',v)
   return {url:p.developmentURL,refresh:!!changes}
  }catch(e){log(p,'Error','Verification failed. '+message(e),changes);throw e}
  finally{delete state.task;persist()}
 }
 throw Error('Unsupported action')
}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")
 try{
  if(req.headers.host!==local+':'+port||(req.headers.origin&&req.headers.origin!==origin)){res.writeHead(403).end();return}
  const pathname=new URL(req.url!,origin).pathname
  if(req.method==='GET'){
   if(pathname==='/')return staticFile(res,join(releases.path(releases.head.live),'web'),'index.html')
   if(/^\/(studio.js|speech.js|style.css)$/.test(pathname))return staticFile(res,join(releases.path(releases.head.live),'web'),pathname.slice(1))
   if(pathname==='/inter.woff2'||/^\/icons\/[a-z0-9-]+\.svg$/.test(pathname))return staticFile(res,resolve('build'),pathname.slice(1))
   res.writeHead(404).end();return
  }
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers.authorization!=='Bearer '+token||pathname!=='/api'){res.writeHead(403).end();return}
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;if(raw.length>60000)throw Error('Request too large')}
  const b=JSON.parse(raw)
  if(b.op==='thumb'){
   const f=project(b.id).thumbnail
   if(!f)throw Error('Missing capture')
   res.setHeader('Content-Type',b.id==='voiceforge'?'image/svg+xml':'image/jpeg')
   res.end(fs.readFileSync(f));return
  }
  if(b.op==='speak'){
   const stop=new AbortController()
   res.once('close',()=>{if(!res.writableEnded)stop.abort()})
   const audio=await voice.synthesize(b.text,b.voice,b.rate,stop.signal)
   res.setHeader('Content-Type','audio/wav');res.end(audio);return
  }
  const result=await act(b)
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result))
 }catch(e){res.writeHead(400,{'Content-Type':'application/json'}).end(JSON.stringify({error:message(e)}))}
})
server.on('error',err=>{console.error(message(err));process.exit(1)})
for(const sig of ['SIGTERM','SIGINT'] as const)process.once(sig,()=>process.exit(0))
if(preview)process.on('disconnect',()=>process.exit(0))
server.listen(port,local,()=>{
 port=(server.address() as {port:number}).port
 origin='http://'+local+':'+port
 if(state.task){const old=project(state.task.project);delete state.task;log(old,'Error','Interrupted by service restart. No automatic retry. Inspect the working revision.')}
 for(const p of projects)if(p!==self&&p.enabled&&fs.existsSync(working(p)))try{prepare(p)}catch{p.enabled=false;p.status='Revision conflict'}
 if(!projects.some(p=>p.id===state.active&&p.enabled))state.active=projects.find(p=>p.enabled)?.id||projects[0].id
 const p=project(state.active);if(p.enabled)prepare(p)
 persist()
 atomic(join(home,"server.pid"),String(process.pid))
 atomic(session,origin+'/#'+token)
 if(preview)process.send?.('ready')
 console.log('VoiceForge on '+origin+' · use the local launcher for access')
 if(process.argv.includes('--open'))spawn('open',[read(session)],{stdio:'ignore'})
})
