// Portable checks for the handoff itself. No GitHub access required.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const receipt=JSON.parse(read('BLACKBOX.json'))
const sources=['README.md','AGENTS.md','QUICKSTART.md','ARCHITECTURE.md','SECURITY.md','CHANGELOG.md','docs/gallery/README.md',
 ...fs.readdirSync('docs').filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)]
let count=0
for(const f of sources){
 for(const m of read(f).matchAll(/(?:\]\(|(?:href|src)=")([^)"\s]+)/g)){
  const path=m[1].split('#')[0]
  if(!path||path.startsWith('https://'))continue
  const file=resolve(dirname(f),path)
  assert(file.startsWith(process.cwd()+sep)&&fs.statSync(file).isFile(),f+' -> '+path)
  count++
 }
}
for(const [,path] of read('CAPABILITIES.yaml').matchAll(/(?:source|check): ([^,} ]+)/g))assert(fs.statSync(path).isFile())
for(const [path,expected] of Object.entries(receipt.captures)){
 assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),expected,path)
}
for(const name of ['setup','architecture','receipt']){
 assert(read('README.md').includes('docs/badges/'+name+'.svg'))
 assert(read('docs/badges/sources.txt').includes(name+'.svg  https://shieldcn.dev/'))
}
console.log(count,'local references, capability paths, gallery checksums and three badge records passed')
