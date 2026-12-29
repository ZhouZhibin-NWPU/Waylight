import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
let p=await b.newPage({viewport:{width:1200,height:760}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text()))
p.setDefaultTimeout(6000)
await p.goto(pathToFileURL('Waylight.html').href)
await p.screenshot({path:'test.jpg'})
await p.click('#scope');await p.click('#annual');await p.click('#ok')
await p.click('#export')
console.log(await p.locator('#box').innerText())
assert.match(await p.innerText('#filmInfo'),/2 个区域 · 2 次转场 · 19 次/)
await p.selectOption('#extent','local')
assert.match(await p.innerText('#filmInfo'),/16 次/)
await p.selectOption('#extent','all')
if(process.argv[2]){await p.selectOption('#duration','10');await p.selectOption('#ratio',{index:1})}
let download=p.waitForEvent('download',{timeout:60000})
await p.click('#ok')
let d=await download;console.log(d.suggestedFilename());await d.saveAs(process.argv[2]?'vertical.mp4':'year.mp4')
await p.setInputFiles('#files','test.zip')
await p.waitForTimeout(700)
await p.click('#export')
console.log(await p.locator('#box').innerText())
}finally{await b.close()}
