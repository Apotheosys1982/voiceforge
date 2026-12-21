import {passages,pronounce} from './speech.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const token=location.hash.slice(1)||sessionStorage.vf
if(token){sessionStorage.vf=token;history.replaceState(null,'','/')}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const button=(name,fn)=>{const b=el('button',name);b.type='button';b.onclick=()=>guard(fn);return b}
const icon=(node,id)=>node.style.setProperty('--icon','url(/icons/'+id+'.svg)')
all('i').forEach(n=>icon(n,n.dataset.icon))
const body=document.body, cmd=$('#command'), feedback=$('#feedback'),panel=$('#panel'),content=$('#content')
const narrow=matchMedia('(max-width:900px)')
body.classList.toggle('collapsed',narrow.matches)
narrow.onchange=()=>body.classList.toggle('collapsed',narrow.matches)
let state,active,attachment='',busy=false,tabs={},lastRender='',session='',listening=false,turn=0,playing=false,recorder,mix,context,output,source,queue=Promise.resolve()
const prefs={voice:'',rate:180,mute:false,resume:false,...JSON.parse(localStorage.vfPrefs||'{}')}
const persist=()=>localStorage.vfPrefs=JSON.stringify(prefs)
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
async function api(op,data={},blob=false,signal){
 const r=await fetch('/api',{signal,method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,id:active?.id,...data})})
 if(r.status===403)throw Error('Session expired. Reopen VoiceForge with the desktop launcher.')
 if(!r.ok)throw Error((await r.json()).error)
 return blob?r.blob():r.json()
}
function notice(text='',bad=false){feedback.textContent=text;feedback.classList.toggle('bad',bad)}
async function guard(fn){try{return await fn()}catch(e){notice(e.message,true)}}
function signature(level=0,phase=0){
 const c=$('#signature'),g=c.getContext('2d')
 g.clearRect(0,0,c.width,c.height)
 for(let i=0;i<11;i++){
  g.beginPath()
  for(let x=0;x<=1080;x+=2){
   const u=x/1080,t=i/10
   const env=Math.sin(u*Math.PI)**1.6
   const y=111+env*(81+level*38)*Math.sin(u*12.5+phase+t*3.7)+env*18*Math.sin(u*21+t*2.4)
   g.lineTo(x,y)
  }
  g.lineWidth=1.65;g.strokeStyle='rgba(172,243,207,'+(.46+.42*Math.cos(i*.31)**2)+')';g.stroke()
 }
}
signature()
const obs=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries)if(isIntersecting){
 obs.unobserve(target)
 api('thumb',{id:target.dataset.id},true).then(b=>target.src=URL.createObjectURL(b)).catch(()=>target.remove())
}})
function library(){
 const list=$('#projects')
 for(const p of state.projects){
  const b=button('',()=>choose(p.id));b.className='item';b.dataset.id=p.id;b.disabled=!p.enabled
  b.title=p.description
  if(p.thumbnail){const img=el('img');img.alt='';img.dataset.id=p.id;b.append(img);obs.observe(img)}
  const label=el('span',p.name)
  label.append(el('small',p.status));b.append(label);list.append(b)
 }
}
$('#search').oninput=e=>all('.item').forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
function collapse(on){body.classList.toggle('collapsed',on)}
$('#collapse').onclick=()=>collapse(true)
$('#expand').onclick=e=>{e.stopPropagation();collapse(false);$('#search').focus()}
$('main').addEventListener('click',()=>{if(narrow.matches)collapse(true)})
async function choose(id){
 if(state.task)throw Error('Finish the current task before switching projects.')
 if(id!==active.id&&cmd.value.trim()&&!confirm('Discard the unsent instruction and change projects?'))return
 lastNotice='';interrupt();await pause()
 await api('select',{id})
 cmd.value='';cmd.dataset.voice='';clearFile();notice()
 if(narrow.matches)collapse(true)
 await sync()
}
function log(){
 const {messages,pending}=state.room,area=$('#messages')
 const key=[active.id,messages.length,pending?.id,body.classList.contains('demo')].join('/')
 if(lastRender===key)return
 lastRender=key;area.replaceChildren()
 $('#empty').hidden=!!messages.length
 const visible=body.classList.contains('demo')?messages.slice(Math.max(0,messages.findLastIndex(m=>m.role==='You'))):messages
 for(const item of visible){
  const a=el('article',null,item.role==='You'?'user':item.role==='Error'?'error':'')
  const h=el('h3',item.role)
  h.append(el('time',new Date(item.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})))
  if(item.role!=='You'&&item.text){
   const replay=button('',()=>{
    const stop=activeReply===item.at
    unlock();interrupt()
    if(!stop)return speak(item.text,true,false,item.at)
   })
   replay.className='replay';replay.dataset.at=item.at
   const mark=el('i');icon(mark,'rotate-ccw')
   replay.append(mark,el('span','Replay'));h.append(replay)
  }
  a.append(h,el('p',item.text))
  if(item.evidence){const d=el('details');d.append(el('summary','Execution details'),el('pre',JSON.stringify(item.evidence,null,2)));a.append(d)}
  area.append(a)
 }
 if(pending){
  const a=el('article');a.append(el('h3',active.id==='voiceforge'?'Review candidate changes':'Review changes · '+active.file))
  for(const edit of pending.edits)a.append(el('pre',(edit.file?edit.file+'\n':'')+'− '+edit.before+'\n+ '+edit.after))
  const row=el('div',null,'row')
  row.append(button('Apply & verify',()=>action('apply',{proposal:pending.id})),button('Decline',()=>action('reject',{proposal:pending.id})))
  a.append(row);area.append(a)
 }
 $('#history').scrollTop=$('#history').scrollHeight
}
function drawStage(){
 const bar=$('#stage'),r=state.release
 const here=active.id==='voiceforge'
 body.classList.toggle('candidate',r.preview)
 bar.dataset.revision=r.live
 bar.hidden=!here&&!r.preview
 bar.replaceChildren()
 if(bar.hidden)return
 const short=x=>x.slice(0,8)
 const label=el('strong',r.preview?'Development candidate':'Active')
 const live=el('span','v'+r.version+' · '+short(r.live),'build-id')
 bar.append(label,live)
 if(r.preview){
  bar.append(el('span','Isolated preview · '+location.host,'where'))
  document.title='Candidate · VoiceForge'
  return
 }
 const changed=r.files.length>0
 const diff=el('span',changed?'Draft '+short(r.draft)+' · '+r.files.length+(r.files.length===1?' file':' files'):'No pending files')
 diff.title=r.files.join('\n')
 bar.append(diff)
 if(state.room.pending)bar.append(el('span','Review requested','amber'))
 const status=el('span',r.verified?'Verified':changed?'Needs verification':'','result')
 status.title=r.verified?.checks.join(' · ')||''
 if(status.textContent)bar.append(status)
 if(r.url)bar.append(el('span',r.url,'where'))
 if(changed)bar.append(button('Discard',async()=>{
  if(confirm('Reset the candidate to the active files? The draft remains recoverable.'))await action('discard',{rev:r.draft})
 }))
 if(r.previous)bar.append(button('Roll back',()=>confirmRelease(false)))
 if(changed){
  const promote=button('Promote',()=>confirmRelease(true))
  promote.id='promote';promote.disabled=!r.verified||!!state.room.pending
  bar.append(promote)
 }
}
function confirmRelease(promote){
 const r=state.release
 const code=(promote?'PROMOTE '+r.draft.slice(0,8):'ROLLBACK '+r.live.slice(0,8))
 modal(promote?'Promote this candidate?':'Restore the previous studio?')
 content.append(el('p',promote?'This changes the desktop default. Review the candidate and the changed files before continuing.':'Your conversations and settings will stay in place.'))
 if(promote)content.append(el('pre',r.files.join('\n')))
 const input=el('input');input.id='confirm-code';input.autocomplete='off';input.placeholder=code
 const submit=button(promote?'Promote and verify':'Restore previous studio',async()=>{
  if(input.value!==code)return
  panel.close()
  await action(promote?'promote':'rollback',{confirm:input.value,live:r.live,rev:r.draft,prefs})
 })
 submit.id='release-action';submit.disabled=true
 input.oninput=()=>{submit.disabled=input.value!==code}
 const label=el('label','Type '+code);label.append(input)
 content.append(label,submit);input.focus()
}
async function sync(){
 const s=await api('state')
 const first=!state
 state=s;active=s.projects.find(p=>p.id===s.active)
 drawStage()
 if(first){
  library()
  if(!s.voices.includes(prefs.voice)||(!prefs.voiceVersion&&prefs.voice==='Samantha'&&s.voices[0]?.includes('Kokoro')))prefs.voice=s.voices[0]
  prefs.voiceVersion=1;persist()
 }
 const link=$('#repository')
 link.hidden=!active.repository
 if(active.repository)link.href=active.repository
 else link.removeAttribute('href')
 $('#brief').textContent=active.id==='voiceforge'?'':active.description
 const conn=$('#connection')
 conn.textContent=s.connected?'Codex connected':s.logged?'Codex signed in':'Codex offline'
 conn.title=conn.textContent+(s.connected?' · last successful turn '+s.connected:'')
 conn.classList.toggle('ready',!!s.connected)
 all('.item').forEach(b=>b.setAttribute('aria-current',b.dataset.id===active.id))
 all('.project').forEach(b=>b.textContent=active.name)
 log();controls()
}
function controls(){
 if(!state)return
 const blocked=busy||!!state.task
 const candidate=state.release.preview
 $('#mic').disabled=candidate
 $('#launch').disabled=blocked||candidate||!active.enabled
 $('#verify').disabled=blocked||candidate||!active.enabled
 $('#stage').inert=blocked
 $('#cancel').hidden=!state.task||!['Opening Codex','Thread opened','Codex working'].includes(state.task.step)
 $('#launch').firstChild.textContent=active.id==='voiceforge'?'Open candidate':active.status==='Example brief'?'Open brief':'Open app'
 $('#command').placeholder=candidate?'Preview only · use the active studio to send':'Ask a question or give an instruction…'
 $('#send').disabled=blocked||candidate||!cmd.value.trim()||!active.enabled||!!state.room.pending

 $('#mic').classList.toggle('listening',listening)
 $('#mic').title=listening?'Pause listening':'Listen'
 $('#mic').setAttribute('aria-label',$('#mic').title)
 icon($('#mic i'),listening?'pause':'mic')
 icon($('#sound i'),prefs.mute?'volume-x':'volume-2')
 $('#sound').title=prefs.mute?'Enable speech':'Mute speech'
 $('#sound').setAttribute('aria-label',$('#sound').title)
 $('#speech span').textContent=listening?'Listening':playing?position:'Microphone off'
 icon($('#speech i'),listening?'mic':playing?'volume-2':'mic-off')
 all('.replay').forEach(b=>{
  const active=b.dataset.at===activeReply
  b.classList.toggle('playing',active)
  b.querySelector('span').textContent=active?'Stop':'Replay'
  icon(b.querySelector('i'),active?'square':'rotate-ccw')
 })
 $('#wave').hidden=!listening
 $('#interrupt').hidden=!playing
 $('#again').hidden=playing||listening||blocked||!lastNotice
}
function modal(title){
 content.replaceChildren(el('h2',title))
 if(!panel.open)panel.showModal()
}
$('.close').onclick=()=>panel.close()
function details(){
 modal(active.name)
 const dl=el('dl')
 for(const [label,value] of Object.entries({'Project':active.description,'Location':active.source,'Development copy':active.dev+(active.id==='voiceforge'?'':'/current/'+active.file),'Revision':active.revision,'Baseline':active.baseline,'Production revision':active.productionRevision,'Showcase':active.repository,'Production':active.production,'Preview':active.developmentURL||'Stopped','Launch':active.launch,'Checks':active.verification,'Instructions':active.note,'Codex thread':active.thread})){
  dl.append(el('dt',label),el('dd',value||'Not recorded'))
 }
 if(active.id==='voiceforge'){
  for(const [k,v] of Object.entries({'Candidate source':active.dev,'Active interface':active.entry,'Editable files':state.release.scope.join(', '),'Independent rollback':state.release.recovery,'Verification':state.release.verified?.checks.join(' · ')||'No current verification'}))dl.append(el('dt',k),el('dd',v))
 }
 content.append(dl)
 if(active.canUndo&&!state.release.preview)content.append(button('Restore previous local revision',async()=>{
  if(confirm('Restore the previous development copy? The current copy will remain recoverable.')){panel.close();await action('undo',{rev:active.revision})}
 }))
}
$('.identity').onclick=$('.context').onclick=details
function prefsPanel(){
 modal('Voice settings')
 const list=el('select')
 for(const voice of state.voices)list.add(new Option(voice,voice,false,voice===prefs.voice))
 list.onchange=()=>{interrupt();prefs.voice=list.value;persist()}
 const rate=el('input');Object.assign(rate,{type:'range',min:125,max:245,value:prefs.rate})
 const resume=el('input');resume.type='checkbox';resume.checked=prefs.resume
 resume.onchange=()=>{prefs.resume=resume.checked;persist()}
 for(const [title,node] of [['Local voice',list],['Speed · '+(prefs.rate/180).toFixed(2)+'×',rate],['Resume listening after spoken replies',resume]]){
  const label=el('label',title);label.append(node);content.append(label)
 }
 rate.oninput=()=>{prefs.rate=Number(rate.value);rate.parentNode.firstChild.textContent='Speed · '+(prefs.rate/180).toFixed(2)+'×';persist()}
 content.append(el('p',state.speech.onDevice?'English (US) · on-device recognition only. Click the microphone to grant access.':'Local English recognition unavailable. Text commands still work.'),
 el('p','Say “Open ALPINE” to launch a preview. Review dictated changes and press Send before sharing with Codex. Edits require a separate approval.'),
 button('Test voice',()=>{unlock();interrupt();return speak('Hello. How can I help you today?',true)}))
}
$('#settings').onclick=prefsPanel
cmd.oninput=()=>{if(!cmd.value)cmd.dataset.voice='';controls()}
$('#attach').onclick=()=>$('#attached').click()
function clearFile(){attachment='';$('#attached').value='';$('#file').hidden=true}
$('#attached').onchange=()=>guard(async()=>{
 const file=$('#attached').files[0];if(!file)return
 if(file.size>16000||!/\.(txt|md|css|js|json|ts|html)$/i.test(file.name))throw Error('Use a text file of 16 KB or less.')
 attachment=await file.text();$('#file').hidden=false;$('#file').replaceChildren(button(file.name+' · Remove',clearFile))
})
async function openApp(automatic=false){
 const id=active.id
 let tab=tabs[id]
 if(id!=='voiceforge'&&tab&&!tab.closed&&active.developmentURL){tab.focus();notice('Preview already open.');return}
 if(!tab||tab.closed){tab=window.open('about:blank','_blank');if(tab)tab.opener=null}
 if(!tab){
   // Voice recognition finishes after the browser's user-gesture window.
   if(automatic){await api('openNative',{id});await sync();notice('Preview sent to your default browser.');await speak(active.name+' preview is ready.',false,!cmd.value.trim());return}
   notice('Browser blocked this tab. Press Open app to continue.',true);return
  }
 tabs[id]=tab
 try{
  const {url}=await api('open',{id})
  if(tab.closed)throw Error('Preview tab closed.')
  tab.location.replace(url);tab.focus()
  notice('Preview server ready · '+active.name)
  await sync()
  if(automatic)await speak(active.name+' preview is ready.',false,!cmd.value.trim())
 }catch(e){if(!tab.closed)tab.close();delete tabs[id];throw e}
}
$('#launch').onclick=()=>guard(()=>openApp())
$('#verify').onclick=()=>guard(()=>action('verify'))
async function action(op,args={}){
 if(busy)return
 busy=true;controls();unlock();interrupt();notice(op==='reject'?'':op==='promote'?'Verifying handoff…':'Checking local preview…')
 try{
  const result=await api(op,args)
  if(result.live){location.reload();return}
  const tab=tabs[active.id]

  notice()
 }finally{busy=false;await sync()}
 const last=state.room.messages.at(-1)
 if(last)await speak(last.text,false,false,last.at)
}
async function monitor(voice=false){
 while(state.task){
  notice(state.task.step+'…');controls();await wait(550);await sync()
 }
 notice();const msg=state.room.messages.at(-1)
 if(msg&&msg.role!=='You')void speak(msg.text,false,voice,msg.at)
}
async function send(){
 if($('#send').disabled)return
 busy=true;controls();unlock();interrupt()
 const spoken=cmd.dataset.voice==='true'
 try{
  await pause()
  const text=cmd.value.trim()
  if(!attachment&&await route(text,false))return
  await api('send',{command:text,nonce:crypto.randomUUID(),attachment,dictated:spoken})
  cmd.value='';cmd.dataset.voice='';clearFile()
  await sync();await monitor(spoken)
 }finally{busy=false;controls()}
}
$('#composer').onsubmit=e=>{e.preventDefault();guard(send)}
cmd.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();guard(send)}}
$('#cancel').onclick=()=>guard(()=>api('cancel',{task:state.task?.id}))
function unlock(){
 if(!context){
  context=new AudioContext();mix=context.createMediaStreamDestination()
  output=context.createGain();output.connect(context.destination);output.connect(mix)
 }
 if(context.state==='suspended')void context.resume()
}
let synthesis,activeReply='',position='',lastNotice=''
const cache=new Map()
let cachedSeconds=0
async function clip(text,voice,rate,signal){
 const key=JSON.stringify([text,voice,rate])
 if(cache.has(key))return cache.get(key)
 const audio=await api('speak',{text,voice,rate},true,signal)
 const buffer=await context.decodeAudioData(await audio.arrayBuffer())
 signal.throwIfAborted()
 cache.set(key,buffer);cachedSeconds+=buffer.duration
 while(cachedSeconds>135&&cache.size>1){
  const first=cache.keys().next().value
  cachedSeconds-=cache.get(first).duration;cache.delete(first)
 }
 return buffer
}
function interrupt(){
 turn++;synthesis?.abort();source?.stop();source=null;playing=false;activeReply='';position='';controls()
}
function speak(text,manual=false,resume=false,reply=''){
 if(prefs.mute&&!manual)return Promise.resolve()
 const myTurn=turn,voice=prefs.voice,rate=prefs.rate
 queue=queue.then(async()=>{
  if(myTurn!==turn)return
  await pause()
  if(myTurn!==turn)return
  lastNotice=reply?'':text
  unlock();playing=true;activeReply=reply;position='Preparing voice';controls()
  synthesis=new AbortController()
  const signal=synthesis.signal
  const parts=passages(text).map(pronounce).filter(s=>/[\p{L}\p{N}]/u.test(s))
  const load=i=>clip(parts[i],voice,rate,signal).catch(error=>({error}))
  try{
   // Serialize model jobs but prepare up to two passages beyond the playing one.
   const buffers=[]
   let ahead=Promise.resolve()
   function schedule(i){
    if(i>=parts.length)return
    buffers[i]=ahead.then(()=>load(i))
    ahead=buffers[i].then(()=>{})
   }
   schedule(0);schedule(1)
   for(let i=0;i<parts.length;i++){
    const buffer=await buffers[i]
    buffers[i]=null
    if(signal.aborted)return
    if(buffer.error)throw buffer.error
    schedule(i+2)
    const node=context.createBufferSource()
    source=node;node.buffer=buffer;node.connect(output)
    position=parts.length>1?'Speaking · '+(i+1)+' / '+parts.length:'Speaking'
    controls()
    await new Promise(ok=>{node.onended=ok;node.start()})
    node.disconnect()
    if(signal.aborted)return
    source=null
   }
  }finally{if(myTurn===turn){synthesis.abort();playing=false;activeReply='';position='';controls()}}
  if(resume&&prefs.resume&&myTurn===turn&&!state.room.pending){await wait(450);if(myTurn===turn&&!cmd.value.trim()&&!listening&&!busy&&!document.hidden)void guard(listen)}
 }).catch(e=>{if(myTurn===turn)notice('Speech output unavailable. '+e.message,true)})
 return queue
}
$('#sound').onclick=()=>{prefs.mute=!prefs.mute;persist();interrupt()}
$('#interrupt').onclick=interrupt
$('#again').onclick=()=>{unlock();interrupt();void speak(lastNotice,true)}
function meters(level){
 const c=$('#wave'),g=c.getContext('2d')
 g.drawImage(c,-6,0);g.clearRect(234,0,6,44);g.fillStyle='#a7efc9';g.fillRect(234,21-level*21,4,2+level*42)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)signature(level,level*2)
}
async function pause(){
 listening=false;const old=session;session='';signature();controls()
 if(old)await api('quiet')
}
// Only route explicit navigation. Keep any following change as a reviewable draft.
function navigation(text){
 const prefix=text.match(/^(?:please\s+)?(open|select|launch|pull up|switch to)\s+/i)
 const tail=text.slice(prefix?.[0].length||0)
 for(const project of state.projects){
  const pattern=project.name.replace(/[^a-z0-9]/gi,'').split('').join('[ -]*')
  const name=tail.match(new RegExp('^'+pattern+'(?=$|[\\s,.!?])','i'))
  if(!name)continue
  const more=tail.slice(name[0].length).trim()
  const tab=more.match(/^[.,!]?\s*(?:(?:and\s+)?open (?:it|that) )?in (?:a new|another|a separate) tab\b/i)
  const remainder=more.slice(tab?.[0].length||0).trim()
  const draft=remainder.replace(/^[.,!?]+\s*/,'').replace(/^(?:and then|then|and)\s+/i,'').trim()
  if(draft&&(!prefix||(!tab&&!/^(?:[.,!?]|(?:and|then|move|change|update|in the development copy)\b)/i.test(remainder))))continue
  return {project,draft,launch:!!tab||/^(open|launch|pull up)$/i.test(prefix?.[1]||'')}
 }
}
async function route(text,voice){
 const nav=navigation(text.trim())
 if(state.release.preview||!nav)return false
 const {project:p,draft,launch}=nav
 if(!p.enabled)throw Error(p.name+' is '+p.status.toLowerCase())
 if(state.task)throw Error('Finish the current task before switching projects.')
 const original=cmd.value,dictated=cmd.dataset.voice
 cmd.value=''
 try{if(p.id!==active.id)await choose(p.id)}
 catch(e){cmd.value=original;cmd.dataset.voice=dictated;controls();throw e}
 if(active.id!==p.id){cmd.value=original;controls();throw Error('Check the active project before sending.')}
 cmd.value=draft;cmd.dataset.voice=draft&&dictated==='true'?'true':'';controls()
 if(launch)await openApp(voice)
 else {notice('Selected '+p.name);if(voice)await speak(p.name+' selected.',false,!draft)}
 if(draft&&!feedback.classList.contains('bad'))notice('Review the instruction for '+p.name+', then press Send.')
 return true
}
async function listen(){
 if(listening)return
 unlock();interrupt()
 const previous=cmd.value
 notice('Waiting for on-device speech access…')
 listening=true;controls()
 try{
  const {id}=await api('listen');session=id
  if(!listening){await pause();return}
  while(session===id&&listening){
   await wait(100)
   const item=await api('sample',{session:id})
   if(session!==id)return
   if(item.status==='permission')continue
   if(item.status==='failed')throw Error(item.error)
   notice();meters(item.level||0)
   if(item.text){cmd.value=[previous,item.text].filter(Boolean).join(' ');cmd.dataset.voice='true';controls()}
   if(item.status==='final'||item.status==='stopped'){
    await pause()
    if(item.status==='final'&&item.text&&!previous&&!attachment&&await route(item.text,true))return
    if(item.text)notice('Review your transcript, then press Send.')
    return
   }
  }
 }finally{if(listening)await pause()}
}
$('#mic').onclick=$('#speech').onclick=()=>guard(listening?pause:listen)
document.addEventListener('keydown',e=>{if(e.key==='Escape'){interrupt();void pause();if(narrow.matches)collapse(true)}})
$('#demo').onclick=()=>{
 if(recorder?.state==='recording')recorder.stop()
 const demo=body.classList.toggle('demo')
 $('#demo').setAttribute('aria-pressed',demo);$('#demo').setAttribute('aria-label',demo?'Exit demo':'Demo mode')
 $('#demo span').textContent=demo?'Exit demo':'Demo mode';$('#record').hidden=!demo
 log();controls()
}
$('#record').onclick=()=>guard(async()=>{
 if(recorder?.state==='recording'){recorder.stop();return}
 unlock()
 const screen=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false})
 let mic
 try{
  mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}})
  const channel=context.createMediaStreamSource(mic);channel.connect(mix)
  const stream=new MediaStream([...screen.getVideoTracks(),...mix.stream.getAudioTracks()])
  recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
  const parts=[]
  recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  screen.getVideoTracks()[0].onended=()=>{if(recorder.state==='recording')recorder.stop()}
  recorder.onstop=()=>{
   screen.getTracks().forEach(t=>t.stop());mic.getTracks().forEach(t=>t.stop());channel.disconnect()
   const a=el('a');a.href=URL.createObjectURL(new Blob(parts,{type:'video/webm'}));a.download='VoiceForge-'+Date.now()+'.webm'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   $('#record').classList.remove('on');$('#record span').textContent='Record'
   notice('Recording stopped. Check your browser downloads.')
  }
  recorder.start(1000);$('#record').classList.add('on');$('#record span').textContent='Stop'
 }catch(e){screen.getTracks().forEach(t=>t.stop());mic?.getTracks().forEach(t=>t.stop());throw e}
})
guard(async()=>{await sync();if(state.task)await monitor()})
