import {R} from './data'
function bounds(a){
 if(a.bounds)return a.bounds
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
 for(let p of a.pts){
 left=Math.min(p.x,left);right=Math.max(p.x,right)
 bottom=Math.min(p.y,bottom);top=Math.max(p.y,top)
 }
 return a.bounds={left,right,top,bottom,x:(left+right)/2,y:(top+bottom)/2}
}
function extent(b){return Math.hypot(b.right-b.left,b.top-b.bottom)/Math.cosh(b.y/R)}
function regular(rows,km){
 let groups=[],trips=[],limit=km*1000
 for(let a of rows){
 let b=bounds(a)
 if(extent(b)>limit*2){trips.push({rows:[a],trip:true});continue}
 let best=null,min=Infinity
 for(let g of groups){
 let d=Math.hypot(g.x-b.x,g.y-b.y)/Math.cosh((g.y+b.y)/(2*R))
 if(d>limit||d>=min)continue
 let combined={left:Math.min(g.left,b.left),right:Math.max(g.right,b.right),bottom:Math.min(g.bottom,b.bottom),top:Math.max(g.top,b.top)}
 if(extent({...combined,y:g.y})>limit*2)continue
 best={g,combined};min=d
 }
 if(best){Object.assign(best.g,best.combined);best.g.rows.push(a)}
 else groups.push({...b,rows:[a]})
 }
 groups.sort((a,b)=>b.rows.length-a.rows.length)
 groups.forEach((g,i)=>{g.title=i?'区域 '+(i+1):'常骑区域'})
 trips.forEach((t,i)=>t.title='独立长线 '+(i+1))
 return groups.concat(trips)
}

function distance(a,b){
 return Math.hypot(a.x-b.x,a.y-b.y)/Math.cosh((a.y+b.y)/(2*R))
}
function union(a,b){
 let top=Math.max(a.top,b.top),bottom=Math.min(a.bottom,b.bottom)
 return {top,bottom,y:(top+bottom)/2,left:Math.min(a.left,b.left),right:Math.max(a.right,b.right)}
}
// Treat a linked series as a single camera, never as a connecting GPS segment.
export function groupByLocation(rows,km=35,auto=true,manual=null){
 if(!rows.length)return []
 for(let a of rows)bounds(a)
 if(!km)return [{title:'全程同图',rows,journey:true}]
 let normal=[],journeys=[],chain=[],span
 let marked=manual?rows.filter(a=>a.date>=manual.start&&a.date<manual.end):[]
 let reserved=new Set(marked)
 if(marked.length)journeys.push({title:'指定行程',rows:marked,journey:true})
 function flush(){
 if(chain.length>1&&extent(span)>km*2000){
 journeys.push({title:'连续长途 '+(journeys.length+1),journey:true,rows:chain})
 }else for(let a of chain)normal.push(a)
 chain=[];span=null
 }
 for(let a of rows){
 if(reserved.has(a)){flush();continue}
 if(!auto||!['骑行','其他','cycling','bike'].includes(a.type)){flush();normal.push(a);continue}
 let last=chain.at(-1)
 if(last&&(a.date-last.date>96*3600000||distance(last.pts.at(-1),a.pts[0])>25000))flush()
 chain.push(a);span=span?union(span,a.bounds):a.bounds
 }
 flush()
 const rest=regular(normal,km)
 let local=rest.filter(g=>!g.trip),single=rest.filter(g=>g.trip)
 return [...local,...journeys.sort((a,b)=>a.rows[0].date-b.rows[0].date),...single]
}
