import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,symlinkSync,cpSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {inventory} from '../src/projects.ts'

test('only named HTML entries appear and project IDs and voice commands are unambiguous',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vf-library-'))
 const file=join(dir,'projects.json')
 const ok={id:'field',name:'Field Notes',entry:'field.html',description:'Field notes'}
 const select=(...rows:any[])=>{writeFileSync(file,JSON.stringify(rows));return inventory(file)}
 writeFileSync(join(dir,'field.html'),'<title>Trial</title>')
 writeFileSync(join(dir,'unlisted.html'),'<title>Unlisted</title>')
 symlinkSync(join(dir,'unlisted.html'),join(dir,'link.html'))
 assert.deepEqual(select(ok).map(p=>p.id),['field'])
 for(const invalid of [{id:'voiceforge'},{id:'constructor'},{id:'../outside'},{entry:'../field.html'},{entry:'link.html'},{entry:'field.txt'},{repository:'https://example.org/account/repo'},{name:'Voice Forge'}]){
  assert.throws(()=>select({...ok,...invalid}))
 }
 assert.throws(()=>select(ok,{...ok,name:'Notes'}))
 assert.throws(()=>select(ok,{...ok,id:'other',name:'Field-Notes'}))
})
test('handoff travels to a fresh directory, refuses replacement and detects changed inputs',()=>{
 const root=mkdtempSync(join(tmpdir(),'vf-kit-'))
 const a=join(root,'original'),b=join(root,'restored')
 const run=(...args:string[])=>spawnSync(process.execPath,['--experimental-strip-types','tools/forge.ts',...args],{encoding:'utf8'}).status
 assert.equal(run('init',a,'Field Notes'),0)
 assert.equal(run('init',a,'Other'),1)
 assert.equal(run('record',a),0)
 assert.equal(run('record',a),1)
 cpSync(a,b,{recursive:true})
 assert.equal(run('verify',b),0)
 writeFileSync(join(b,'brief.html'),'<title>Changed</title>')
 assert.equal(run('verify',b),1)
 writeFileSync(join(a,'projects.json'),'[]')
 assert.equal(run('verify',a),1)
})
