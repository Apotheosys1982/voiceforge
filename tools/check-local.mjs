// Against a separate lab instance only. Does not invoke a model or approve changes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
if(!process.env.VF_HOME || !process.env.VF_PORT)throw Error('Set an isolated VF_HOME and VF_PORT')
const [origin,key]=fs.readFileSync(process.env.VF_HOME+'/launch.url','utf8').split('/#')
assert.equal(origin,'http://127.0.0.1:'+process.env.VF_PORT)
const post=(op,options={},other={})=>fetch(origin+'/api',{method:'POST',headers:{origin,authorization:'Bearer '+key,...other},body:JSON.stringify({op,...options})})
const api=async(op,o)=>{const r=await post(op,o);if(!r.ok)throw Error(await r.text());return r.json()}
assert.equal((await post('state',{},{origin:'https://example.org'})).status,403)
assert.equal((await post('state',{},{authorization:'Bearer invalid'})).status,403)
const inventory=await api('state')
let checked=0
for(const {id,name,enabled,status} of inventory.projects){
 if(!enabled){console.log(name,status);continue}
 await api('select',{id})
 const {url}=await api('open',{id})
 assert.equal(url,(await api('open',{id})).url)
 assert.equal((await api('verify',{id})).url,id==='voiceforge'?new URL(url).origin:url)
 console.log(name,'verified')
 checked++
}
assert(checked>0)
await api('select',{id:inventory.active})
