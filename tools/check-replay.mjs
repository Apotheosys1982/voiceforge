// Requires a long real VoiceForge reply in the current isolated lab conversation.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
if(!process.env.VF_HOME||!process.env.VF_PORT)throw Error('Use a lab session')
const url=fs.readFileSync(process.env.VF_HOME+'/launch.url','utf8')
assert(url.startsWith('http://127.0.0.1:'+process.env.VF_PORT+'/#'))
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage()
const ready=async()=>{await p.goto(url);await p.waitForSelector('#projects .item',{state:'attached'})}
try{
const {passages,pronounce}=await import('../web/speech.js')
await p.addInitScript(()=>{
 window.starts=[];window.ends=[]
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){
   window.starts.push([performance.now(),this.buffer.duration])
   this.addEventListener('ended',()=>window.ends.push(performance.now()))
   return start.apply(this,args)
 }
})
const chunks=[],sent=[]
p.on('request',r=>{if(r.url().endsWith('/api')){const req=r.postDataJSON();if(req.op==='speak')chunks.push(req.text);if(req.op==='send')sent.push(req)}})
await ready()
const article=p.locator('article:has(.replay)').filter({hasText:/[\s\S]{430}/}).last()
const text=await article.locator('p').textContent()
assert(text.length>420,'Use a lab conversation with a reply longer than 420 characters')
const expected=passages(text).map(pronounce).filter(t=>/[\p{L}\p{N}]/u.test(t))
await article.locator('.replay').click()
await p.waitForSelector('.playing')

await p.waitForSelector('.playing',{state:'detached',timeout:300000})
const times=await p.evaluate(()=>({starts,ends}))
console.log({len:text.length,expected:expected.length,requests:chunks.length,ended:times.ends.length,error:await p.locator('#feedback').textContent(),timing:times.starts.map(([t],i)=>Math.round(t-(times.ends[i-1]||0)))})
assert.deepEqual(chunks,expected);assert.equal(times.ends.length,expected.length)
assert(!sent.length)
assert(times.ends.at(-1)-times.starts[0][0]>=times.starts.reduce((t,[,s])=>t+s*1000,0)-200)
await article.locator('.replay').click()
await p.waitForSelector('.playing')
await p.waitForTimeout(450)
await article.locator('.replay').click()
await p.waitForSelector('.playing',{state:'detached'})
assert.equal(chunks.length,expected.length)
console.log('Stop, cached replay and no resubmission passed')
}finally{await b.close()}
