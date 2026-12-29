import {metrics,csvMetrics} from './metrics'
import {unzipSync,gunzipSync,strFromU8} from 'fflate'
import Papa from 'papaparse'
import FitParser from 'fit-file-parser'
export const R=6371008.8,D=Math.PI/180
export function project(lon,lat){return [R*lon*D,R*Math.asinh(Math.tan(lat*D))]}
export function prepare({parts,name,date,type}){
 let pts=[],len=0
 for(let part of parts){
 let prev
 for(let [lon,lat] of part){
 if(!(Math.abs(lon)<=180&&Math.abs(lat)<85.05)||(lon===0&&lat===0)){prev=null;continue}
 let [x,y]=project(lon,lat)
 let dist=prev?Math.hypot(x-prev.x,y-prev.y)*Math.cos(lat*D):0
 if(prev&&dist<2)continue
 let jump=!prev||dist>3000
 if(!jump)len+=dist
 prev={x,y,jump,d:len};pts.push(prev)
 }}
 if(len>0&&isFinite(+date))return {name,date,type,pts,len}
}
export function demo(){
 let nodes={a:[120.158,30.260],b:[120.151,30.260],c:[120.144,30.255],d:[120.135,30.253],e:[120.132,30.259],f:[120.122,30.255],g:[120.123,30.243],h:[120.126,30.231],i:[120.139,30.228],j:[120.15,30.231],k:[120.159,30.238],l:[120.163,30.248],m:[120.162,30.258],n:[120.158,30.27],o:[120.137,30.274],p:[120.107,30.273],q:[120.094,30.253],r:[120.105,30.248],s:[120.112,30.231],t:[120.106,30.208],u:[120.119,30.19],v:[120.135,30.205],w:[120.15,30.213],x:[120.171,30.222],y:[120.19,30.232],z:[120.202,30.243],A:[120.216,30.258],B:[120.194,30.265],C:[120.176,30.268],E:[120.166,30.288],F:[120.137,30.295],G:[120.099,30.299],H:[120.081,30.287],I:[120.064,30.264],J:[120.066,30.239],K:[120.081,30.222],L:[120.089,30.205],M:[120.143,30.188],N:[120.174,30.203],O:[120.205,30.218],P:[120.228,30.24]}
 let rides=['mabcdefghijklm 西湖初遇','manopqrfedcba 北山街晨光','mlkjihgfedcba 湖畔慢骑','anCBAzyxwv 海塘夜风','efrqKstuvwij 西山寻茶','mnEFGHIqp 北线漫游','fghstLKJI 西溪湿地','klmCBAzyxkl 城市穿行','ihstuvwx 沿江日落','vuMNOPA 钱塘江南岸','ABCEFon 清晨的运河','opHIJKLtu 群山之间','utLKqpo 龙坞折返','nCBAPON 跨江之旅','jklmabcde 西湖晚霞','gfedcbamn 北山夜色'].map((item,i)=>{
 let [seq,name]=item.split(' '),part=[]
 for(let j=1;j<seq.length;j++){
 let [x,y]=nodes[seq[j-1]],[X,Y]=nodes[seq[j]],seed=x*700+y*900
 for(let t=0;t<1;t+=.025){let a=Math.sin(t*Math.PI)*(.06*Math.sin(t*7+seed)+.12*Math.sin(seed)+.014*Math.sin(t*24+seed))
 part.push([x+(X-x)*t+(Y-y)*a,y+(Y-y)*t-(X-x)*a])}}
 part.push(nodes[seq.at(-1)])
 return {...prepare({name,type:'骑行',date:new Date(2026,0,4+i*23,7),parts:[part]}),city:'杭州'}
 })
 let sz=[[120.61,31.33],[120.63,31.33],[120.635,31.31],[120.64,31.29],[120.605,31.287],[120.596,31.305],[120.599,31.33],[120.58,31.344],[120.565,31.32],[120.571,31.295],[120.60,31.27],[120.632,31.275],[120.65,31.30],[120.66,31.32]]
 ;[['01234560','古城晨骑'],['06789560','山塘暮色'],['1234abcd1','环城河畔']].forEach(([route,name],j)=>{
 let part=[]
 for(let i=1;i<route.length;i++){
 let [x,y]=sz[parseInt(route[i-1],16)],[u,v]=sz[parseInt(route[i],16)]
 for(let n=0;n<32;n++){let t=n/32,d=Math.sin(Math.PI*t)*Math.sin(12*t+i)*.0008;part.push([x+(u-x)*t+d,y+(v-y)*t-d])}
 }
 part.push(sz[parseInt(route.at(-1),16)])
 rides.push({...prepare({name,type:'骑行',date:new Date(2026,5,18+j,16),parts:[part]}),city:'苏州'})
 })
 return rides.sort((a,b)=>a.date-b.date).map((a,i)=>({...a,seconds:Math.round(a.len*3.6/(17+i%6)),climb:Math.round(a.len/1000*(a.city==='苏州'?2:5+i%7))}))
}
const kind=s=>/ride|cycl|bik|骑|自行车/i.test(s)?'骑行':/run|跑/i.test(s)?'跑步':/walk|hik|步行|徒步/i.test(s)?'徒步':s||'其他'
export async function read(files,notify){
 let entries=[],meta=new Map(),out=[],failed=0,dups=0,seen=new Set()
 for(let file of files){
 let data=new Uint8Array(await file.arrayBuffer())
 if(/\.zip$/i.test(file.name)){
 let total=0
 let zip=unzipSync(data,{filter:f=>{
 if(!/(^|\/)activities\.csv$|\.(fit|gpx|tcx)(\.gz)?$/i.test(f.name)||/(__MACOSX|^routes\/)/i.test(f.name))return false
 if((total+=f.originalSize)>650e6)throw Error('解压内容超过 650 MB，请解压后分批选择轨迹')
 return true}})
 entries.push(...Object.entries(zip))
 }else entries.push([file.name,data])
 }
 const key=s=>s.split(/[\\/]/).at(-1).toLowerCase().replace(/\.gz$/,'')
 for(let [path,b] of entries)if(/csv$/i.test(path)){
 let rows=Papa.parse(strFromU8(b),{skipEmptyLines:true}).data,headers=rows.shift()||[]
 for(let row of rows){let path=row.find(v=>/\.(fit|gpx|tcx)(\.gz)?$/i.test(v));if(path)meta.set(key(path),{name:row[2],type:row[3],time:row[1],...csvMetrics(headers,row)})}}
 for(let i=0;i<entries.length;i++){
 let [path,b]=entries[i],id=key(path);if(/csv$/i.test(id))continue
 if(i%5===0){notify('正在读取 '+(i+1)+' / '+entries.length);await new Promise(r=>setTimeout(r,1))}
 try{
 if(/\.gz$/i.test(path))b=gunzipSync(b)
 let {name,type,time}=meta.get(id)||{},parts=[],stamp,session,segments=[]
 if(id.endsWith('.fit')){
 let d=await new FitParser({mode:'list'}).parseAsync(b)
 let rec=d.records.filter(r=>Number.isFinite(r.position_long)&&Number.isFinite(r.position_lat))
 session=d.sessions?.[0]
 segments=[rec.map(r=>[r.timestamp,r.enhanced_altitude??r.altitude])]
 parts=[rec.map(r=>[r.position_long,r.position_lat])];stamp=rec[0]?.timestamp||d.sessions?.[0]?.start_time;type||=d.sessions?.[0]?.sport
 }else{
 let doc=new DOMParser().parseFromString(strFromU8(b),'application/xml')
 const all=(el,t)=>Array.from(el.getElementsByTagNameNS('*',t)),get=(el,t)=>all(el,t)[0]?.textContent
 let tcx=id.endsWith('.tcx')
 if(tcx){
 let laps=all(doc,'Lap').map(l=>parseFloat(get(l,'TotalTimeSeconds')))
 if(laps.length&&laps.every(Number.isFinite))session={total_timer_time:laps.reduce((x,y)=>x+y,0)}
 }
 for(let seg of all(doc,tcx?'Track':'trkseg')){
 let points=all(seg,tcx?'Trackpoint':'trkpt')
 segments.push(points.map(p=>[get(p,tcx?'Time':'time'),parseFloat(get(p,tcx?'AltitudeMeters':'ele'))]))
 stamp||=points.length&&get(points[0],tcx?'Time':'time')
 parts.push(points.map(p=>tcx?[parseFloat(get(p,'LongitudeDegrees')),parseFloat(get(p,'LatitudeDegrees'))]:[parseFloat(p.getAttribute('lon')),parseFloat(p.getAttribute('lat'))]))}
 name||=all(doc,'trk')[0]&&get(all(doc,'trk')[0],'name')
 type||=tcx?all(doc,'Activity')[0]?.getAttribute('Sport'):get(doc,'type')
 stamp||=get(doc,'time')||get(doc,'Id')
 }
 let date=new Date(stamp||time||NaN)
 let a=prepare({parts,name:name||id,date,type:kind(type)})
 if(!a)throw Error()
 Object.assign(a,metrics(meta.get(id)||{},session,segments))
 let k=[+date,Math.round(a.pts[0].x),Math.round(a.pts[0].y),Math.round(a.len)].join('/')
 if(seen.has(k)){dups++;continue}seen.add(k);out.push(a)
 }catch{failed++}
 }
 return {out:out.sort((a,b)=>a.date-b.date),failed,dups}
}


