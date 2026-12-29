import {chromium} from 'playwright-core'
import {pathToFileURL} from 'url'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
let p=await b.newPage({viewport:{width:1200,height:760}})
p.on('pageerror',console.log)
await p.goto(pathToFileURL('Waylight.html').href)
await p.waitForTimeout(550)
await p.screenshot({path:'test.jpg'})
console.log(await p.locator('body').innerText())
if(process.argv[2]){
await p.click('#export')
await p.selectOption('#duration','10')
let download=p.waitForEvent('download',{timeout:40000})
await p.click('#ok')
let d=await download;console.log(d.suggestedFilename());await d.saveAs('example.'+d.suggestedFilename().split('.').pop())
await p.setInputFiles('#files','test.zip')
await p.waitForTimeout(700)
console.log(await p.locator('body').innerText())
}
}finally{await b.close()}
