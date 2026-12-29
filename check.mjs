import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
let p=await b.newPage({viewport:{width:1200,height:760}})
p.on('pageerror',console.log)
await p.goto(pathToFileURL('Waylight.html').href)
let seek=async x=>p.evaluate(x=>{let e=document.querySelector('#seek');e.value=x;e.dispatchEvent(new Event('input'));return [document.querySelector('#km').textContent,document.querySelector('#area').textContent]},x)
let a=await seek(5),end=await seek(16)
assert.deepEqual(a,await seek(5))
assert.equal((await seek(0))[0],'0.0')
console.log(a,end)
await p.setInputFiles('#files','test.zip')
await p.waitForTimeout(500)
await p.click('#scope');await p.selectOption('#kind','骑行');await p.click('#ok')
assert.equal(await p.locator('#seek').getAttribute('max'),'2')
console.log(await seek(2))
await p.click('#scope');await p.click('#month');await p.click('#ok')
assert.equal(await p.locator('#seek').getAttribute('max'),'1')
console.log('30 days',await seek(1))
}finally{await b.close()}
