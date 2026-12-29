import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
let p=await b.newPage({viewport:{width:1200,height:760}})
p.setDefaultTimeout(4000)
p.on('pageerror',console.log)
await p.goto(pathToFileURL('Waylight.html').href)
function gpx(x,n,y,id){
 let points=Array.from({length:n},(_,i)=>'<trkpt lat="30" lon="'+(x+i*.01)+'"><time>'+y+'-02-0'+id+'T00:00:00Z</time></trkpt>').join('')
 return {name:id+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx><trk><name>路线'+id+'</name><trkseg>'+points+'</trkseg></trk></gpx>')}
}
await p.setInputFiles('#files',[gpx(120,10,2026,1),gpx(120.12,10,2026,2),gpx(114,10,2026,3),gpx(120,130,2026,4),gpx(114,5,2025,5)])
await p.click('#region')
await p.click('#annual')
assert.equal(await p.inputValue('#from'),'2026-01-01')
assert.equal(await p.locator('#group option').count(),3)
console.log(await p.locator('#box').innerText())
await p.screenshot({path:'groups.jpg'})
await p.selectOption('#group','2');await p.click('#ok')
assert.equal(await p.locator('#name').innerText(),'路线4')
await p.click('#region');await p.selectOption('#year','2025');await p.click('#ok')
assert.equal(await p.locator('#name').innerText(),'路线5')
console.log('region and year OK')
}finally{await b.close()}
