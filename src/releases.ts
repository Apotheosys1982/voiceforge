import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {apply,atomic,hash,load,read,type Edit} from './projects.ts'

export const surfaces=['web/index.html','web/style.css','web/studio.js','web/speech.js']
type Tree=Record<string,string>
export type Check={revision:string,at:string,checks:string[],pid:number,origin:string}
type Head={live:string,draft:string,previous?:string,undo?:string,snapshot?:string,handoff?:boolean}
const digest=(tree:Tree)=>hash(JSON.stringify(surfaces.map(file=>[file,tree[file]])))
function treeAt(root:string){
 return Object.fromEntries(surfaces.map(file=>{
  const path=resolve(root,file)
  if(fs.realpathSync(path)!==path||!fs.lstatSync(path).isFile())throw Error('Invalid release file')
  return [file,read(path)]
 }))
}
export function change(tree:Tree,edits:Edit[]){
 if(!edits.length||edits.length>15)throw Error('Expected 1–15 edits')
 const next={...tree}
 for(const edit of edits){
  if(typeof edit.file!=='string'||!surfaces.includes(edit.file)||typeof edit.before!=='string')throw Error('Outside the VoiceForge editing scope')
  next[edit.file]=apply(next[edit.file],[edit])
  if(next[edit.file].length>160000)throw Error('Candidate file too large')
 }
 if(digest(tree)===digest(next))throw Error('No changes to stage')
 return next
}

// Never modify a stored tree. A single small atomic pointer selects the release and draft.
export class Releases{
 dir:string
 pointer:string
 constructor(home:string,source=process.cwd(),recover=false){
  fs.mkdirSync(home,{recursive:true,mode:0o700})
  this.dir=join(fs.realpathSync(home),'releases')
  this.pointer=join(this.dir,'versions.json')
  if(!fs.existsSync(this.pointer)){
   const live=this.store(treeAt(source))
   this.write({live,draft:live})
  }
  if(this.head.handoff){
   const s=this.head.snapshot
   if(!s||!/^[a-f0-9-]{36}$/.test(s))throw Error('Invalid handoff snapshot')
   this.restore(JSON.parse(read(join(this.dir,'history',s+'.json'))).before)
  }
  if(!recover)this.tree(this.head.live)
 }
 get head():Head{return JSON.parse(read(this.pointer))}
 path(id:string){
  if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid release identifier')
  return join(this.dir,id)
 }
 tree(id:string){
  const tree=treeAt(this.path(id))
  if(digest(tree)!==id)throw Error('Source integrity check failed')
  return tree
 }
 private store(tree:Tree){
  const id=digest(tree),root=this.path(id)
  if(!fs.existsSync(root)){
   const tmp=join(this.dir,randomUUID())
   for(const f of surfaces)atomic(join(tmp,f),tree[f])
   fs.renameSync(tmp,root)
  }
  this.tree(id)
  return id
 }
 private write(head:Head){atomic(this.pointer,JSON.stringify(head))}
 status(){
  const h=this.head,live=this.tree(h.live),draft=this.tree(h.draft)
  return {...h,files:surfaces.filter(f=>live[f]!==draft[f])}
 }
 discard(revision:string){
  const h=this.head
  if(revision!==h.draft)throw Error('Stale draft')
  this.write({...h,draft:h.live,undo:h.draft})
  return {from:revision,to:h.live}
 }
 stage(revision:string,edits?:Edit[]){
  const h=this.head
  if(h.draft!==revision)throw Error('Stale candidate. Refresh first.')
  const id=edits?this.store(change(this.tree(revision),edits)):h.undo
  if(!id)throw Error('No earlier draft')
  this.tree(id)
  this.write({...h,draft:id,undo:revision})
  return {from:revision,to:id,files:this.status().files}
 }
 activate(verified:Check|undefined,expectedLive:string,expectedDraft:string,state:string,prefs:unknown){
  const h=this.head
  if(h.live!==expectedLive||h.draft!==expectedDraft||h.live===h.draft||verified?.revision!==h.draft)throw Error('Verify the exact pending candidate first')
  this.tree(h.draft);this.tree(h.live)
  const snapshot=randomUUID()
  atomic(join(this.dir,'history',snapshot+'.json'),JSON.stringify({before:h,verified,state:JSON.parse(state),prefs,at:new Date().toISOString()}))
  this.write({live:h.draft,draft:h.draft,previous:h.live,snapshot,handoff:true})
  return h
 }
 finish(expected:string){
  const h=this.head
  if(!h.handoff||h.live!==expected)throw Error('Unexpected handoff state')
  this.tree(h.live)
  delete h.handoff
  this.write(h)
 }
 restore(h:Head){this.tree(h.live);this.write(h)}
 rollback(expected:string){
  const h=this.head
  if(expected!==h.live||!h.previous)throw Error('No matching previous release')
  this.tree(h.previous)
  // Keep the superseded tree and the latest conversation. Never rewind live user data.
  let draft=h.draft
  try{this.tree(draft)}catch{draft=h.previous}
  this.write({live:h.previous,draft,snapshot:h.snapshot})
  return this.head.live
 }
}

// Atomic same-volume link prevents two ports from acquiring one state directory.
export function own(home:string){
 fs.mkdirSync(home,{recursive:true,mode:0o700})
 const lock=join(home,'writer.pid'),tmp=join(home,randomUUID())
 atomic(tmp,String(process.pid))
 try{
  if(fs.existsSync(lock)){
   const pid=Number(read(lock))
   if(!Number.isSafeInteger(pid)||pid<=0)throw Error('Invalid writer lock')
   try{process.kill(pid,0);throw Error('Another process owns this studio')}
   catch(e:any){if(e.code!=='ESRCH')throw e}
   if(Number(read(lock))===pid)fs.unlinkSync(lock)
  }
  fs.linkSync(tmp,lock)
 }finally{fs.unlinkSync(tmp)}
 process.once('exit',()=>{if(load(lock,null)===process.pid)fs.unlinkSync(lock)})
}
