import {headroom,ink,world,caption,status,signFilter,painter} from './art.ts'
import {robe,stride} from './costume.ts'
import {resolveHeartHit} from './armor.ts'
import {clamp} from './route.ts'
export function ascent(main:any,emit:(k:string,v?:any)=>void,finish:()=>void){
 const s={push:0,paid:false,x:1,y:0,v:0,t:0,ledge:0,hold:0,power:3,coins:3,plate:false,soup:0,crumble:0,anchor:0,fall:0,rock:0,warning:0,chain:false,kick:0,aim:false,angle:0,flight:0,px:0,py:0,dx:0,dy:0,slide:false,distance:0,done:false,tip:'',stars:0,grace:0,soft:0,weight:0,force:0}
 const wagon=()=>6.3+Math.sin(s.t*2)*1.1
 const chain=()=>4+Math.sin(2*s.t)*1.6
 const windMarkers=[
  {bottom:6,height:6.8,strength:.72,phase:0},
  {bottom:8.65,height:9.55,strength:1.25,phase:Math.PI/2}
 ]
 function wind(height=s.y){
  for(let i=windMarkers.length-1;i>=0;i--){
   const band=windMarkers[i]
   if(height>=band.bottom)return Math.sin(2*s.t+band.phase)*band.strength
  }
  return 0
 }
 const platforms=()=>[
  [4,0,8],[2,1.8-s.weight,2.6],[4,3.6+s.weight,3],[5.8,5.4,2.7],[4,7.2,3],[2.2,9,2.8],[4,10.8,3.2]]
 function refuge(){
  const platform=platforms()[s.ledge]
  if(!platform)return null
  const [center,height,width]=platform
  const side=s.x>=s.rock?1:-1
  const preferred=clamp(s.rock+side*1.13,center-width/2+.35,center+width/2-.35)
  const x=Math.abs(preferred-s.rock)>.75?preferred:
   clamp(s.rock-side*1.13,center-width/2+.35,center+width/2-.35)
  return Math.abs(x-s.rock)>.75?{x,height}:null
 }
 const say=(msg:string)=>{if(s.tip!==msg){s.tip=msg;emit('speak',msg)}}
 function restore(why:string,fall=false){
  const result=fall?resolveHeartHit(main,emit,true):null
  if(result==='ended'){s.done=true;return}
  if(!result||result==='heart')emit('impact',why+' · '+(s.anchor?'Vuelve a la lámpara':'Vuelve a la cocina'))
  s.aim=false;s.hold=s.force=s.warning=s.fall=0
  s.ledge=s.anchor;s.x=platforms()[s.ledge][0];s.y=platforms()[s.ledge][1];s.v=s.kick=s.crumble=0;s.chain=false;s.grace=2;if(!result||result==='heart')emit('bad')
 }
 function jump(){
  if(s.done||s.aim||s.flight)return
  if(s.slide){if(!s.y)s.v=9.2;return}
  if(s.chain){s.chain=false;s.kick=Math.abs(Math.sin(s.t*2))>.86?-Math.sign(Math.sin(s.t*2))*4:1.5*Math.cos(s.t*2);s.v=9;s.ledge=-1;return}
  if(s.ledge<0)return
  const high=s.hold>.38&&s.power>0
  if(high)s.power--
  s.v=high?11:8.8;s.ledge=-1;s.hold=0;emit('jump')
 }
 function down(){
  if(s.done||s.slide||s.flight)return
  if(s.ledge===0){if(!s.plate||s.soup<3)emit('good');s.plate=true;s.soup=3;return}
  if(s.ledge===2&&s.coins>=2&&!s.anchor){s.anchor=2;s.paid=true;s.coins-=2;emit('burst','Lámpara encendida · −2');return}
  if(s.ledge===3&&!s.chain){s.chain=true;return}
  if(s.ledge===1&&Math.abs(s.x-2)<.6){s.x=4;s.y=platforms()[2][1];s.ledge=2;s.v=0;emit('good');return}
  if(s.ledge===6){
   if(!s.soup){s.anchor=0;restore('Falta sopa');return}
   if(!s.aim){s.aim=true;s.angle=.66;s.force=s.hold=0;return}
   const force=5+s.force*4
   s.px=s.x;s.py=11.6;s.dx=force*Math.cos(s.angle);s.dy=force*Math.sin(s.angle);s.flight=.001;s.aim=false
  }
 }
 function step(dt:number,axis:number,held:boolean){
  if(s.done)return
  s.t+=dt;s.push=axis;s.grace-=dt;s.hold=held?s.hold+dt:0;if(s.aim&&held&&s.hold>.18)s.force=Math.min(1,(s.hold-.18)/.82)
  if(s.slide){
   say('Frena con Acción. Salta las grietas y recoge los tres sellos.')
   s.distance+=dt*(held?3:6);s.x=clamp(s.x+axis*dt*5,0,8);s.v-=20*dt;s.y=Math.max(0,s.y+s.v*dt)
   for(let j=0;j<3;j++){
    const d=s.distance-6-j*8
    if(d>0&&d<1.4&&!s.y){
     const result=resolveHeartHit(main,emit,true)
     if(result==='ended'){s.done=true;return}
     if(result==='heart'){s.distance=3+j*8;s.stars&=(1<<j)-1;emit('impact','Grieta · Salta');emit('bad')}
     else s.distance=7.5+j*8
    }
    if(Math.abs(d)<1&&Math.abs(s.x-(j%2?6:2))<1&&s.y>.3){if(!(s.stars&1<<j))emit('gem');s.stars|=1<<j}
   }
   if(s.distance>29){s.done=true;main.coins+=s.coins+s.soup*3+(s.paid?0:5);if(!s.paid)emit('burst','Sin lámpara +5');if(s.stars===7)main.shield++;if(s.soft>=2)main.hints=(main.hints||0)+1;emit('good');finish()}
   return
  }
  if(s.flight){
   s.flight+=dt;s.dy-=18*dt;s.py+=s.dy*dt;s.px+=s.dx*dt
   if(s.py<10.8){
    s.flight=0
    if(Math.abs(s.px-wagon())<1){s.slide=true;s.y=s.v=0;emit('good')}
    else{s.anchor=0;s.soup=0;s.plate=false;restore('El plato no llegó al carro')}
   }return
  }
  if(s.aim){
   s.angle=clamp(s.angle-axis*dt,.24,1.3)
   say('Ajusta el ángulo. Mantén Acción para cargar, suelta y pulsa para lanzar.')
  }else say(s.ledge===0?s.plate?'Mantén Acción y toca para saltar alto.':'Toma el plato de sopa · Acción':s.ledge===6?'Pulsa Acción para apuntar. Sin sopa, vuelve a la cocina.':s.chain?'Toca en el extremo de la cadena para soltarte.':s.ledge===2?s.anchor?'Lámpara encendida · Salta':'Enciende la lámpara · Acción · 2 monedas':'Cae con Acción para no derramar la sopa. Evita las piedras.')
  if(s.warning<=0&&s.fall<=0){s.warning=1;s.rock=Math.round(s.x);emit('wood');emit('callout','¡Cae!')}
  if(s.warning>0){s.warning-=dt;if(s.warning<=0)s.fall=s.y+4}
  else{
   s.fall-=dt*5*(main.stats.enemySlow||1)
   if(Math.abs(s.fall-s.y-.6)<.38&&Math.abs(s.rock-s.x)<.47&&s.grace<=0){
    const result=resolveHeartHit(main,emit)
    if(result==='ended'){s.done=true;return}
    if(result==='shield')s.grace=2
    else{s.aim=false;restore('Roca');return}
   }
  }
  if(s.chain){s.x=chain();s.y=5.6+Math.abs(Math.sin(s.t*2))*.5;return}
  if(s.aim)return
  s.x=clamp(s.x+(axis*4+s.kick+(s.y>6&&s.ledge<0?wind():0))*dt,.1,7.9)
  s.kick*=Math.pow(.992,dt*120)
  if(s.ledge===1||s.ledge===2){
   s.weight=clamp(s.weight+dt*((s.ledge===2?-1:1)*(s.plate?1:-.5)),-.3,.38)
   s.y=platforms()[s.ledge][1]
  }
  const p=platforms()
  if(s.ledge>=0){
   if(s.ledge===2||s.ledge===0||s.ledge===5)s.power=3
   if(s.ledge===4){s.crumble+=dt;if(s.crumble>1.5){restore('Se rompió la cornisa',true);return}}
   if(Math.abs(s.x-p[s.ledge][0])>p[s.ledge][2]/2)s.ledge=-1
   else return
  }
  const prev=s.y;s.v-=20*dt;s.y+=s.v*dt
  for(let i=p.length-1;i>=0;i--){
   const [x,y,width]=p[i]
   if(s.v<0&&prev>=y&&s.y<=y&&Math.abs(s.x-x)<=width/2){
    if(s.v< -8&&s.soup){if(held)s.soft++;else {s.soup--;emit('impact','Sopa derramada · Mantén Acción al caer')}}
    s.ledge=i;s.y=y;s.v=0;s.kick=0;s.crumble=0;break
   }
  }
  if(s.y< -1)restore('Caída',true)
 }
 return {s,wagon,platforms,wind,windMarkers,refuge,step,down,jump,get tip(){return s.tip},trail:{name:'La subida'},index:0}
}
export function paintAscent(c:CanvasRenderingContext2D,g:ReturnType<typeof ascent>,main:any,w:number,h:number){
 const {s,platforms,wagon,wind,windMarkers,refuge}=g,{box,at,draw,text,line,oval,poly}=ink(c)
 const u=Math.min(w/8.6,h/8),X=(x:number)=>w/2+(x-4)*u,climbed=(s.slide?0:Math.max(0,s.y-.4))*u,rise=Math.max(0,headroom(w,h,u)-(.7*h+climbed-s.y*u)),Y=(y:number)=>.7*h+climbed+rise-y*u
 box(0,0,w,h,'#859eb4')
 const land=painter?.back(c,w,h,main.level,0,s.x*u*.1,Math.min(1,s.y/12))
 if(!land&&!world('backdrop',c,w,h,main.level,s.x,false,true)) for(let i=0;i<9;i++){const x=i*w/8;poly(i%2?'#66637d':'#63586b',x-w*.25,h,x,h*(.23+.22*Math.sin(i*13)),x+w*.25,h)}
 const icon=(x:number,y:number,k:string)=>at(X(x),Y(y),u*.012,()=>draw(k,s.t))
 if(s.slide){
  const top=4.7,k=(y:number)=>clamp((top-y)/top,0,2.2),S=(x:number,y:number)=>w/2+(x-4)*u*k(y) // the slope runs away from us: far things are small and close together
  const slope=painter?.lane(c,3,w,h,{l:S(1,top-.35),r:S(7,top-.35),y:Y(top-.35)},{l:S(1,-4),r:S(7,-4),y:Y(-4)},s.distance,Y(0),-.55*u,6)
  if(!slope)box(0,Y(0),w,h,'#d59452')
  for(let j=2;j>=0;j--){
   const y=(6+j*8-s.distance)*.55
   if(y>top-.4||y<-5)continue
   const q=slope?k(y):1
   if(!painter?.rift(c,'lava',0,Y(y),w,u*.95*q,j*170))box(0,Y(y),w,u,'#34283f')
   if(caption('¡Salta!')&&y>-.6)text('¡Salta!',w/2,Y(y)-6,18*Math.max(.7,q))
   if(!(s.stars&1<<j))at(S(j%2?6:2,y),Y(y)-u*.1,u*.012*q,()=>draw('coin',s.t))
  }
 }else{
  const labels=['plato','firme','descansa','balancea','frágil','descansa','lanza']
  for(const [i,[x,y,width]] of platforms().entries()){
   if(painter?.slab(c,X(x-width/2),Y(y),u*width,u*.58,u,main.level,0)){if(i===4){c.save();c.globalAlpha=.35;box(X(x-width/2),Y(y),u*width,u*.2,'#ff5a32',6);c.restore()}}else{
   world("platform",c,X(x-width/2),Y(y),u*width,u*.58,u,i===4?"#ad5f37":"#986240");box(X(x-width/2),Y(y),u*width,u*.58,i===4?'#ad5f37':'#674439',6)
   box(X(x-width/2),Y(y),u*width,5,'#f6c67f')}
   text(labels[i],X(x),Y(y)+19,13)
  }
  line('#debc71',4,X(2),Y(1.8-s.weight),X(2),Y(4.2));text('fija',X(2),Y(4.3),13,'#fff4af');line('#dfbb82',3,X(2),Y(1.8-s.weight),X(2),Y(4.8),X(4),Y(4.8),X(4),Y(3.6+s.weight));if(!s.plate)icon(1,0,'soup')
  icon(4,3.6+s.weight,s.anchor?'lamp':'darkLamp');icon(wagon(),10.8,'wagon')
  line('#29243d',4,X(4),Y(8.9),X(s.chain?s.x:4+1.6*Math.sin(2*s.t)),Y(s.chain?s.y+1:6.2))
  if(s.warning>0){
   const alcove=refuge()
   const x=X(s.rock),side=alcove?Math.sign(alcove.x-s.rock):s.x>=4?-1:1
   if(alcove){
    const door=X(alcove.x),floor=Y(alcove.height)
    box(door-u*.32,floor-u*.77,u*.64,u*.77,'#1a494f',u*.24)
    box(door-u*.26,floor-u*.66,u*.52,u*.66,'#344d5c',u*.18)
    text('refugio',door,floor-u*.88,11,'#dcffff')
   }
   box(x-u*.47,0,u*.94,Y(s.y),'#a12e2740')
   if(caption('¡Cae!')){box(x-32,h*.33-21,64,28,'#552330',6);text('¡Cae!',x,h*.33,17,'#ffe98b')}
   text(side>0?'››':'‹‹',x+side*u,h*.33,23,'#fff6c0')
  }
  if(s.fall>0)icon(s.rock,s.fall,'rock')
  for(const [index,band] of windMarkers.entries()){
   const v=wind(band.height)
   const x=index===0?1:6.9
   const a=X(x),y=Y(band.height)
   line('#352f43',3,a,y,a,y+u*.75)
   poly(index===0?'#ebc86d':'#ea6245',a,y,a+u*v,y+u*.22,a,y+u*.44)
   text(index===0?'viento suave':'viento fuerte',a,y-6,12,'#fffad1')
  }
  if(s.ledge===4)text('¡Salta! '+Math.max(0,1.5-s.crumble).toFixed(1),X(4),Y(8.9),15,'#fff1aa')
  if(s.aim){for(let j=1;j<10;j++){const t=j*.075,v=5+4*s.force;oval(X(s.x+t*v*Math.cos(s.angle)),Y(11.6+t*v*Math.sin(s.angle)-9*t*t),3,3,'#fff4ad')}}
  if(s.aim)line('#ffd075',5,X(s.x),Y(s.y+.8),X(s.x+2*Math.cos(s.angle)),Y(s.y+.8+2*Math.sin(s.angle)))
  if(s.flight)icon(s.px,s.py,'plate')
 }
 at(X(s.x),Y(s.y),u*.014,()=>{const go=stride(s,s.x,s.t,s.aim||s.chain?0:s.push);c.scale(s.aim||s.slide?1:go.dir,1);if(!robe(c,{...main,clock:s.t,y:s.y,ground:s.slide?!s.y:s.ledge>=0,v:s.v,vx:s.slide?1:go.vx},!!s.slide))draw('runner',s.t)})
 if(s.plate&&!s.flight&&!s.slide)icon(s.x+.4,s.y+1,'plate')
 const board=s.slide?'Sellos '+s.stars.toString(2).replace(/0/g,'').length+' / 3 · '+Math.floor(s.distance)+' / 29':'Fuerza '+s.power+'   ·   Sopa '+s.soup+'   ·   Carga '+Math.min(100,Math.floor((s.aim?s.force:s.hold)*100))+'%'
 if(signFilter)status(c,w,h,board)
 else if(caption(board)){box(w*.12,h*.8,w*.76,33,'#302740',12);text(board,w/2,h*.8+22,14)}
}
