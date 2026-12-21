import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,hash,prepare,save,read,type Project} from '../src/projects.ts'
import {verify,staticFile} from '../src/preview.ts'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('changes target a single unambiguous source fragment',()=>{
 assert.equal(apply('one two',[{before:'two',after:'three'}]),'one three')
 for(const before of ['unknown','','x'])assert.throws(()=>apply('xxx',[{before,after:'test'}]))
 assert.throws(()=>apply('one',[{before:'one',after:''}]))
})
test('a rejected set leaves the input intact',()=>{
 const text='one two'
 assert.throws(()=>apply(text,[{before:'two',after:'three'},{before:'absent',after:'four'}]))
 assert.equal(text,'one two')
})
test('local revision, conflicts and recovery',()=>{
 const dev=mkdtempSync(join(tmpdir(),'vf-'))
 const source=join(dev,'original.html'),text='<title>Original</title>'
 writeFileSync(source,text)
 const p={dev,source,entry:source,file:'index.html',enabled:true,baseline:hash(text)} as Project
 const f=prepare(p)
 save(p,p.baseline,[{before:'Original',after:'Revision'}])
 assert.equal(read(f),'<title>Revision</title>')
 assert.equal(read(source),text)
 assert.throws(()=>save(p,p.baseline))
 save(p,p.revision)
 assert.equal(read(f),text)
 writeFileSync(source,'other');assert.throws(()=>prepare(p))
})
test('preview path is confined to the served folder',()=>{
 assert.throws(()=>staticFile({} as any,process.cwd(),'../outside.html'),/unavailable/)
 assert.throws(()=>staticFile({} as any,process.cwd(),'package-lock.txt'),/unavailable/)
})
