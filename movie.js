import {surface,atlas} from './atlas'
import {totals} from './metrics'
import {R} from './data'
const km=m=>(m/1000).toFixed(1),clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const pad=n=>String(n).padStart(2,'0'),date=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('.')
const orange='#ffae56',white='#fff9ef',gray='#abbcc6'
function label(g,text,x,y,size,color=white,width=g.canvas.width-96,align='left',weight=600){
 g.textAlign=align;g.fillStyle=color;g.font=weight+' '+size+'px Arial,Microsoft YaHei';g.fillText(text,x,y,width)
}
function credit(g){
 label(g,'OpenFreeMap © OpenMapTiles © OpenStreetMap contributors',42,g.canvas.height-10,11,gray)
}
function dot(g,x,y,r,color){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
}
function view(rows,w,h){
 let L=Infinity,B=Infinity,T=-Infinity,U=-Infinity
 for(let a of rows){
 let b=a.bounds
 L=Math.min(L,b.left);B=Math.min(B,b.bottom);T=Math.max(T,b.top);U=Math.max(U,b.right)
 }
 let x=(L+U)/2,y=(B+T)/2,cos=1/Math.cosh(y/R)
 let s=Math.min(w*.79/Math.max(U-L,1400/cos),(h-260)/Math.max(T-B,1400/cos))
 return {x,y,s,w,h,cos,r:1}
}
function overview(a,b,w,h){
 let s=Math.min(a.s*.45,b.s*.45,w*.42/Math.abs(a.x-b.x),h*.42/Math.abs(a.y-b.y))
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,s,w,h,overview:true}
}
export function storyboard(groups,seconds){
 let entries=groups.flatMap((group,id)=>group.rows.map((a,local)=>({group,id,local,a}))).sort((a,b)=>a.a.date-b.a.date)
 let switches=entries.filter((e,i)=>i&&e.id!==entries[i-1].id).length
 let end=Math.min(5,Math.max(3,seconds*.2)),travel=switches?Math.max(1.4,Math.min(3,(seconds-end)*.34/switches)):0
 let ride=Math.max(.18,(seconds-end-travel*switches)/entries.length)
 let shots=[],t=0,m=0
 entries.forEach((e,i)=>{
 e.num=i+1;e.before=m;m+=e.a.len
 if(i&&entries[i-1].id!==e.id){shots.push({from:entries[i-1],to:e,t,length:travel});t+=travel}
 shots.push({e,t,length:ride});t+=ride
 })
 return {entries,shots,switches,end,total:t+end,run:t,rows:entries.map(e=>e.a)}
}
export async function movie(plan,{w,h,online,sample,year,render,progress,cancelled,area}){
 let {entries,shots,rows,run,total}=plan
 let stats=totals(rows),cycling=rows.every(a=>a.type==='骑行')
 let scenes=new Map(),overviews=new Map(),maps=[],sequence=0
 const screen=surface(w,h)
 for(let e of entries){
 if(!scenes.has(e.id)){
 let scene={v:view(e.group.rows,w,h),list:e.group.rows,title:e.group.journey?e.group.title:e.a.city||e.group.title}
 scenes.set(e.id,scene);maps.push(scene)
 }
 e.scene=scenes.get(e.id)
 }
 for(let sh of shots)if(sh.from){
 let key=[sh.from.id,sh.to.id].sort((a,b)=>a-b).join(':')
 if(!overviews.has(key)){
 let scene={v:overview(sh.from.scene.v,sh.to.scene.v,w,h)}
 overviews.set(key,scene);maps.push(scene)
 }
 sh.wide=overviews.get(key)
 }
 const scale=Math.min(1,Math.sqrt(24/maps.length))
 let missing=0
 for(let scene of maps){
 if(cancelled())return
 progress('准备地图  '+(++sequence)+' / '+maps.length)
 let v=scene.v
 if(!online&&!sample)continue
 await atlas({...v,w:Math.round(w*scale),h:Math.round(h*scale),s:v.s*scale},online,sample,(img,miss)=>{scene.bg=img;if(miss)missing++})
 }
 let lastScene=null,currentShot=null,source,target
 function city(e,f,g){
 if(lastScene!==e.scene){if(lastScene)lastScene.frame=null;lastScene=e.scene}
 let scene=e.scene
 scene.pos=e.local+f;scene.index=e.local;scene.ctx=g
 return render(scene)
 }
 function title(g,title){
 label(g,'逐迹   /   WAYLIGHT'+(year?'    ·    '+year+' 年度总结':'')+(sample?'    ·    示例数据':''),42,48,18,orange)
 if(title)label(g,title,w-42,48,20,white,w*.34,'right')
 if(sample||online)credit(g)
 }
 function ride(g,e,f){
 let info=city(e,f,g)
 let grad=g.createLinearGradient(0,0,0,h)
 for(let [p,c] of [[0,'#01050af5'],[.33,'#01050a00'],[.68,'#01050a00'],[1,'#01050af9']])grad.addColorStop(p,c)
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 title(g,scenes.size>1?e.scene.title:'')
 label(g,km(e.before+e.a.len*f)+' km',40,108,48)
 label(g,'已探索 '+info.area+' km²',42,144,21)
 label(g,date(e.a.date)+'    /    '+pad(e.num)+'  ·  '+pad(entries.length),42,h-100,19,orange)
 label(g,e.a.name,42,h-58,30)
 g.fillStyle='#ffffff44';g.fillRect(42,h-34,w-84,4);g.fillStyle=orange;g.fillRect(42,h-34,(w-84)*(e.num-1+f)/entries.length,4)
 }
 function feather(ctx){
 let {width:W,height:H}=ctx.canvas
 ctx.save();ctx.globalCompositeOperation='destination-in'
 for(let horizontal of [true,false]){
 let fade=ctx.createLinearGradient(0,0,horizontal?W:0,horizontal?0:H)
 for(let [n,c] of [[0,'transparent'],[.15,'black'],[.85,'black'],[1,'transparent']])fade.addColorStop(n,c)
 ctx.fillStyle=fade;ctx.fillRect(0,0,W,H)
 }
 ctx.restore()
 }
 for(let sh of overviews.values())if(sh.bg)feather(sh.bg.getContext('2d'))
 function fly(g,sh,t){
 let a=sh.from.scene.v,b=sh.to.scene.v,o=sh.wide.v
 if(currentShot!==sh){
 currentShot=sh
 source=surface(w,h);target=surface(w,h)
 city(sh.from,1,source);city(sh.to,0,target);feather(source);feather(target)
 }
 let p=smooth((t-.27)/.46),out=smooth(t/.36),into=smooth((t-.64)/.36)
 let s=o.s*(a.s/o.s)**(1-out)*(b.s/o.s)**into
 let x=a.x+(b.x-a.x)*p,y=a.y+(b.y-a.y)*p
 let X=v=>w/2+(v.x-x)*s,Y=v=>h/2+(y-v.y)*s
 function place(img,v,alpha){
 if(!img||!alpha)return
 let z=s/v.s
 g.globalAlpha=clamp(alpha);g.drawImage(img,X(v)-w*z/2,Y(v)-h*z/2,w*z,h*z);g.globalAlpha=1
 }
 let strength=out*(1-into)
 g.fillStyle='#02070b';g.fillRect(0,0,w,h)
 place(sh.wide.bg,o,.52*smooth(strength))
 g.globalAlpha=strength;g.strokeStyle='#9fdedd18';g.lineWidth=1;g.beginPath()
 let step=10**Math.ceil(Math.log10(60/s))*s
 for(let n=(w/2-x*s)%step;n<w;n+=step){g.moveTo(n,0);g.lineTo(n,h)}
 for(let n=(h/2+y*s)%step;n<h;n+=step){g.moveTo(0,n);g.lineTo(w,n)}
 g.stroke();g.globalAlpha=1
 place(source.canvas,a,1-out);place(target.canvas,b,into)
 g.globalAlpha=smooth(strength)
 let ax=X(a),ay=Y(a),bx=X(b),by=Y(b),dx=bx-ax,dy=by-ay
 let gap=Math.hypot(dx,dy),bend=Math.min(100,gap*.32)/Math.max(1,gap)
 let mx=(ax+bx)/2-dy*bend,my=(ay+by)/2+dx*bend
 if(gap>110&&gap<Math.max(w,h)*3){
 g.save()
 g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(mx,my,bx,by)
 g.lineWidth=2.6;g.strokeStyle='#ffc27fca';g.setLineDash([4,8]);g.stroke()
 let q=1-p,px=q*q*ax+2*q*p*mx+p*p*bx,py=q*q*ay+2*q*p*my+p*p*by
 g.shadowColor='#ffad4a';g.shadowBlur=16
 dot(g,px,py,13,'#ffae4955');dot(g,px,py,6,'#fff7df');g.restore()
 }
 
 for(let e of [sh.from,sh.to]){
 let v=e.scene.v,u=X(v),q=Y(v)
 let offset=gap<130?(e===sh.from?-100:100):0
 dot(g,u,q,21,'#ffaa4930');dot(g,u,q,9,orange);dot(g,u,q,4,white)
 g.shadowBlur=8;g.shadowColor='black'
 label(g,e.scene.title,u+offset,q-30,22,white,180,'center');g.shadowBlur=0
 }
 g.shadowBlur=12;g.shadowColor='black'
 label(g,sh.from.scene.title+'    →    '+sh.to.scene.title,w/2,h-72,26,white,w-90,'center')
 label(g,'区域切换    /    '+date(sh.to.a.date),w/2,h-42,16,orange,w-90,'center')
 g.shadowBlur=0
 g.globalAlpha=1;title(g)
 }
 const card=surface(w,h)
 summary(card,stats,rows,year,scenes.size,area,cycling,sample,[...scenes.values()].sort((a,b)=>b.list.length-a.list.length)[0].list)
 function draw(t){
 if(t>=run){
 if(t<run+.45)ride(screen,entries.at(-1),1)
 screen.globalAlpha=smooth((t-run)/.45)
 screen.drawImage(card.canvas,0,0);screen.globalAlpha=1
 return
 }
 let sh=shots.find(sh=>sh.t+sh.length>t)||shots.at(-1)
 let f=clamp((t-sh.t)/sh.length)
 if(sh.e){source=target=null;ride(screen,sh.e,f)}
 else fly(screen,sh,f)
 }
 return {canvas:screen.canvas,draw,total,missing}
}
function compass(g,rows,cx,cy,r){
 let v=view(rows,1000,1000)
 let s=1
 let rad=1
 for(let a of rows)for(let p of a.pts)rad=Math.max(rad,Math.hypot(p.x-v.x,p.y-v.y))
 s=r*.86/rad
 g.save();g.translate(cx,cy)
 let glow=g.createRadialGradient(0,0,0,0,0,r)
 glow.addColorStop(0,'#193b42');glow.addColorStop(1,'#0a1a25')
 dot(g,0,0,r,glow)
 function ring(rr,color){g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=1;g.stroke()}
 ring(r,'#42646b');ring(r*.67,'#77969836');ring(r*.33,'#77969836')
 for(let k=0;k<120;k++){
 g.save();g.rotate(k*Math.PI/60);g.fillStyle=k%10?'#82a8ae66':'#efbc80'
 g.fillRect(-.8,-r,1.6,k%10?4:10);g.restore()
 }
 g.strokeStyle='#abcbd12a';g.setLineDash([3,6]);g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke();g.setLineDash([])
 label(g,'N',0,-r-9,14,orange,35,'center')
 g.lineCap=g.lineJoin='round'
 const path=new Path2D()
 for(let a of rows){
 let stride=Math.max(1,Math.floor(a.pts.length/2500)),move=true
 for(let i=0;i<a.pts.length;i++){
 let p=a.pts[i];if(p.jump)move=true
 if(!move&&i%stride&&i!==a.pts.length-1)continue
 let x=(p.x-v.x)*s,y=(v.y-p.y)*s
 if(move)path.moveTo(x,y);else path.lineTo(x,y)
 move=false
 }}
 for(let [width,color,shadow] of [[8,'#ffa04d20',15],[3.2,'#ff8438',6],[1.35,'#ffe7a8',0]]){
 g.shadowBlur=shadow;g.shadowColor='#f99326';g.strokeStyle=color;g.lineWidth=width;g.stroke(path)
 }
 let p=rows[0].pts[0],x=(p.x-v.x)*s,y=(v.y-p.y)*s
 dot(g,x,y,10,'#ffb35a60');dot(g,x,y,5,'#fff4d3')
 g.restore()
}
export function summary(g,stats,rows,year,regions,area,cycling,sample,featured){
 let P=g.canvas.height>g.canvas.width,w=P?720:1280,h=P?1280:720
 let bg=g.createRadialGradient(P?w/2:w*.76,P?410:260,20,w*.6,h*.4,w*.89)
 bg.addColorStop(0,'#173741');bg.addColorStop(.5,'#0b1b25');bg.addColorStop(1,'#040b12')
 g.fillStyle=bg;g.fillRect(0,0,w,h)
 let L=P?44:66
 function rule(y){g.fillStyle='#9fc2cb30';g.fillRect(L,y,w-L*2,1)}
 function text(t,x,y,n,c=white,max=w-2*L,align='left'){label(g,t,x,y,n,c,max,align)}
 text('逐迹    /    WAYLIGHT'+(sample?'     ·     示例数据':''),L,56,18,orange)
 text(regions+' 个区域',w-L,56,18,gray,200,'right');rule(80)
 let heading=(year?year+' 年度':'')+(cycling?'骑行':'运动')+'总结'
 text(heading,L,P?144:151,P?42:44)
 text(date(rows[0].date)+'    —    '+date(rows.at(-1).date),L,P?181:193,20,gray)
 let radius=P?164:190,cx=P?w/2:973,cy=P?396:311
 if(featured){
 compass(g,featured,cx,cy,radius)
 text((featured[0].city||'主要区域')+'  ·  '+featured.length+' 次轨迹',cx,cy+radius+30,17,gray,420,'center')
 }else{
 let distances=rows.map(a=>a.len),peak=Math.max(...distances),slices=Math.min(100,rows.length)
 for(let i=0;i<100;i++){
 let k=Math.floor(i*slices/100),start=Math.floor(k*rows.length/slices),end=Math.floor((k+1)*rows.length/slices)
 let ratio=Math.max(...distances.slice(start,end))/peak
 g.save();g.translate(cx,cy);g.rotate(i*Math.PI/50)
 g.fillStyle=i%5?'#78bfb6':'#ffb569'
 g.fillRect(-2,radius*.63,4,ratio*radius*.36);g.restore()
 }
 text(rows.length+' 次',cx,cy+6,42,white,180,'center')
 text(cycling?'骑行':'运动',cx,cy+44,19,gray,180,'center')
 }
 let bigY=P?698:311
 text(km(stats.meters)+' km',L,bigY,P?76:89,orange,P?540:635)
 text('总里程',L,bigY+34,18,gray)
 let items=[[stats.clock,(stats.timeCount<rows.length?'已记录':'总')+(cycling?'骑行':'运动')+'时间'],[stats.climb==null?'—':stats.climb.toLocaleString('en-US')+' m',stats.climbCount<rows.length?'已记录爬升':'总爬升'],[rows.length+' 次',cycling?'骑行次数':'运动次数'],[stats.days+' 天','活跃天数'],[km(stats.longest)+' km','最长单次'],[area.toFixed(1)+' km²','探索面积']]
 for(let i=0;i<6;i++){
 let x=L+(i%3)*(P?218:228),y=(P?806:413)+Math.floor(i/3)*(P?96:92)
 text(items[i][0],x,y,P?32:34,white,193);text(items[i][1],x,y+30,17,gray)
 }
 let base=P?1182:653
 rule(P?975:562)
 let monthly=year||rows[0].date.getFullYear()===rows.at(-1).date.getFullYear()
 let bins=Array(12).fill(0),start=+rows[0].date,span=Math.max(1,+rows.at(-1).date-start)
 for(let a of rows)bins[monthly?a.date.getMonth():Math.min(11,Math.floor((+a.date-start)/span*12))]+=a.len
 let peak=Math.max(...bins),idx=bins.indexOf(peak)
 text(monthly?'每月里程':'分段里程',L,P?1021:607,18,gray)
 text((monthly?(idx+1)+' 月':'第 '+(idx+1)+' 段')+'  ·  '+km(peak)+' km',L,P?1052:638,18,orange)
 let dx=(w-L*2-(P?0:228))/12
 for(let i=0;i<12;i++){
 let x=L+(P?0:228)+i*dx,b=Math.max(2,bins[i]/peak*(P?100:65))
 g.fillStyle=i===idx?orange:bins[i]?'#6bb5ad':'#29404a'
 g.beginPath();g.roundRect(x+dx*.15,base-b,dx*.7,b,Math.min(4,b/2));g.fill()
 text(monthly?String(i+1)+'月':pad(i+1),x+dx/2,base+23,14,i===idx?orange:gray,dx,'center')
 }
 if(stats.note)text(stats.note,L,h-14,14,'#e8c595')
}
