export function number(v){
 if(typeof v==='string'&&v.trim().includes(':')){
 let n=v.trim().split(':').map(Number)
 if(n.length===2||n.length===3)v=n.reduce((a,b)=>a*60+b,0)
 }
 return v!=null&&String(v).trim()!==''&&Number.isFinite(+v)&&+v>=0?+v:null
}
export function csvMetrics(headers,row){
 function get(re){
 for(let i=0;i<headers.length;i++)if(re.test(headers[i].trim())&&number(row[i])!==null)return number(row[i])
 }
 return {seconds:get(/^(moving time|移动时间|运动时间|骑行时间)$/i),elapsed:get(/^(elapsed time|经过时间|总用时|总时间)$/i),climb:get(/^(elevation gain|累计爬升|海拔增益|总爬升|爬升海拔|爬升)$/i)}
}
export function metrics(meta,session,segments){
 let seconds=meta.seconds||number(session?.total_moving_time)||number(session?.total_timer_time)
 let climb=meta.climb??number(session?.total_ascent)
 let estimatedTime=!seconds,estimatedClimb=climb==null
 if(!seconds)seconds=meta.elapsed||number(session?.total_elapsed_time)
 let elapsed=0,gain=0,hasElev=false
 for(let points of segments){
 let first,last,ref
 for(let [time,z] of points){
 let t=time?+new Date(time):NaN
 if(Number.isFinite(t)){first??=t;last=t}
 if(!Number.isFinite(z))continue
 if(ref!=null){
 hasElev=true
 if(Math.abs(z-ref)<3)continue
 gain+=Math.max(0,z-ref)
 }
 ref=z
 }
 if(last>first)elapsed+=(last-first)/1000
 }
 return {seconds:seconds||elapsed||null,climb:climb??(hasElev?gain:null),estimatedTime,estimatedClimb}
}
export function totals(rows){
 const sum=key=>rows.reduce((n,a)=>n+(a[key]??0),0)
 let time=rows.filter(a=>a.seconds>0),up=rows.filter(a=>a.climb!=null)
 let n=Math.round(sum('seconds')),hours=Math.floor(n/3600),mins=Math.floor(n/60)%60,sec=n%60
 let flags=[]
 function flag(arr,key,label){
 if(!arr.length)flags.push(label+'无数据')
 else{
 if(arr.length<rows.length)flags.push(label+'覆盖 '+arr.length+'/'+rows.length+' 次')
 if(arr.some(a=>a[key]))flags.push(label+(key==='estimatedTime'?'含经过时间':'含估算'))
 }
 }
 flag(time,'estimatedTime','时长');flag(up,'estimatedClimb','爬升')
 return {seconds:n,climb:up.length?Math.round(sum('climb')):null,meters:sum('len'),days:new Set(rows.map(a=>a.date.toDateString())).size,
 clock:n?[hours,mins,sec].map(t=>String(t).padStart(2,'0')).join(':'):'—',
 longest:rows.reduce((n,a)=>Math.max(n,a.len),0),note:flags.join('  ·  '),
 timeCount:time.length,climbCount:up.length}
}
