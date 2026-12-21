import {fork,type ChildProcess} from 'node:child_process'
import {join,resolve} from 'node:path'
import {own} from './releases.ts'
import {randomUUID} from 'node:crypto'
import {atomic,hash,home,read,type Project} from './projects.ts'
import {Releases,surfaces,type Check} from './releases.ts'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

process.umask(0o077)
own(home)
export const preview=!!process.env.VF_PREVIEW_ROOT
export const version=JSON.parse(read('package.json')).version
export const releases=new Releases(home,process.env.VF_PREVIEW_ROOT||process.cwd())
export const self:Project={
 id:'voiceforge',name:'VoiceForge',description:'BARROS VoiceForge Obsidian. Local conversational command studio for project discovery, persistent Codex threads, Apple on-device dictation, local Kokoro speech, replay, reviewed development, isolated previews and reversible interface releases.',
 repository:'https://github.com/Apotheosys1982/voiceforge',source:resolve('.'),entry:resolve('web/index.html'),
 note:resolve('AGENTS.md'),file:'web/index.html',dev:releases.dir,thumbnail:resolve('design/mark.svg'),
 enabled:true,status:preview?'Development candidate':'Self-development',registryId:'VF-SELF-003',
 baseline:'',revision:'',productionRevision:null,developmentURL:'',production:undefined,
 launch:'bash tools/launch.sh',verification:'Verify · source digests and isolated Chrome interaction checks',
}
let child:ChildProcess|undefined, link='',running='',starting:Promise<string>|undefined
export let proof:Check|undefined
export function describe(){
 const s=releases.status()
 self.baseline=s.live;self.productionRevision=s.live;self.revision=s.draft
 self.entry=join(releases.path(s.live),'web/index.html')
 self.dev=releases.path(s.draft)
 self.developmentURL=running===s.draft&&link?new URL(link).origin:''
 return {...s,version,preview,url:self.developmentURL,verified:proof?.revision===s.draft?proof:null,
   recovery:'node --experimental-strip-types tools/recover.ts --rollback',scope:surfaces}
}
export function retire(){
 child?.kill();child=undefined;link='';running='';proof=undefined;self.developmentURL=''
}
process.once('exit',retire)
export async function previewURL(messages:unknown){
 if(preview)throw Error('Nested candidates disabled')
 if(starting)return starting
 const revision=releases.head.draft
 releases.tree(revision)
 if(child&&running===revision&&link)return link
 retire()
 const lab=join(home,'previews',randomUUID())
 atomic(join(lab,'studio.json'),JSON.stringify({active:'voiceforge',ids:[],rooms:{voiceforge:{thread:null,messages}}}))
 const proc=child=fork(resolve('src/server.ts'),[],{silent:true,env:{...process.env,VF_PREVIEW_ROOT:releases.path(revision),VF_HOME:lab,VF_PORT:'0'}})
 proc.stdout?.resume();proc.stderr?.resume()
 proc.once('exit',()=>{if(child===proc)retire()})
 starting=new Promise<string>((ok,fail)=>{
  const timer=setTimeout(()=>{proc.kill();fail(Error('Candidate startup timed out'))},22000)
  proc.once('message',()=>{clearTimeout(timer)
   try{
    if(proc!==child||releases.head.draft!==revision)throw Error('Candidate changed during launch')
    link=read(join(lab,'launch.url'));running=revision;describe();ok(link)
   }catch(e){fail(e)}
  })
  proc.once('exit',()=>{clearTimeout(timer);fail(Error('Candidate stopped before startup'))})
  proc.once('error',fail)
 })
 try{return await starting}finally{starting=undefined}
}

export async function inspect(url:string,revision:string,candidate:boolean){
 const origin=new URL(url).origin
 const tree=releases.tree(revision)
 for(const f of surfaces){
  const r=await fetch(origin+(f==='web/index.html'?'/':f.slice(3)),{redirect:'error',signal:AbortSignal.timeout(6000)})
  if(!r.ok||hash(await r.text())!==hash(tree[f]))throw Error('Served source mismatch for '+f)
 }
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(7000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  try{await page.goto(url,{timeout:10000})}catch{throw Error('Studio navigation failed')}
  await page.locator('[data-id="voiceforge"].item').waitFor()
  assert.equal(await page.locator('#stage').getAttribute('data-revision'),revision)
  assert.equal(await page.locator('body').evaluate(b=>b.classList.contains('candidate')),candidate)
  await page.fill('#search','VoiceForge')
  assert.equal(await page.locator('.item:visible').count(),1)
  await page.fill('#search','')
  await page.click('#settings')
  await page.waitForSelector('dialog select')
  await page.click('.close')
  await page.fill('#command','Draft only')
  assert.equal(await page.inputValue('#command'),'Draft only')
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector('#composer')!.getBoundingClientRect().bottom<=innerHeight))
  assert.equal(errors.length,0)
 }finally{await browser.close()}
 return {revision,origin,pid:candidate?child!.pid!:process.pid,at:new Date().toISOString(),checks:['Source integrity','Studio loaded','Library filter','Voice settings','Composer','Viewport']}
}
export async function verifySelf(messages:unknown){
 proof=undefined
 const revision=releases.head.draft
 const result=await inspect(await previewURL(messages),revision,true)
 if(running!==revision||releases.head.draft!==revision)throw Error('Stale preview')
 proof=result;return result
}
describe()
