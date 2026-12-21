import {spawn,execFileSync,execFile} from 'node:child_process'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import fs from 'node:fs'
import {promisify} from 'node:util'
import {atomic,load,home} from './projects.ts'
import {installed,speakers,neural} from './neural.ts'
const exec=promisify(execFile)
const app=resolve('build/VoiceForge Speech.app')
const dir=join(homedir(),'Library/Application Support/VoiceForge Standalone/speech')
const command=join(app,'Contents/MacOS/VoiceForgeSpeech')
export function probe(){
 try{return JSON.parse(execFileSync(command,['--probe'],{timeout:6000}).toString())}
 catch{return {onDevice:false,available:false,error:'Build the native helper first'}}
}
const systemVoices=execFileSync('/usr/bin/say',['-v','?']).toString().split('\n').flatMap(l=>{
 const m=l.match(/^(.+?)\s+en_\w+\s+#/)
 return m?[m[1]]:[]
})
export const voices=[...(installed?speakers.keys():[]),...systemVoices]
let live='',uuid='',last=0,done:any
export function stop(){
 if(live)fs.rmSync(live+'.live',{force:true})
 live='';uuid='';done=null
}
export function listen(){
 if(live)throw Error('A microphone session is already open')
 const capability=probe()
 if(!capability.onDevice||!capability.available)throw Error('Local recognition unavailable. Check English (US) on this Mac.')
 uuid=randomUUID();live=join(dir,uuid);last=Date.now();done=null
 const file=live
 atomic(live+'.live','armed')
 const helper=spawn('/usr/bin/open',['-n','-W',app,'--args',uuid],{stdio:'ignore'})
 helper.on('exit',code=>{
  if(live===file){
   done=load(file,{status:'failed',error:'Voice helper exited '+code})
   if(!['failed','final','stopped'].includes(done.status))done={status:'failed',error:'Voice helper stopped unexpectedly'}
   fs.rmSync(file+'.live',{force:true});live=''
  }
  fs.rmSync(file,{force:true})
 })
 return uuid
}
export function sample(id:string){
 if(!uuid||id!==uuid)return {status:'stopped'}
 last=Date.now()
 return done||load(live,{status:'permission'})
}
setInterval(()=>{if(live&&Date.now()-last>4500)stop()},900).unref()
process.on('exit',stop)
export async function synthesize(text:string,voice:string,rate:number,signal=new AbortController().signal){
 if(!voices.includes(voice)||!Number.isFinite(rate)||typeof text!=='string')throw Error('Choose an installed voice')
 if(!text.trim()||text.length>380)throw Error('Send one speech passage at a time')
 rate=Math.max(125,Math.min(245,Math.round(rate)))
 const speaker=speakers.get(voice)
 if(speaker!==undefined)return neural(text,speaker,rate,signal)
 const out=join(home,randomUUID()+'.wav')
 try{
  await exec('/usr/bin/say',['-v',voice,'-r',String(rate),'-o',out,'--file-format=WAVE','--data-format=LEI16@22050','--',text.replace(/\[\[|\]\]/g,'')],{timeout:35000,signal})
  return fs.readFileSync(out)
 }finally{fs.rmSync(out,{force:true})}
}
