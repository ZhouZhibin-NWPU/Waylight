import {demo,read,R} from './data'
import {atlas,surface} from './atlas'
const $=id=>document.getElementById(id),el=document.querySelector.bind(document)
const icons={chart:'M4 19h16M6 15V9m6 6V4m6 11v-4',up:'M12 16V3m-6 6 6-6 6 6M3 15v5h18v-5',video:'M3 5h12v14H3zM15 10l6-4v12l-6-4',prev:'M5 5v14m14-14L8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8h7l-4 8-4-11H6m13 11L15 4h3',date:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',down:'M6 9l6 6 6-6'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+icons[k]+'" '+(k=='play'?'style="fill:currentColor"':'')+'/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
let map=$('map'),ctx=map.getContext('2d'),box=$('box'),sample=true,online=false,all=demo(),list,pos=0,v={},bg,version=0,playing=false,last,record=false,ready,timer,mode='',frame
const pad=n=>String(n).padStart(2,'0'),day=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-'),fmt=d=>day(d).replaceAll('-','.'),dist=m=>(m/1000).toFixed(1)
function toast(msg,ms=4500){clearTimeout(timer);$('notice').hidden=!msg;$('notice').textContent=msg;if(ms)timer=setTimeout(()=>toast('',0),ms)}
const revealMeters=500, cells=revealMeters/100
// Latitude rows use their own east-west scale to de-duplicate across cities.
function coverage(rows,field){
 const seen=new Set(),tiles=new Set()
 for(let a of rows){
 let prev
 for(let p of a.pts){
 let steps=p.jump?0:Math.ceil((p.d-prev.d)/50)
 for(let j=0;j<=steps;j++){
 let t=steps?j/steps:1,x=(1-t)*(prev||p).x+t*p.x,y=(1-t)*(prev||p).y+t*p.y
 let row=Math.round(R*Math.atan(Math.sinh(y/R))/100)
 let col=Math.round(x*Math.cos(row*100/R)/100),k=row*1000000+col
 if(seen.has(k))continue
 seen.add(k)
 for(let i=-cells;i<=cells;i++){
 let base=(row+i)*1000000+Math.round(x*Math.cos((row+i)*100/R)/100)
 let n=Math.floor(Math.sqrt(cells*cells-i*i))
 for(let h=-n;h<=n;h++)tiles.add(base+h)
 }
 }
 p[field]=tiles.size/100;prev=p
 }}
 return tiles.size/100
}
function setup(rows,start){
 pause();list=rows;pos=start;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,total=0
 for(let a of rows){
 a.before=total;total+=a.len
 for(let {x,y} of a.pts){minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY)}
 }
 v={cx:(maxX+minX)/2,cy:(maxY+minY)/2,dx:maxX-minX,dy:maxY-minY}
 v.cos=1/Math.cosh(v.cy/R)
 coverage(rows,'area')
 $('tag').hidden=!sample;$('credit').hidden=!sample&&!online;$('online').classList.toggle('active',online||sample)
 $('region').hidden=groups.length<2&&!groups[selected].journey&&!selection.excluded.size
 $('region').textContent=(groups[selected].journey?groups[selected].title:rows[0].city||groups[selected].title)+' · '+rows.length+' 次  /  共 '+groups.length+' 组'+(selection.excluded.size?' · 已排除 '+selection.excluded.size+' 次':'')+'  ⌄'
 $('seek').max=rows.length
 $('first').textContent=fmt(rows[0].date);$('last').textContent=fmt(rows.at(-1).date)
 $('scope').innerHTML=icon('date')+(mode||$('first').textContent+' – '+$('last').textContent)+icon('down')
 let bars=$('wave');bars.replaceChildren()
 let step=Math.ceil(rows.length/120),lengths=[]
 for(let i=0;i<rows.length;i+=step)lengths.push(rows.slice(i,i+step).reduce((total,a)=>total+a.len,0))
 let peak=Math.max(...lengths)
 lengths.forEach((n,i)=>{let b=document.createElement('b');b.style.height=(15+n/peak*85)+'%';b.dataset.start=i*step;b.dataset.end=Math.min(rows.length,(i+1)*step);bars.append(b)})
 resize()
}
function resize(){
 if(record)return
 let r=Math.min(2,devicePixelRatio)
 map.width=Math.round(innerWidth*r);map.height=Math.round(innerHeight*r)
 Object.assign(v,{w:map.width,h:map.height,r});fit()
}
function fit(){
 let {w,h,cx,cy,dx,dy,r}=v,mobile=w/r<760
 let s=Math.min(w*(mobile?.73:.62)/Math.max(dx,500),Math.max(.3*h,h-(mobile?400:305)*r)/Math.max(dy,500))
 Object.assign(v,{s,x:cx-(mobile?-w*.033:w*.082)/s,y:cy+(mobile?65:-26)*r/s});reload()
}
function reload(){
 let id=++version;bg=null;frame=null;render()
 ready=atlas({...v},online,sample, (img,miss)=>{if(id!==version)return;bg=img;render();if(miss)toast('部分底图未载入，轨迹仍可回放')})
}
function drawTrack(c,a,limit,v,field){
 let prev,tip
 for(let p of a.pts){
 let x=(p.x-v.x)*v.s+v.w/2,y=(v.y-p.y)*v.s+v.h/2
 if(prev&&p.d>limit){
 let f=(limit-prev.d)/(p.d-prev.d)
 tip={x:tip.x+(x-tip.x)*f,y:tip.y+(y-tip.y)*f,area:prev[field]+(p[field]-prev[field])*f}
 c.lineTo(tip.x,tip.y);break
 }
 if(p.jump)c.moveTo(x,y);else c.lineTo(x,y)
 tip={x,y,area:p[field]};prev=p
 }
 return tip
}
function trail(c,width,color,blur=0){c.lineWidth=width;c.strokeStyle=color;c.shadowColor='#ff8318';c.shadowBlur=blur;c.lineCap=c.lineJoin='round';c.stroke();c.shadowBlur=0}
function render(scene){
 return paintFrame(scene||{v,list,pos,bg,ctx,frame},!!scene)
}
function paintFrame(scene,film){
 let {v,list,pos,bg,ctx,frame:cached}=scene,field=film?'filmArea':'area'

 const {w,h,r,s}=v
 let i=scene.index??Math.max(0,Math.ceil(pos)-1),a=list[i],m=(pos-i)*a.len
 if(cached?.i!==i){
 let fog=surface(w,h),ink=surface(w,h)
 fog.beginPath();ink.beginPath()
 for(let j=0;j<i;j++){drawTrack(fog,list[j],Infinity,v,field);drawTrack(ink,list[j],Infinity,v,field)}
 let radius=Math.max(13*r,revealMeters*s/v.cos)
 trail(fog,radius*1.45,'white')
 trail(ink,4*r,'#f9792066',10*r);trail(ink,2*r,'#ffb050',3*r)
 cached={fog,ink,i,radius,tmp:surface(w,h),mask:surface(w,h)}
 }
 if(film)scene.frame=cached;else frame=cached
 let {fog,ink,radius,tmp:c,mask}=cached
 // Blur the union, so repeated paths do not introduce bright seams.
 mask.clearRect(0,0,w,h);mask.drawImage(fog.canvas,0,0);mask.beginPath()
 let tip=drawTrack(mask,a,m,v,field)
 if(m>0)trail(mask,radius*1.45,'white')
 c.clearRect(0,0,w,h)
 c.filter='blur('+Math.min(160,radius*.59)+'px)'
 c.drawImage(mask.canvas,0,0)
 c.filter='none'
 c.globalCompositeOperation='source-in'
 if(bg&&(sample||online))c.drawImage(bg,0,0,w,h)
 else{c.fillStyle='#245057';c.fillRect(0,0,w,h)}
 c.globalCompositeOperation='source-atop';c.fillStyle='#68e1cb47';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
 let g=ctx;g.fillStyle='#040a10';g.fillRect(0,0,w,h)
 if(bg){g.globalAlpha=(sample||online) ? .27 : .53;g.drawImage(bg,0,0,w,h);g.globalAlpha=1}
 // Darken unexplored terrain only. Keep the light anchored to the first GPS fix.
 let start=list[0].pts[0]
 g.save()
 g.translate(w/2+(start.x-v.x)*s,h/2+(v.y-start.y)*s)
 g.scale(w*.55,h*.58)
 let night=g.createRadialGradient(0,0,0,0,0,1)
 for(let [offset,alpha] of [[0,.05],[.23,.24],[.5,.64],[.78,.93],[1,1]])night.addColorStop(offset,'rgba(0,0,0,'+alpha+')')
 g.fillStyle=night
 g.fillRect((v.x-start.x)*s/(w*.55)-1,(start.y-v.y)*s/(h*.58)-1,2,2)
 g.restore()
 g.drawImage(c.canvas,0,0);g.drawImage(ink.canvas,0,0)
 if(m>0){g.beginPath();drawTrack(g,a,m,v,field);trail(g,5*r,'#ff7621',14*r);trail(g,2.7*r,'#fff2bb',4*r)}
 if(m>0){
 let span=Math.min(1600,90*r/s*v.cos),steps=12
 for(let n=0;n<steps;n++){
 let d0=m-span*(1-n/steps),d1=m-span*(1-(n+1)/steps)
 if(d1<=0)continue
 let lo=0,hi=a.pts.length-1
 while(lo<hi){let j=(lo+hi)>>1;if(a.pts[j].d<d0)lo=j+1;else hi=j}
 g.beginPath()
 for(let k=Math.max(1,lo);k<a.pts.length;k++){
 let p=a.pts[k],prev=a.pts[k-1]
 if(prev.d>d1)break
 if(p.jump||p.d<=prev.d)continue
 let point=d=>{let f=Math.min(1,Math.max(0,(d-prev.d)/(p.d-prev.d)));return [(prev.x+(p.x-prev.x)*f-v.x)*s+w/2,(v.y-prev.y-(p.y-prev.y)*f)*s+h/2]}
 g.moveTo(...point(d0));g.lineTo(...point(d1))
 }
 trail(g,(3+2*n/steps)*r,'rgba(255,248,202,'+(.7*n/steps)+')',5*r)
 }}
 let pulse=(pos*3)%1
 g.beginPath();g.arc(tip.x,tip.y,(11+16*pulse)*r,0,Math.PI*2)
 g.lineWidth=1.3*r;g.strokeStyle='rgba(255,182,98,'+(.62*(1-pulse))+')';g.stroke()
 for(let [size,color] of [[17,'#ff96263a'],[9,'#ff9423'],[5,'#fff']]){
 g.beginPath();g.arc(tip.x,tip.y,size*r,0,Math.PI*2);g.fillStyle=color;g.fill()
 }
 let km=dist(a.before+m),area=(pos?tip.area:0).toFixed(1)
 if(film)return {area}
 function shade(x,y,X,Y){let gr=g.createLinearGradient(x,y,X,Y);gr.addColorStop(0,'#000000ef');gr.addColorStop(1,'#00000000');g.fillStyle=gr;g.fillRect(0,0,w,h)}
 if(w/r>=760)shade(0,0,w*.35,0);else shade(0,0,0,275*r)
 shade(0,h,0,h-225*r)
 $('km').textContent=km;$('area').innerHTML=area+'<span>km²</span>';$('count').innerHTML=Math.ceil(pos)+'<span> / '+list.length+'</span>'
 $('index').textContent=pad(i+1)+' / '+pad(list.length);$('detail').textContent=fmt(a.date)+'   ·   '+dist(a.len)+' km'
 $('name').textContent=a.name;$('seek').value=pos;el('.bar').style.setProperty('--p',pos/list.length*100+'%')
 for(let bar of $('wave').children){let state=pos>=+bar.dataset.end?'past':pos>+bar.dataset.start?'now':'';if(bar.className!==state)bar.className=state}
 let secs=Math.round(a.seconds||0)
 $('more').textContent=[secs?(a.estimatedTime?'用时约 ':'用时 ')+[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(pad).join(':'):'',a.climb!=null?'爬升 '+(a.estimatedClimb?'约 ':'')+Math.round(a.climb)+' m':''].filter(Boolean).join('　·　')
 let goal=110*r*v.cos/s,order=10**Math.floor(Math.log10(goal)),meters=order*([5,2,1].find(n=>order*n<=goal)||1)
 $('scale').style.width=(meters*s/v.cos/r)+'px';$('scale').textContent=meters>=1000?(meters/1000)+' km':meters+' m'
}
function pause(){playing=false;cancelAnimationFrame(last);$('play').innerHTML=icon('play')}
function toggle(){
 if(playing)return pause()
 if(pos>=list.length)pos=0
 playing=true;$('play').innerHTML=icon('pause')
 let t=performance.now()
 function tick(now){pos=Math.min(list.length,pos+Math.max(0,Math.min(120,now-t))*parseFloat($('speed').value)/3500);t=now;render()
 if(pos>=list.length)pause();else last=requestAnimationFrame(tick)}
 last=requestAnimationFrame(tick)
}
function seek(p){pause();pos=Math.max(0,Math.min(list.length,p));render()}
$('play').onclick=toggle;$('seek').oninput=e=>seek(+e.target.value)
$('prev').onclick=()=>seek(Math.ceil(pos)-1);$('next').onclick=()=>seek(Math.floor(pos)+1)
window.onkeydown=e=>{if(record||box.open||/INPUT|SELECT|BUTTON/.test(e.target.tagName))return
 if(e.code=='Space'){e.preventDefault();toggle()}if(e.key=='ArrowLeft')$('prev').click();if(e.key=='ArrowRight')$('next').click()}
function zoom(k,X=0,Y=0){
 let s=Math.max(.00002,Math.min(8,v.s*k))
 v.x+=X*(1/v.s-1/s);v.y-=Y*(1/v.s-1/s);v.s=s;reload()
}
$('plus').onclick=()=>zoom(1.4);$('minus').onclick=()=>zoom(1/1.4);$('fit').onclick=fit
let drag
map.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25,e.clientX*v.r-v.w/2,e.clientY*v.r-v.h/2)}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
map.onpointermove=e=>{if(!drag)return;map.style.transform='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)'}
map.onpointerup=e=>{if(!drag)return;map.style.transform='';v.x-=(e.clientX-drag[0])*v.r/v.s;v.y+=(e.clientY-drag[1])*v.r/v.s;drag=null;reload()}
map.onpointercancel=()=>{map.style.transform='';drag=null}
window.onresize=resize
function dialog(title,html,action,fn){
 pause();box.innerHTML='<h2>'+title+'</h2>'+html+'<div class="row"><button id="close">关闭</button>'+(action?'<button id="ok" class="primary">'+action+'</button>':'')+'</div>'
 $('close').onclick=()=>box.close()
 if(action)$('ok').onclick=fn
 if(!box.open)box.showModal()
}
import {groupByLocation,combine,DEFAULT_KM} from './regions'
let selection,groups,selected
function resetFilters(){
 selection={from:day(all[0].date),to:day(all.at(-1).date),kind:'',km:DEFAULT_KM,excluded:new Set(),join:[],year:'',auto:true,start:'',end:''}
 groups=groupByLocation(all,DEFAULT_KM);selected=0;mode=''
}
function matches(f){
 return all.filter(a=>day(a.date)>=f.from&&day(a.date)<=f.to&&(!f.kind||a.type===f.kind))
}
function showGroup(index){
 selected=index
 let {from,to,kind,year}=selection
 mode=(kind?kind+' · ':'')+(year?year+' 年度总结':from.slice(2)+' – '+to.slice(2))
 setup(groups[index].rows,0);toggle()
}
$('region').onclick=()=>$('scope').click()
$('scope').onclick=()=>{
 let f={...selection,excluded:new Set(selection.excluded)},available=groups
 dialog('选择回放范围',`
 <div id="ranges" class="row"><button id="full">全部</button><button id="month">近 30 天</button><button id="season">近 90 天</button><button id="annual">一年总结</button></div>
 <div class="row">自然年 <select id="year"></select><button id="rolling">近 365 天</button></div>
 <div class="muted">近 N 天从最后一次运动往前算，按本地日期筛选。</div>
 <div class="row" id="dates"><input id="from" type="date">至<input id="to" type="date"></div>
 <div class="row">运动类型<select id="kind"><option value="">全部运动</option></select></div>
 <div class="row">区域合并距离<select id="kmLimit"><option value="15">15 公里</option><option value="35">35 公里</option><option value="60">60 公里</option><option value="100">100 公里 · 同城推荐</option><option value="150">150 公里 · 大城市</option><option value="300">300 公里 · 环岛</option><option value="500">500 公里 · 长途</option><option value="0">全部同图 · 不转场</option></select></div>
 <div id="tripOptions">
 <label class="row"><input type="checkbox" id="autoTrip">自动合并连续长途</label>
 <div class="muted">相邻骑行出发间隔不超过 96 小时，前一站终点到下一站起点不超过 25 公里。长途地图会自动扩大。</div>
 <details id="manualTrip"><summary>指定一段行程始终同图</summary>
 <div class="row" id="tripDates"><input type="date" aria-label="行程开始" id="tripStart">至<input type="date" aria-label="行程结束" id="tripEnd"></div>
 <div class="row"><small>仅合并所选日期内的活动，其他区域照常转场。</small><button id="clearTrip">清除</button></div></details></div>
 <details id="omitBox"><summary id="omitLabel">排除区域或活动</summary>
 <div class="muted">勾选要排除的区域，或展开明细只排除某次骑行。地图、统计、海报和视频都会跳过勾选的记录。</div>
 <div id="omitList"></div>
 <div class="row"><small>本次导入内生效，刷新或重新导入后重置。</small><button id="restoreAll">全部恢复</button></div>
 </details>
 <details id="joinBox" hidden><summary id="joinLabel">合并同城区域</summary>
 <small>勾选同城的两组或更多组，其他城市照常转场。更改上方筛选条件会重置勾选。</small>
 <div id="joinList"></div></details>
 <select aria-label="回放区域" id="group"></select>

 <div id="warn"></div>`,'应用',()=>{
 if(!available.length)return
 selection=f;groups=available;box.close();showGroup(+$('group').value)
 })
 for(let t of new Set(all.map(a=>a.type)))$('kind').add(new Option(t,t))
 for(let y of new Set([...all].reverse().map(a=>a.date.getFullYear())))$('year').add(new Option(y+' 年',y))
 if(f.year)$('year').value=f.year
 $('kind').value=f.kind;$('kmLimit').value=f.km
 $('autoTrip').checked=f.auto;$('tripStart').value=f.start;$('tripEnd').value=f.end;$('manualTrip').open=!!f.start
 $('tripStart').onchange=$('tripEnd').onchange=()=>{f.start=$('tripStart').value;f.end=$('tripEnd').value;refresh()}
 $('autoTrip').onchange=()=>{f.auto=$('autoTrip').checked;refresh()}
 $('clearTrip').onclick=()=>{f.start=f.end=$('tripStart').value=$('tripEnd').value='';refresh()}
 function summary(){
 let g=available[+$('group').value],rows=available.flatMap(g=>g.rows)
 let total=rows=>dist(rows.reduce((n,a)=>n+a.len,0))
 $('warn').textContent=g?'共 '+rows.length+' 次 · '+total(rows)+' km　当前地图 '+g.rows.length+' 次 · '+total(g.rows)+' km':'这个范围没有可用轨迹'
 if(g){
 let groupID=new Map()
 available.forEach((g,i)=>g.rows.forEach(a=>groupID.set(a,i)))
 let ordered=rows.sort((a,b)=>a.date-b.date)
 let changes=ordered.filter((a,i)=>i&&groupID.get(a)!==groupID.get(ordered[i-1])).length
 $('warn').textContent+=' · 全部区域转场 '+changes+' 次'
 if(f.km&&f.start&&!available.some(g=>g.title==='指定行程'))$('warn').textContent+='（指定行程未命中筛选范围）'
 }
 $('ok').disabled=!g
 }
 function refresh(index=0,restore=false){
 if(!restore)f.join=[]
 $("joinBox").hidden=true; $("omitBox").hidden=true
 $('from').value=f.from;$('to').value=f.to
 $('annual').classList.toggle('primary',!!f.year)
 $('tripOptions').hidden=!f.km
 let manual=null,filtered=matches(f)
 if(f.km&&(f.start||f.end)){
 let start=new Date(f.start+'T00:00:00'),end=new Date(f.end+'T00:00:00')
 end.setDate(end.getDate()+1)
 if(!(start<end)){
 available=[];$('group').replaceChildren();$('ok').disabled=true;$('warn').textContent='请填写完整的行程起止日期，或点击清除';return
 }
 manual={start,end}
 }
 const raw=groupByLocation(filtered,f.km,f.auto,manual)
 $('omitBox').hidden=false
 $('omitList').replaceChildren()
 const updateChecks=[]
 function omit(rows,checked){
 const old=available[+$('group').value]
 for(const a of rows){if(checked)f.excluded.add(a);else f.excluded.delete(a)}
 regroup(0,old?.rows.find(a=>!f.excluded.has(a)))
 }
 $('restoreAll').onclick=()=>omit([...f.excluded],false)
 for(const g of raw){
 const wrap=document.createElement('div'),head=document.createElement('label'),cb=document.createElement('input')
 const title=g.journey?g.title:g.rows[0].city||g.title
 cb.type='checkbox';cb.className='omitGroup';cb.onchange=()=>omit(g.rows,cb.checked)
 const amount=document.createElement('small')
 head.append(cb,document.createTextNode(title+' · '+g.rows.length+' 次'),amount)
 const detail=document.createElement('details'),toggle=document.createElement('summary')
 toggle.textContent=fmt(g.rows[0].date)+' · '+g.rows[0].name+'  /  明细'
 detail.append(toggle)
 const items=[]
 detail.ontoggle=()=>{
 if(!detail.open||items.length)return
 for(const a of g.rows){
 let row=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox';input.checked=f.excluded.has(a);input.onchange=()=>omit([a],input.checked)
 row.append(input,document.createTextNode(fmt(a.date)+' · '+a.name+' · '+dist(a.len)+' km'))
 detail.append(row);items.push([a,input])
 }
 }
 updateChecks.push(()=>{
 const count=g.rows.filter(a=>f.excluded.has(a)).length
 cb.checked=count===g.rows.length;cb.indeterminate=count>0&&!cb.checked
 amount.textContent=count?'已排除 '+count+' 次':dist(g.rows.reduce((sum,a)=>sum+a.len,0))+' km'
 for(const [a,input] of items)input.checked=f.excluded.has(a)
 })
 wrap.append(head,detail);$('omitList').append(wrap)
 }

 $('joinBox').hidden=raw.length<2
 if(restore&&f.join.length)$('joinBox').open=true
 $('joinList').replaceChildren()
 raw.forEach((g,i)=>{
 let label=document.createElement('label'),cb=document.createElement('input')
 cb.type='checkbox';cb.checked=f.join.includes(i);cb.value=i
 let a=g.rows[0]
 label.append(cb,document.createTextNode((g.journey?g.title:a.city||g.title)+' · '+g.rows.length+' 次 · '+fmt(a.date)+' '+a.name))
 $('joinList').append(label)
 })
 function regroup(idx,anchor){
 // Keep the original indices stable for merge choices. Exclusion belongs
 // to the activity itself, even if later filters change the group order.
 const kept=raw.map(g=>({...g,rows:g.rows.filter(a=>!f.excluded.has(a))}))
 const join=f.join.filter(i=>kept[i]?.rows.length)
 available=combine(kept,join).filter(g=>g.rows.length)
 if(anchor)idx=Math.max(0,available.findIndex(g=>g.rows.includes(anchor)))
 for(const update of updateChecks)update()
 $('omitLabel').textContent='排除区域或活动'+(f.excluded.size?' · 已排除 '+f.excluded.size+' 次':'')
 $('restoreAll').disabled=!f.excluded.size
 $('joinBox').hidden=available.length<2&&join.length<2
 for(const cb of $('joinList').querySelectorAll('input')){
 cb.disabled=!kept[+cb.value].rows.length
 cb.parentElement.hidden=cb.disabled
 }

 $('joinLabel').textContent='合并同城区域'+(join.length>=2?' · 已合并 '+join.length+' 组':'')

 $('group').replaceChildren()
 available.forEach((g,i)=>{
 let a=g.rows[0]
 $('group').add(new Option((g.journey?g.title:a.city||g.title)+' · '+g.rows.length+' 次 · '+fmt(a.date)+' '+a.name,i))
 })
 $('group').selectedIndex=available.length?Math.min(idx,available.length-1):-1;summary()
 if(!available.length&&filtered.length)$('warn').textContent='当前范围的活动已全部排除。请至少保留一条，或选择「全部恢复」。'
 }
 $('joinList').onchange=()=>{
 f.join=Array.from($('joinList').querySelectorAll('input:checked'),el=>+el.value)
 regroup(0)
 }
 regroup(index)
 }
 $('group').onchange=summary
 $('kind').onchange=()=>{f.kind=$('kind').value;refresh()}
 $('kmLimit').onchange=()=>{f.km=+$('kmLimit').value;refresh()}
 $('annual').onclick=$('year').onchange=()=>{f.year=$('year').value;f.from=f.year+'-01-01';f.to=f.year+'-12-31';refresh()}
 $('from').onchange=$('to').onchange=()=>{f.from=$('from').value;f.to=$('to').value;f.year='';refresh()}
 for(let [id,n] of [['full',0],['month',30],['season',90],['rolling',365]])$(id).onclick=()=>{
 let d=new Date(all.at(-1).date);f.to=day(d);d.setDate(d.getDate()-n+1);f.from=day(n?d:all[0].date);f.year='';refresh()
 }
 refresh(selected,true)
}

$('online').onclick=()=>{
 if(sample)return toast('示例使用内置杭州、苏州地图，无需联网')
 if(online){online=false;$('online').classList.remove('active');$('credit').hidden=true;return reload()}
 dialog('开启街道底图？','地图服务 OpenFreeMap 将收到你的 IP 和当前视野的瓦片请求，可推测大致位置。原始文件留在本机。再次点击图层按钮可关闭。','开启底图',()=>{box.close();online=true;$('online').classList.add('active');$('credit').hidden=false;reload()})
}
$('help').onclick=()=>dialog('如何探索','<p>按空格播放，拖动时间轴回看。滚轮缩放，拖动地图平移。点击日期可筛选运动，也可展开「排除区域或活动」隐藏骑行台记录。</p><p>暖色线条记录历史，亮点标记当前位置。探索面积用约 100 米网格估算路线两侧 500 米内的并集。缩小时会加宽光晕。</p>里程取自 GPS 折线。示例为虚构骑行，不能用于导航。','重载示例',()=>location.reload())
$('open').onclick=()=>dialog('导入运动记录','<p>选择从 <a href="https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data" target="_blank">Strava 导出</a> 的 ZIP，或多选 FIT、GPX、TCX 和对应的 .gz 文件。也可以直接拖入窗口。</p><p>导入成功会替换当前数据。文件仅在本机内存中处理，刷新后清空。默认不请求在线底图。</p>','选择文件',()=>{$('files').click()})
let busy=false
async function upload(files){
 if(!files.length||busy||record)return
 busy=true;box.close();pause();toast('正在解析轨迹…',0)
 try{
 let {out,failed,dups}=await read(files,m=>toast(m,0))
 if(!out.length)throw Error('没有可用轨迹。请检查文件格式、运动时间和 GPS 坐标。')
 all=out;sample=online=false;resetFilters();showGroup(0);toast('已导入 '+all.length+' 条 · 重复 '+dups+' 条 · 跳过 '+failed+' 条。可在日期下方切换区域，右侧图层可开启街道底图。',7500)
 }catch(e){toast(e.message,8000)}finally{busy=false;$('files').value=''}
}
$('files').onchange=e=>upload([...e.target.files]);window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();upload([...e.dataTransfer.files])}
resetFilters();setup(groups[0].rows,10.66)
import {storyboard,movie} from './movie'
import {totals} from './metrics'
$('export').onclick=()=>{
 if(busy||record)return
 const formats=['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp9','video/webm'].filter(t=>window.MediaRecorder?.isTypeSupported(t))
 if(!formats.length||!map.captureStream)return toast('请在新版 Edge 或 Chrome 中导出')
 dialog('导出探索视频',`
 <div class="row">范围<select id="extent"><option value="all">全部区域 · 按时间跨城</option><option value="local">仅当前区域</option></select></div>
 <p id="filmInfo" style="color:var(--a)"></p>
 <div class="row">画幅<select id="ratio"><option>横屏 1280 × 720</option><option>竖屏 720 × 1280</option></select></div>
 <div class="row">时长<select id="duration"><option value="10">10 秒</option><option value="30" selected>30 秒</option><option value="60">60 秒</option><option value="120">120 秒</option></select>格式<select id="format"></select></div>
 <p id="filmNote" class="muted"></p><small>沿用当前日期和运动类型。视频包含活动名和位置，分享前请检查隐私。录制时请保持前台。</small>`,'开始导出',encode)
 for(let ext of ['mp4','webm']){let mime=formats.find(f=>f.includes(ext));if(mime)$('format').add(new Option(ext.toUpperCase(),mime))}
 let plan
 function preview(){
 let scope=$('extent').value==='all'?groups:[groups[selected]]
 plan=storyboard(scope,+$('duration').value)
 let st=totals(plan.rows)
 $('filmInfo').textContent=scope.length+' 个区域 · '+plan.switches+' 次转场 · '+plan.rows.length+' 次运动\n'+dist(st.meters)+' km  /  '+st.clock+'  /  '+(st.climb==null?'爬升无数据':st.climb+' m 爬升')
 let first=plan.rows[0].date,lastDate=plan.rows.at(-1).date
 $('filmInfo').textContent=fmt(first)+' — '+fmt(lastDate)+'\n'+$('filmInfo').textContent
 if(first.getFullYear()!==lastDate.getFullYear())$('filmInfo').textContent+='\n已跨年。只看某一年，请在日期中选择「一年总结」。'
 if(selection.excluded.size)$('filmInfo').textContent+='\n已跳过当前筛选范围内的 '+matches(selection).filter(a=>selection.excluded.has(a)).length+' 次排除记录'
 $('filmInfo').style.whiteSpace='pre-line'
 $('filmNote').textContent='预计 '+Math.ceil(plan.total-.001)+' 秒，含 '+plan.end+' 秒汇总片尾。开场停留 1.1 秒，每条至少 0.65 秒。'+(plan.total>+$('duration').value+.01?'已延长以容纳所有转场和记录。':'')+(st.note||'')+(!online&&!sample?' 当前使用离线坐标网格。':'')
 }
 $('extent').onchange=$('duration').onchange=preview;preview()
 async function encode(){
 let portrait=$('ratio').selectedIndex,mime=$('format').value,stream,rec,cancel=false
 record=true
 box.innerHTML='<h2>正在制作视频</h2><p id="status">准备地图…</p><progress value="0" max="1"></progress><div class="row"><button id="stop">取消导出</button></div>'
 $('stop').onclick=()=>{cancel=true}
 box.oncancel=e=>{e.preventDefault();cancel=true}
 try{
 let area=coverage(plan.rows,'filmArea')
 let film=await movie(plan,{w:portrait?720:1280,h:portrait?1280:720,online,sample,year:selection.year,render,area,progress:t=>$('status').textContent=t,cancelled:()=>cancel})
 if(cancel)return
 film.draw(0)
 stream=film.canvas.captureStream(30)
 rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000})
 let chunks=[],error=false
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onerror=()=>error=true
 let finished=new Promise(resolve=>rec.onstop=resolve)
 rec.start();let previous=performance.now(),t=0
 while(!cancel&&!error){
 let now=performance.now()
 // A slow frame should extend the recording instead of skipping rides.
 t=Math.min(film.total,t+Math.min(now-previous,80)/1000)
 previous=now
 film.draw(t)
 el('progress').value=t/film.total;$('status').textContent='正在录制 '+Math.floor(100*t/film.total)+'%　·　请保持页面在前台'
 if(t>=film.total)break
 await new Promise(r=>setTimeout(r,Math.max(1,33-(performance.now()-now))))
 }
 if(rec.state!='inactive')rec.stop()
 await finished
 if(cancel)return
 if(error||!chunks.length)throw Error()
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(chunks,{type:mime}));link.download='逐迹-'+(selection.year?selection.year+'年度总结':day(plan.rows.at(-1).date))+(mime.includes('mp4')?'.mp4':'.webm');link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 toast('视频已生成，请查看浏览器下载'+(film.missing?'。部分地图瓦片无法载入，已用网格补充。':''))
 }catch(e){console.error(e);toast('视频生成失败，请尝试另一种格式或新版 Edge 浏览器')}
 finally{
 stream?.getTracks().forEach(t=>t.stop());box.oncancel=null;box.close();record=false
 if(map.width!==Math.round(innerWidth*v.r)||map.height!==Math.round(innerHeight*v.r))resize()
 }
 }
}

import {summary} from './movie'
$('review').onclick=()=>{
 if(busy||record)return
 dialog('探索总结',`<div class="row"><select aria-label="总结范围" id="posterScope"><option>全部区域</option><option>当前区域</option></select><select aria-label="海报比例" id="orientation"><option>横版 16∶9</option><option>竖版 9∶16</option></select></div>
 <canvas id="poster"></canvas><label class="row"><input type="checkbox" id="privateMode">隐藏轨迹形状与地点</label><small>按已选日期与运动类型汇总，保存前请检查隐私。</small>`,'保存 PNG',()=>{
 let a=document.createElement('a');a.download='逐迹-'+(selection.year||selection.to)+'-探索总结.png'
 a.href=$('poster').toDataURL();a.click()
 })
 $('orientation').selectedIndex=innerWidth<760?1:0
 let cache=new Map()
 function refresh(){
 let range=$('posterScope').selectedIndex?[groups[selected]]:groups
 let rows=range.flatMap(g=>g.rows).sort((a,b)=>a.date-b.date)
 let scope=$('posterScope').selectedIndex
 if(!cache.has(scope))cache.set(scope,coverage(rows,'filmArea'))
 let area=cache.get(scope)
 let portrait=$('orientation').selectedIndex,canvas=$('poster'),w=portrait?720:1280,h=portrait?1280:720
 canvas.width=w*2;canvas.height=h*2
 let c=canvas.getContext("2d");c.scale(2,2)
 summary(c,totals(rows),rows,selection.year,range.length,area,rows.every(a=>a.type==='骑行'),sample,$('privateMode').checked?null:range[0].rows)
 
 }
 $('privateMode').onchange=$('posterScope').onchange=$('orientation').onchange=refresh;refresh()
}
$('seek').addEventListener('pointermove',e=>{
 let rect=$('seek').getBoundingClientRect(),t=Math.min(.99999,Math.max(0,(e.clientX-rect.left)/rect.width))
 let a=list[Math.floor(t*list.length)],hint=$('hint')
 hint.textContent=fmt(a.date)+'   ·   '+a.name+'   ·   '+dist(a.len)+' km';hint.hidden=false
 hint.style.left=Math.max(8-rect.left,Math.min(innerWidth-rect.left-8-hint.offsetWidth,rect.width*t-hint.offsetWidth/2))+'px'
})
$('seek').onpointerleave=$('seek').onpointercancel=()=>{$('hint').hidden=true}
