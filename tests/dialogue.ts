import {test} from 'node:test'
import assert from 'node:assert/strict'
import {studioContext} from '../src/context.ts'
import type {Project} from '../src/projects.ts'
// @ts-expect-error The browser and Node share this plain ES module.
import {passages,pronounce} from '../web/speech.js'

test('full reply survives splitting, even beyond the previous speech limit',()=>{
 for(const text of ['Hello!','First. '+'Long paragraph about VoiceForge. '.repeat(43)+'Final sentence.', 'A'.repeat(1200), 'One.\n\nTwo?  '+('🙂'.repeat(111))+'Last.', '   text  '.repeat(100)]){
  const parts=passages(text)
  assert.equal(parts.join(''),text)
  assert(parts.every((part:string)=>part.length<=180 && Buffer.from(part).toString()===part))
 }
 assert.equal(pronounce('ALPINE in VoiceForge'),'Alpine in Voice Forge')
})
test('counts and recent activity follow the library and keep private text in its room',()=>{
 const projects=[['a','ALPINE',true],['b','Studio',true],['c','Archive',false]].map(([id,name,enabled])=>({id,name,enabled})) as Project[]
 const room={messages:[{role:'You',at:'yesterday',text:'secret reference'}],pending:{}}
 const text=studioContext(projects,'a',{b:room,c:room},true)
 const c=JSON.parse(text)
 assert.equal(c.registered,3)
 assert.equal(c.openable,2)
 assert.deepEqual(c.otherOpenable,['Studio'])
 assert.equal(c.library[1].lastConversation,'yesterday')
 assert.equal(c.library[2].lastConversation,undefined)
 assert(!text.includes('secret reference'))
})
