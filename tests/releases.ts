import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Releases,own} from '../src/releases.ts'
function setup(){
 const home=mkdtempSync(join(tmpdir(),'voiceforge-check-'))
 const r=new Releases(home),live=r.head.live
 const edits=[{file:'web/index.html',before:'How can I help you today?',after:'Ready for review?'}]
 return {r,home,edits,live}
}
function scenario(){
 const {r,home,edits,live}=setup()
 const rev=r.stage(live,edits).to
 const check={revision:rev,at:'test',checks:[],pid:1,origin:'test'}
 return {r,home,rev,check,live}
}
test('denies traversal, stale drafts and partially valid multi-file edits',()=>{
 const {r,edits,live}=setup()
 for(const file of ['../studio.json','src/server.ts','web/../tools/launch.sh','/tmp/file','__proto__']){
  assert.throws(()=>r.stage(live,[...edits,{...edits[0],file}]))
  assert.equal(r.head.draft,live)
 }
 r.stage(live,edits)
 assert.equal(r.head.live,live)
 assert.throws(()=>r.stage(live,edits))
})
test('a stale or missing verification cannot promote',()=>{
 const {r,rev,check,live}=scenario()
 assert.throws(()=>r.activate(undefined,live,rev,'{}',{}))
 assert.throws(()=>r.activate({...check,revision:live},live,rev,'{}',{}))
 assert.throws(()=>r.activate(check,rev,rev,'{}',{}))
 assert.equal(r.head.live,live)
})
test('unconfirmed handoff reverts on restart and preserves candidate',()=>{
 const {r,rev,check,live,home}=scenario()
 r.activate(check,live,rev,'{}',{})
 const restarted=new Releases(home)
 assert.equal(restarted.head.live,live)
 assert.equal(restarted.head.draft,rev)
})
test('confirmed release survives restart and damaged UI can be rolled back offline',()=>{
 const {r,rev,check,live,home}=scenario()
 r.activate(check,live,rev,'{}',{})
 r.finish(rev)
 assert.equal(new Releases(home).head.live,rev)
 writeFileSync(join(r.path(rev),'web/index.html'),'broken')
 assert.throws(()=>new Releases(home))
 assert.equal(new Releases(home,process.cwd(),true).rollback(rev),live)
 assert.equal(new Releases(home).status().live,live)
})
test('a second writer cannot own a live home',()=>{
 const {home}=setup()
 own(home);assert.throws(()=>own(home))
})
