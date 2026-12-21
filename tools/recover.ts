// Independent terminal entry. Uses the authenticated service when available,
// or the same exclusive writer lock as startup when the service is down.
import {home,read,load} from '../src/projects.ts'
import {own,Releases} from '../src/releases.ts'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
const file=join(home,'releases','versions.json')
if(!existsSync(file))throw Error('No installed releases at '+home)
const h=JSON.parse(read(file))
console.log('Active',h.live,'previous',h.previous||'none','draft',h.draft)
if(h.snapshot)console.log('Pre-promotion recovery file',join(home,'releases','history',h.snapshot+'.json'))
if(!process.argv.includes('--rollback'))process.exit(0)
if(!h.previous)throw Error('No previous release to roll back to')
const pid=load(join(home,'writer.pid'),null)
let running=false
if(pid)try{process.kill(pid,0);running=true}catch(e:any){if(e.code!=='ESRCH')throw e}
if(running){
 const [origin,key]=read(join(home,'launch.url')).split('/#')
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Invalid launch origin')
 const r=await fetch(origin+'/api',{method:'POST',redirect:'error',headers:{origin,authorization:'Bearer '+key},
 body:JSON.stringify({op:'rollback',id:'voiceforge',live:h.live,confirm:'ROLLBACK '+h.live.slice(0,8)})})
 if(!r.ok)throw Error('Rollback declined. Inspect the active task or revision.')
}else{
 own(home)
 const store=new Releases(home,process.cwd(),true)
 if(store.head.live!==h.previous)store.rollback(h.live)
}
if(JSON.parse(read(file)).live!==h.previous)throw Error('Rollback needs manual review')
console.log('Restored',h.previous,'Reopen the desktop launcher.')
