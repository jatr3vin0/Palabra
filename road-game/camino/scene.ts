import {caption,status,signFilter,ink,signTop,world,headroom,safeTop,painter,signRoom} from './art.ts'
import {robe} from './costume.ts'
import {resolveHeartHit,wrongAnswer} from './armor.ts'
import {clamp} from './route.ts'
export function scene(main:any,emit:(k:string,v?:any)=>void,finish:()=>void){
 const s={x:1,y:0,v:0,vx:0,t:0,a:0,room:0,dir:1,scale:1,action:false,tap:false,held:false,axis:0,coins:0,inv:0,tip:'',msg:'',ttl:0,done:false,camera:5,sky:'#ab7553',ground:'#563c39',strike:0,score:'',art:'',water:0,free:false,pace:1,rise:0,front:false,back:false}
 const state={
  s,main,emit,measure:()=>0,
  near:(x:number,r=.85)=>Math.abs(s.x-x)<r,
  say(str:string){if(s.tip!==str){s.tip=str;emit('speak',str)}},
  note(str:string){s.msg=str;s.ttl=1.25;emit('note')},
  gain(n=1){s.coins+=n;emit('coin')},
  reject(answer:string){
   if(!wrongAnswer(main,emit,answer))return false
   s.done=true;return true
  },
  damage(fall=false){
   if(s.inv>0)return 'immune'
   s.inv=1.25
   const result=resolveHeartHit(main,emit,fall)
   if(result==='ended')s.done=true
   return result
  },
  hit(x:number,kind:'contact'|'fall'|'retry'='contact'){
   if(s.inv>0||s.done)return
   if(kind==='retry')s.inv=1.25
   const result=kind==='retry'?'retry':state.damage(kind==='fall')
   if(result==='ended'||result==='shield'&&kind!=='fall')return
   if(result==='heart')emit('bad')
   if(!main.engaged)s.coins=Math.max(0,s.coins-1)
   s.x=x;s.y=s.v=0
  },
  next(x=1){s.x=x;s.y=s.v=s.a=0;s.room++;emit('good')},
  win(){if(s.done||main.done)return;s.done=true;main.coins+=s.coins;emit('good');finish()},
  logic:(dt:number)=>{},paint:(p:ReturnType<typeof brush>)=>{},over:(p:ReturnType<typeof brush>)=>{},
  jump(){s.tap=true;if(!s.y&&!s.free){s.v=8;emit('jump')}},
  down(){s.action=true;s.strike=.32},
  step(dt:number,axis:number,held:boolean){
   if(s.done)return
   s.t+=dt;s.a+=dt;s.ttl-=dt;s.inv-=dt;s.strike-=dt;s.axis=axis;s.held=held
   if(axis)s.dir=Math.sign(axis)
   if(!s.free){s.x=clamp(s.x+dt*axis*4*s.pace,.2,9.8);s.v-=20*dt;s.y=Math.max(0,s.y+s.v*dt);if(!s.y)s.v=0}
   state.logic(dt);s.action=s.tap=false
  },
  get tip(){return s.tip}
 }
 return state
}
function brush(c:CanvasRenderingContext2D,w:number,h:number,g:{s:{camera:number,t:number},main?:any}){
 const {s}=g,pen=ink(c),{at,text,line,draw,oval,star}=pen,road=g.main?.level??0
 // Painted: a big wall or slope of a chapter gets the stones or planks of its road under its own colour (a small sign or a see-through light stays as it is).
 const box=(x:number,y:number,b:number,d:number,f:string,r=0)=>{if(painter&&/^#[0-9a-f]{6}$/i.test(f)&&b>u*.5&&d>u*.5){c.beginPath();c.roundRect(x,y,b,d,r);if(painter.solid(c,road,f,u,x,y))return}pen.box(x,y,b,d,f,r)}
 const poly=(f:string,...v:number[])=>{if(painter&&v.length===6&&SPIKE.has(f)){const ys=[v[1],v[3],v[5]],base=v[1],tip=ys.find(q=>Math.abs(q-base)>1)??base,l=Math.min(v[0],v[2],v[4]),r=Math.max(v[0],v[2],v[4]);if(painter.spike(c,(l+r)/2,base,r-l,Math.abs(tip-base),tip>base,f==='#f22650'))return}if(painter&&f==='#ffa3af')return;if(painter&&/^#[0-9a-f]{6}$/i.test(f)&&v.length>=8){const xs=v.filter((_,i)=>!(i&1)),ys=v.filter((_,i)=>i&1),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...ys)-Math.min(...ys);if(w>u*1.5&&d>u*1.5){c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();if(painter.solid(c,road,f,u,v[0],v[1]))return}}pen.poly(f,...v)}
 const u=Math.min(w/10.5,h/8.9),person=g.s as any
 const edge=signFilter&&w>h?.16:.39,camera=clamp(s.camera,person.x-w*edge/u,person.x+w*edge/u)
 const floor=clamp(h*.71-(person.rise||0)*u,person.y*u+Math.max(h*.23,headroom(w,h,u,.014*(person.scale||1))),person.y*u+h*.81)
 const X=(x:number)=>w/2+(x-camera)*u,Y=(y:number)=>floor-y*u
 const tags:number[][]=[],said=new Map<string,number>()
 const label=(x:number,y:number,str:string,color='#27233c')=>{
  if(!(str=caption(str)))return
  const pic=signRoom(str,13),width=str.length*7.6+12+pic,a=clamp(X(x),width/2,w-width/2)
  const desired=Y(y)
  const avatar=(g.s as any)
  const playerY=Y(avatar.y)
  const nearby=Math.abs(a-X(avatar.x))<width/2+u*.56&&desired>playerY-u*2.3&&desired<playerY+16
  let baseline=clamp(nearby?playerY-u*2.45:desired,signFilter?safeTop(w,h)+18:18,h*.755)
  // two tags never sit on each other: the later one moves up a line
  const on=(y:number)=>tags.find(([p,q,r])=>Math.abs(p-a)<(r+width)/2+3&&Math.abs(q-y)<(pic?31:24)),top=signFilter?safeTop(w,h)+18:18,start=baseline
  if(signFilter&&said.has(str)&&!/\d/.test(str)&&Math.abs(a-said.get(str)!)<width*2.2)return // the same word twice, side by side, is only noise
  for(let i=0;i<4;i++){const other=on(baseline);if(!other)break;baseline=other[1]-24}
  if(baseline<top){baseline=start;for(let i=0;i<4;i++){const other=on(baseline);if(!other)break;baseline=other[1]+24}} // no room above: it goes below, never behind the hearts and the words
  tags.push([a,baseline,width]);said.set(str,a)
  const plate=()=>{if(caption(str)){pen.box(a-width/2,baseline-15,width,22,color,6);text(str,a+pic/2,baseline+1,13);if(pic)painter!.word(c,str,a-width/2+pic/2+1,baseline-4,33)}}
  if(!world('caption',c,plate))plate()
 }
 function icon(k:string,x:number,y=0,str='',size=1){
  at(X(x),Y(y),u*.011*size,()=>draw(k,s.t))
  if(str&&Math.abs(x-person.x)<1.55&&Math.abs(y-person.y)<1.7&&!/\d|^[-+×]/.test(str))person.nearLabel=str
  // In the app a name is read when it is heard: only beside the hero. Letters and numbers stay, they are part of the play.
  if(signFilter&&/\p{L}{2}/u.test(str)&&(Math.abs(x-person.x)>2.4||Math.abs(y-person.y)>2.6))return
  if(str&&X(x)>=-u*.35&&X(x)<=w+u*.35&&Y(y)>0&&Y(y)<h+u*.4)label(x,y+1.25*size,str)
 }
 const rect=(x:number,y:number,b:number,d:number,color:string)=>{if(painter&&PIT.has(color)&&painter.shaft(c,road,X(x),Y(y+d),b*u,Math.max(d,2.6)*u,u,camera*u))return;if(d>.1&&painter&&WET.has(color)&&painter.pool(c,X(x),Y(y+d),b*u,d*u,u,camera*u,s.t,'water',road))return;if(b>=1.4&&d>=.15&&d<=1.2&&b>d*1.6&&painter?.slab(c,X(x),Y(y+d),b*u,d*u,u,g.main?.level??0,camera*u))return;box(X(x),Y(y+d),b*u,d*u,color,3);if(b>=.55&&d>=.15)world('platform',c,X(x),Y(y+d),b*u,d*u,u,color)}
 return {c,u,w,h,X,Y,label,icon,rect,at,box,text,line,draw,oval,poly,star}
}
/** Colours of water: a bar in one of them is a pool with waves, never a stone ledge (26 Dec: seven roads had water that looked like a bridge). */
const PIT=new Set(['#17172b','#24233a','#281724']),SPIKE=new Set(['#69577d','#6e617f','#746779','#f22650']) // the colours of holes and of pointed rocks in the chapters
const WET=new Set('#166b89 #518b9c #438fac #438fa3 #357e9f #5ba8a7 #2b6688 #509baa #499eb6 #378db0 #213f5c #3178ab #327696 #559aa9 #317ea8 #37677f'.split(' '))
export function paintScene(c:CanvasRenderingContext2D,g:ReturnType<typeof scene>,main:any,w:number,h:number){
 const {s}=g,p=brush(c,w,h,g),{box,at,X,Y,u,draw,text}=p
 c.save()
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,s.sky);sky.addColorStop(1,'#f2c992');c.fillStyle=sky;c.fillRect(0,0,w,h)
 const land=painter?.back(c,w,h,main.level,s.room,(s.camera+s.room*6)*u*.25,clamp(s.y/12,0,1))
 const open=!!painter&&!!(s as any).lane // he runs towards us: the chapter paints its own ground, all of it
 if(!open&&!painter?.slab(c,-u,Y(0),w+u*2,h,u,main.level,(s.camera+s.room*6)*u,s.room)){box(0,Y(0),w,h,s.ground);box(0,Y(0),w,5,'#ecb870')}
 if(!land&&!world('backdrop',c,w,h,main.level,s.x+s.room*6,[5,6,7,8,10,16,18,21,22,24,26,30,33,39].includes(main.level),true))scenery(p,main.level,s.t,s.x)
 ;(s as any).origin={u:X(s.x)/w,v:Y(s.y+.8)/h}
 ;(s as any).nearLabel=''
 g.paint(p)
 p.oval(X(s.x),Y(0),u*.39,u*.092,"#28142655")
 at(X(s.x),Y(s.y),u*.014*s.scale,()=>{
  if(s.inv>0)c.globalAlpha=.6
  c.scale(s.dir,1)
  if(!robe(c,{...main,ground:!s.y,clock:s.t,v:s.v,vx:s.front?(s.held?.45:1):s.axis,front:s.front||main.front,spin:(s as any).spin||0},s.back))draw('runner',s.t)
 })
 if(s.art)p.icon(s.art,s.x+.42*s.dir,s.y+.85*s.scale,'',.65)
 world("flush",c,true)
 g.over(p)
 const news=s.ttl>0?s.msg:signFilter?s.score:s.score+'   ·   '+s.coins+' monedas' // in the app the coins are already in the top row
 if(signFilter)status(c,w,h,news)
 else if(caption(news)===news){box(w*.05,h*.83,w*.9,33,'#24223dee',10);text(news,w/2,h*.83+22,Math.min(15,w/28))}
 else{const short=caption(news);if(short){const wide=Math.min(w*.8,short.length*11+34),top=signTop(w,h);if(caption(short)){box(w/2-wide/2,top,wide,33,'#24223dee',12);text(short,w/2,top+23,16)}}}
 c.restore()
}
const landscapeMotifs=[
 '', '', '', '', '',
 'library','mill','picture','valve','palm',
 'gear','castle','pine','sapling','hill',
 'pine','castle','hill','chapel','grotto',
 'pine','grotto','shelf','shop','pillar',
 'house','rail','ice','palm','storm',
 'castle','pine','cloud','grave','hill',
 'pine','sapling','flower','island','city'
]
function scenery(p:ReturnType<typeof brush>,id:number,t:number,x:number){
 const {c,w,h,at,draw,oval,poly,box,line,u,Y}=p
 const motif=landscapeMotifs[id],room=[5,6,7,8,10,16,18,21,22,24,26,30,33,39].includes(id)
 const night=[8,16,19,20,21,26,30,33,35].includes(id)
 const base=Y(0)
 c.save()
 if(room){
  const stone=id===39?'#ffde96':night?'#282439':'#705263'
  c.globalAlpha=.36
  for(let j=0;j<15;j++){
   const y=base-j*u*.63
   for(let i=-1;i<w/(1.6*u)+1;i++)box((i+.5*(j%2))*1.6*u,y,u*1.6-2,.63*u-2,stone,4)
  }
  for(let j=0;j<4;j++){
   const a=(j+.5)*w/4
   box(a-.87*u,base-5.9*u,1.74*u,5.9*u,'#261e32',u*.87)
   box(a-.68*u,base-5.65*u,1.36*u,5.65*u,night?'#676188':'#f8db90',u*.68)
   at(a,base-2*u,u*.013,()=>draw(motif==='pillar'?'statue':motif,t))
  }
 }else{
  c.globalAlpha=.58
  at(w*.79,h*.36,u*.021,()=>draw(night?'moon':'sunrise',t))
  for(let j=0;j<3;j++){
   for(let i=-1;i<7;i++){
    const a=(i+.2*j)*w/5-x*j*.02*u
    const top=base-u*(.5+(2.8-j*.66)*(.8+.45*Math.cos(id*3+i*4+j)))
    const tint=(night?['#585077','#473562','#2b2e4e']:['#718b96','#528384','#37706a'])[j]
    if(id===14||id===27||id===31||id===32)poly(tint,a-w*.24,base,a,top,a+w*.25,base)
    else oval(a,base,w*.22,base-top,tint)
   }
  }
  c.globalAlpha=.42
  for(let j=0;j<7;j++){
   const a=(j+.25)*w/7-x*.055*u
   at(a,base-.18*u,u*(.009+.01*Math.abs(Math.sin(j*13+id))),()=>draw(motif,t))
  }
 }
 c.globalAlpha=.2
 for(let j=0;j<4;j++)for(let i=-1;i<w/u;i++)box((i+.5*(j%2))*u,base+7+j*u*.45,u-2,.45*u-2,'#0d2035',4)
 c.restore()
}
