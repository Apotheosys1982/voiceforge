// Operator-invoked browser review. Uses the current local session without printing its credentials.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import assert from 'node:assert/strict'
const home=process.env.VF_HOME || join(homedir(),'Library/Application Support/VoiceForge Standalone')
const url=fs.readFileSync(join(home,'launch.url'),'utf8')
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [width,height] of [[1586,992],[1280,720],[1440,900],[1920,1080],[390,844],[320,780]]){
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(5000)
  await page.goto(url)
  await page.waitForSelector('.item',{state:'attached'})
  await page.evaluate(()=>document.fonts.ready)
  if(width<900)await page.click('#expand')
  await page.locator('#search').fill('ALPINE')
  assert.equal(await page.locator('.item:visible').count(),1)
  await page.fill('#search','')
  if(width<900)await page.click('#collapse')
  await page.waitForTimeout(300)
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  assert(await page.evaluate(()=>document.querySelector('#composer').getBoundingClientRect().bottom<=innerHeight))
  if(width===1586&&process.argv[2])await page.screenshot({path:process.argv[2],quality:92,type:'jpeg'})
  await page.click('#demo')
  assert(await page.isVisible('#record'))
  await page.click('#demo')
  await page.click('#settings')
  assert(await page.isVisible('dialog'))
  await page.close()
  console.log(width,height,'layout, library, settings and demo passed')
 }
} finally {await browser.close()}
