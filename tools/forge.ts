// Dependency-free handoff commands. No desktop session, account or network required.
import {existsSync, mkdirSync, writeFileSync, realpathSync, readFileSync} from 'node:fs'
import {join, resolve, relative, sep} from 'node:path'
import {spawnSync} from 'node:child_process'
import {hash, inventory, read} from '../src/projects.ts'

const [op,dir,...names]=process.argv.slice(2)
const folder=resolve(dir||'examples')
const manifest=join(folder,'projects.json')
const receipt=join(folder,'handoff.json')
const put=(filename:string,data:string)=>writeFileSync(filename,data,{flag:'wx',mode:0o600})
const emit=(data:unknown)=>JSON.stringify(data,null,2)+'\n'
function library(){
 if(!dir)throw Error('Provide an explicit library directory')
 const entries=inventory(manifest)
 return {format:1,registry:hash(readFileSync(manifest)),projects:entries.map(p=>({
   id:p.id,entry:relative(realpathSync(folder),p.source).split(sep).join('/'),sha256:p.baseline
 }))}
}
function main(){
 if(op==='doctor'){
  const version=(cmd:string)=>spawnSync(cmd,[cmd==='ffmpeg'?'-version':'--version'],{encoding:'utf8',timeout:5000}).stdout?.split('\n')[0]||null
  console.log(emit({platform:process.platform,node:process.version,npm:version('npm'),
    swift:version('swiftc'),chrome:existsSync('/Applications/Google Chrome.app'),
    codexInstalled:existsSync('node_modules/.bin/codex'),speechBuilt:existsSync('build/VoiceForge Speech.app/Contents/MacOS/VoiceForgeSpeech'),
    optional:{uv:version('uv'),ffmpeg:version('ffmpeg')},
    scope:'Discovery only. No account, permission or service checks.'}))
  return
 }
 if(op==='init'){
  const name=names.join(' ')||'Studio'
  if(!dir||!/^[A-Za-z0-9][A-Za-z0-9 -]{0,48}$/.test(name)||name.toLowerCase().replace(/[ -]/g,'')==='voiceforge')throw Error('Provide a new directory and a distinct project name')
  const target=join(realpathSync(resolve(folder,'..')),folder.split(sep).at(-1)!)
  if(target===process.cwd()||target.startsWith(process.cwd()+sep))throw Error('Keep the library outside this checkout')
  mkdirSync(folder,{mode:0o700})
  put(join(folder,'brief.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+name+'</title><style>body{background:#0a0b10;color:#f4f5f7;font:18px/1.5 system-ui;margin:10vw;max-width:42em}b{color:#a7efc9}h1{font-size:clamp(2rem,7vw,5rem);letter-spacing:-.05em}</style><main><b>PROJECT BRIEF</b><h1>'+name+'</h1><p>Describe the first outcome and who it serves.</p><h2>Acceptance check</h2><p>Define one observable result.</p></main></html>\n')
  put(manifest,emit([{id:'project-'+name.toLowerCase().replace(/[ -]/g,''),name,entry:'brief.html',description:'Local project brief for '+name+'. Review the first outcome and acceptance check.'}]))
  console.log('Created a fresh brief and projects.json. Complete them before recording.')
  return
 }
 if(op==='catalog'){console.log(emit(inventory(dir?manifest:undefined).map(({id,name,status})=>({id,name,status}))));return}
 if(op==='record'){put(receipt,emit(library()));console.log('Recorded once. Retain the receipt separately in trusted storage.');return}
 if(op==='verify'){
  if(emit(library())!==read(receipt))throw Error('Registry or project bytes differ from the handoff')
  console.log('Registry and declared HTML files match the handoff. No runtime or UI checks performed.')
  return
 }
 throw Error('Expected doctor | init DIR NAME | catalog [DIR] | record DIR | verify DIR')
}
try{main()}catch(error){console.error((error as Error).message);process.exitCode=1}
