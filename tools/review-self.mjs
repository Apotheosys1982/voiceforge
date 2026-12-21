// Re-run against an isolated development home. No sends, approvals or promotion.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const dir=process.env.VF_HOME,port=process.env.VF_PORT
if(!dir||!port)throw Error('Choose an isolated VF_HOME and VF_PORT')
const url=fs.readFileSync(dir+'/launch.url','utf8')
assert(url.startsWith('http://127.0.0.1:'+port+'/#'))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 try{await p.goto(url)}catch{throw Error('Studio unavailable')}
 await p.click('.item[data-id="voiceforge"]')
 await p.waitForSelector('#stage')
 assert.equal(await p.locator('#clear-search').count(),0)
 const revision=await p.locator('#stage').getAttribute('data-revision')
 const popup=p.waitForEvent('popup')
 await p.click('#launch')
 const q=await popup
 await q.waitForSelector('.candidate #stage')
 assert.notEqual(new URL(q.url()).origin,new URL(url).origin)
 assert(await q.isDisabled('#send'))
 assert(await q.isDisabled('#launch'))
 assert.equal(await q.locator('.item').count(),await p.locator('.item').count())
 const count=await q.locator('.item:visible').count()
 await q.fill('#search','VoiceForge')
 assert.equal(await q.locator('.item:visible').count(),1)
 await q.getByRole('button',{name:'Clear search'}).focus()
 await q.keyboard.press('Enter')
 assert.equal(await q.inputValue('#search'),'')
 assert(await q.locator('#search').evaluate(n=>document.activeElement===n))
 assert.equal(await q.locator('.item:visible').count(),count)
 assert.equal(await p.locator('#stage').getAttribute('data-revision'),revision)
 assert.equal(await p.locator('#clear-search').count(),0)
 console.log('Separate preview, keyboard search, focus, isolation and registry passed')
}finally{await browser.close()}
