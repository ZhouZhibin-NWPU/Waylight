import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {R,project} from './data'
const offline=TILES,world=2*Math.PI*R,cache=new Map()
let url
export const surface=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
export async function atlas(v,online,demo,update){
 const {w,h,s,x,y}=v
 let c=surface(w,h),lit=surface(w,h)
 function base(){
 c.fillStyle='#0e1c27';c.fillRect(0,0,w,h)
 let step=10**Math.ceil(Math.log10(50/s))*s
 c.strokeStyle='#68839420';c.lineWidth=1;c.beginPath()
 for(let i=(w/2-x*s)%step;i<w;i+=step){c.moveTo(i,0);c.lineTo(i,h)}
 for(let i=(h/2+y*s)%step;i<h;i+=step){c.moveTo(0,i);c.lineTo(w,i)}
 c.stroke()
 }
 base()
 if(!online&&!demo){update(c.canvas);return}
 let z=demo?(v.overview?8:12):Math.max(0,Math.min(14,Math.round(Math.log2(s*world/480)))),n=2**z,size=world/n*s
 let left=w/2-(world/2+x)*s,top=h/2-(world/2-y)*s
 let jobs=[],miss=0
 try{
 if(!demo&&!url)url=(await (await fetch('https://tiles.openfreemap.org/planet',{signal:AbortSignal.timeout(9000)})).json()).tiles[0]
 for(let i=Math.max(0,Math.floor(-left/size));i<Math.min(n,(w-left)/size);i++)
 for(let j=Math.max(0,Math.floor(-top/size));j<Math.min(n,(h-top)/size);j++){
 if(jobs.length>90)continue
 jobs.push((async()=>{
 let id=i+'-'+j,k=(demo?'local':z)+':'+id
 try{
 if(!cache.has(k)){
 let bytes
 if(demo){if(!offline[id])return;bytes=Uint8Array.from(atob(offline[id]),a=>a.charCodeAt(0))}
 else {let res=await fetch(url.replace('{z}',z).replace('{x}',i).replace('{y}',j),{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error();bytes=new Uint8Array(await res.arrayBuffer())}
 if(cache.size>100)cache.delete(cache.keys().next().value)
 cache.set(k,new VectorTile(new PbfReader(bytes)).layers)
 }
 paint(c,cache.get(k),left+i*size,top+j*size,size)
 }catch{miss++}
 })())
 }
 await Promise.all(jobs)
 }catch{miss++}
 if(demo&&!v.overview){
 for(let [lon,lat,name] of [[120.618,31.31,'姑 苏 区'],[120.58,31.34,'虎 丘'],[120.65,31.28,'吴 中 区'],[120.143,30.244,'西  湖'],[120.188,30.254,'上 城 区'],[120.107,30.237,'龙  井'],[120.21,30.209,'滨 江 区'],[120.17,30.296,'拱 墅 区'],[120.075,30.281,'西 溪 湿 地'],[120.121,30.312,'西 湖 区'],[120.166,30.195,'钱 塘 江'],[120.097,30.259,'灵 隐 寺']]){
 let [X,Y]=project(lon,lat)
 c.textAlign='center';c.font='bold '+Math.max(12,w/115)+'px Microsoft YaHei'
 c.fillStyle='#b9d5dc';c.fillText(name,(X-x)*s+w/2,(y-Y)*s+h/2)
 }}
 update(c.canvas,miss)
}
function paint(c,l,x,y,size){
 c.save();c.translate(x,y);c.beginPath();c.rect(-.3,-.3,size+.6,size+.6);c.clip()
 for(let layer of ['landcover','water','waterway','transportation']){
 let data=l[layer];if(!data)continue
 let paths={}
 for(let i=0;i<data.length;i++){
 let f=data.feature(i),k=f.properties.class,scale=size/f.extent
 let cat=layer=='transportation'?(/motorway|trunk|primary/.test(k)?'big':/secondary|tertiary/.test(k)?'mid':'road'):layer
 let p=paths[cat]??=new Path2D()
 for(let line of f.loadGeometry()){
 p.moveTo(line[0].x*scale,line[0].y*scale)
 for(let a of line)p.lineTo(a.x*scale,a.y*scale)
 }}
 for(let [k,color,width] of [['landcover','#183231',0],['water','#16405a',0],['waterway','#1d4860',1.6],['road','#3e5662',.85],['mid','#54707b',1.45],['big','#71848b',2.1]]){
 if(!paths[k])continue
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(paths[k])}
 else{c.fillStyle=color;c.fill(paths[k])}
 }}
 c.restore()
}
