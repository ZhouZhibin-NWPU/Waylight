import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
let p=await b.newPage()
p.setDefaultTimeout(4000)
let errors=[]
p.on('pageerror',e=>{errors.push(e);console.error(e)})
for(const [name,width,height] of [['wide',1280,800],['mobile',390,844]]){
await p.setViewportSize({width,height})
await p.goto(pathToFileURL('Waylight.html').href)
await p.waitForTimeout(400)
await p.screenshot({path:name+'.jpg',quality:93})
await p.click('#scope');await p.click('#annual');await p.click('#ok')
await p.click('#review')
await p.screenshot({path:name+'card.jpg',quality:94})
let saved=p.waitForEvent('download')
await p.click('#ok')
await (await saved).saveAs(name+'poster.png')
await p.check('#privateMode')
await p.screenshot({path:name+'hidden.jpg',quality:93})
await p.selectOption('#posterScope',{index:1})
await p.click('#close')
}
assert.equal(errors.length,0)
}finally{await b.close()}
