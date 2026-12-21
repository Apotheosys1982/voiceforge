// Run against an isolated QA server. No microphone, no edits, no model calls.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
if(!process.env.VF_HOME||!process.env.VF_PORT)throw Error('Set VF_HOME and VF_PORT for an isolated lab session')
const url=fs.readFileSync(process.env.VF_HOME+'/launch.url','utf8')
assert(url.startsWith('http://127.0.0.1:'+process.env.VF_PORT+'/#'))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.setDefaultTimeout(9000)
 const sent=[]
 page.on('request',r=>{if(r.url().endsWith('/api'))sent.push(r.postDataJSON().op)})
 await page.goto(url)
 await page.click('[data-id="spatial"].item')
 await page.waitForFunction(()=>document.querySelector('.project').textContent==='BARROS Spatial')
 const input=page.locator('#command')
 const change='In the development copy, update the playtest heading. Let me know when you’ve verified the change.'
 await input.fill('Pull up ALPINE. Open it in another tab. '+change)
 const opened=page.waitForEvent('popup')
 await input.press('Enter')
 const preview=await opened
 await preview.waitForURL(/^http:\/\/127\.0\.0\.1:/)
 await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Review the instruction for ALPINE'))
 assert.equal(await input.inputValue(),change)
 assert.equal(await page.locator('#send').isEnabled(),true)
 assert(!sent.some(op=>['send','apply','listen','undo'].includes(op)))
 await input.fill('')
 await page.setInputFiles('#attached',{name:'review.txt',mimeType:'text/plain',buffer:Buffer.alloc(16500,65)})
 await page.waitForSelector('#feedback.bad')
 assert.match(await page.locator('#feedback').textContent(),/16 KB/)
 console.log('Project switch, independent tab, draft preservation, no automatic send, attachment rejection passed')
}finally{await browser.close()}
