import {spawn,type ChildProcessWithoutNullStreams} from 'node:child_process'
import {createInterface} from 'node:readline'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'

const python=resolve('build/voice-env/bin/python')
const root='build/kokoro-int8-multi-lang-v1_0/'
export const speakers=new Map([
 ['Heart · Kokoro US',3],['Michael · Kokoro US',16],['Bella · Kokoro US',2],
 ['Emma · Kokoro UK',21],['George · Kokoro UK',26]
])
export const installed=existsSync(python)&&['model.int8.onnx','voices.bin','tokens.txt','espeak-ng-data','.verified'].every(f=>existsSync(root+f))

// Only one inference at a time. Do not leave model weights resident between sessions.
let worker:ChildProcessWithoutNullStreams|undefined
let idle:NodeJS.Timeout|undefined
let pending:((wav?:Buffer)=>void)|undefined
function dispose(){
 const proc=worker
 worker=undefined
 proc?.kill()
}
process.once('exit',dispose)
function start(){
 const child=spawn(python,['-I','native/voice.py'],{stdio:'pipe'})
 const fail=()=>{if(worker===child){dispose();pending?.()}}
 child.once('error',fail);child.once('exit',fail);child.stdin.on('error',fail)
 child.stderr.resume()
 createInterface({input:child.stdout}).on('line',s=>{
  if(worker!==child)return
  const audio=Buffer.from(s,'base64')
  if(audio.length<45||audio.toString('ascii',0,4)!=='RIFF')return fail()
  pending?.(audio)
 })
 return child
}
export function neural(text:string,speaker:number,rate:number,signal:AbortSignal){
 return new Promise<Buffer>((ok,fail)=>{
  signal.throwIfAborted()
  if(pending)throw Error('Voice is busy. Stop playback before starting another reply.')
  clearTimeout(idle)
  worker??=start()
  function abort(){dispose();pending?.()}
  const timer=setTimeout(abort,45000)
  signal.addEventListener('abort',abort,{once:true})
  pending=wav=>{
   pending=undefined;clearTimeout(timer);signal.removeEventListener('abort',abort)
   idle=setTimeout(dispose,90000).unref()
   if(wav)ok(wav)
   else fail(Error('Kokoro could not read this passage. Choose another voice in settings and replay.'))
  }
  worker.stdin.write(JSON.stringify({text,speaker,rate})+'\n')
 })
}
