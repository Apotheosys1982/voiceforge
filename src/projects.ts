import fs from 'node:fs'
import {resolve,dirname,join,sep} from 'node:path'
import {homedir} from 'node:os'
import {createHash,randomUUID} from 'node:crypto'

export const home=resolve(process.env.VF_HOME || join(homedir(),'Library/Application Support/VoiceForge Standalone'))
export function read(file:string){return fs.readFileSync(file,'utf8')}
export function load(file:string,fallback:any){return fs.existsSync(file)? JSON.parse(read(file)):fallback}
export function atomic(file:string,content:string){
  fs.mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const tmp=file+'.'+randomUUID()
  fs.writeFileSync(tmp,content,{mode:0o600,flag:'wx'})
  fs.renameSync(tmp,file)
}
export function hash(text:string|Buffer){return createHash('sha256').update(text).digest('hex')}
// A library is a deliberate selection. Never enumerate a user's checkout directory.
export function inventory(config=process.env.VF_PROJECTS){
 const bundled=!config
 const manifest=fs.realpathSync(resolve(config||'examples/projects.json'))
 const root=dirname(manifest)
 const rows:unknown=JSON.parse(read(manifest))
 if(!Array.isArray(rows))throw Error('Expected a project array')
 const seen=new Set(['voiceforge','constructor','prototype','tostring'])
 const names=new Set(['voiceforge'])
 return rows.map(row=>{
  const {id,name,description,repository,entry}=row??{}
  if(typeof id!=='string'||!/^[a-z][a-z0-9-]{0,48}$/.test(id)||seen.has(id))throw Error('Invalid or reserved project ID')
  if(typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9 -]{0,48}$/.test(name))throw Error('Invalid project name')
  const key=name.toLowerCase().replace(/[ -]/g,'')
  if(names.has(key))throw Error('Duplicate voice command')
  if(typeof description!=='string'||!description.trim()||description.length>600)throw Error('Expected a short project description')
  if(repository!=null&&(typeof repository!=='string'||!/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(repository)||repository.endsWith('/.')||repository.endsWith('/..')))throw Error('Expected a GitHub repository URL')
  if(typeof entry!=='string'||!/^([a-zA-Z0-9_-]+\/)*[\w-]+\.html$/.test(entry))throw Error('Expected a relative HTML file')
  const source=resolve(root,entry)
  if(!source.startsWith(root+sep)||fs.realpathSync(source)!==source||!fs.lstatSync(source).isFile())throw Error('Expected a regular project file inside the library')
  seen.add(id);names.add(key)
  const thumbnail=bundled?({spatial:resolve('docs/gallery/spatial.jpg'),alpine:resolve('docs/gallery/alpine-result.jpg')} as Record<string,string>)[id]:null
  return {id:id as string,name:name as string,description:description as string,entry:source,source,file:'index.html',
    dev:join(home,'work',id),note:undefined as string|undefined,repository:(repository??null) as string|null,
    production:undefined as string|undefined,registryId:id as string,thumbnail:thumbnail||null,
    status:bundled?'Example brief':'Local HTML',enabled:true,launch:'Isolated HTML preview',
    verification:'Served HTML and revision integrity',productionRevision:null as string|null,
    developmentURL:'',baseline:hash(fs.readFileSync(source)),revision:''}
 })
}
export type Project=ReturnType<typeof inventory>[number]
export function working(p:Project){return join(p.dev,'current',p.file)}
export function prepare(p:Project){
 if(p.id==='voiceforge')return p.source
 if(!p.enabled)throw Error('Workspace unavailable or restricted')
 if(hash(fs.readFileSync(p.source))!==p.baseline)throw Error('Original changed. Restart to refresh inventory.')
 const info=join(p.dev,'baseline')
 if(fs.existsSync(info)&&read(info)!==p.baseline)throw Error('Source revision changed. Preserve your work and choose a fresh VF_HOME.')
 if(!fs.existsSync(info))atomic(info,p.baseline)
 const f=working(p)
 if(!fs.existsSync(f))atomic(f,read(p.source))
 p.revision=hash(read(f))
 return f
}
export function page(p:Project){return read(prepare(p))}
export type Edit={before:string,after:string,file?:string}
export function apply(text:string,edits:Edit[]){
 if(!edits.length||edits.length>15)throw Error('Expected 1–15 exact replacements')
 for(const {before,after} of edits){
  if(!before||typeof after!=='string'||!after.trim()||before===after||before.length+after.length>30000||
   text.indexOf(before)===-1||text.indexOf(before)!==text.lastIndexOf(before))throw Error('Ambiguous or invalid edit. No changes applied.')
  text=text.replace(before,()=>after)
 }
 return text
}
export function save(p:Project,revision:string,edits?:Edit[]){
 const f=prepare(p),before=read(f)
 if(hash(before)!==revision)throw Error('Stale revision. Review the current source first.')
 const next=edits?apply(before,edits):read(join(p.dev,'previous'))
 if(!next.trim()||next===before)throw Error('No difference to apply')
 atomic(join(p.dev,'previous'),before)
 atomic(f,next)
 p.revision=hash(next)
 return {file:p.file,from:revision,to:p.revision,bytes:Buffer.byteLength(next)}
}
export function excerpts(text:string,question:string){
 if(text.length<52000)return text
 const words=question.toLowerCase().split(/[^a-z0-9_-]+/).filter(w=>w.length>=4)
 const chunks=[text.slice(0,4300),text.slice(-1600)]
 for(const w of words.slice(0,14)){
  const i=text.toLowerCase().indexOf(w)
  if(i>=0)chunks.push(text.slice(Math.max(0,i-900),i+1100))
 }
 return chunks.join('\n[… omitted …]\n')
}
