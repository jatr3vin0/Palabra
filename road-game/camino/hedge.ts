import {robe,stride} from './costume.ts'
import {resolveHeartHit,wrongAnswer} from './armor.ts'
import {ink,world,caption,headroom,status,signFilter,painter} from './art.ts'
import {clamp} from './route.ts'
export function hedgeRun(main:any,emit:(k:string,v?:any)=>void,finish:()=>void){
 const s={push:0,face:1,closed:0,deaths:0,returnPit:false,joining:false,x:0,y:0,v:0,t:0,left:90,pack:true,bag:0,track:0,spin:0,cut:false,mobs:0,plug:false,stone:false,notes:0,demo:0,played:-1,gold:0,gem:false,hp:3,round:0,side:1,clear:false,done:false,tip:'',shield:0,arm:false,hiss:0,clock:false,teeth:false,perfect:true,back:false,bridge:0}
 const tune=[1,3,2]
 const near=(x:number)=>Math.abs(s.x-x)<.85
 const bossCue=()=>(s.side===1)!==(s.hp===2)?'¡Izquierda!':'¡Derecha!'
 function damage(x:number){
  if(s.shield>0)return
  s.shield=1.25;s.perfect=false
  const result=resolveHeartHit(main,emit)
  if(result==='ended'){s.done=true;return}
  if(result==='shield')return
  s.x=x;s.left-=3;emit('impact',x===30?'Guardia · Cambia de lado · −3 s':x===6?'Espinas · Salta · −3 s':x===10.5?'Bichos · Gira · −3 s':s.track===1?'Pozo · Salta · −3 s':'Gira cuando se abra · −3 s');emit('bad')
 }
 function down(){
  if(s.done)return
  if(s.track===0&&s.x===0){s.spin=.4;return}
  if(near(14)&&s.stone){s.plug=true;s.mobs=0;s.gold+=4;s.stone=false;emit('burst','Madriguera cerrada · +4');return}
  if(near(11)&&!s.plug){s.stone=true;emit('coin');return}
  if(s.x>=16.15&&s.pack){s.pack=false;s.bag=s.x;emit('burst','Carga entregada');return}
  if(!s.pack&&near(s.bag)&&s.x<18){s.pack=true;s.bag=0;emit('coin');return}
  if(s.x>=19&&s.notes<3&&(near(20)||s.x>=26.9)){s.demo=2.4;s.played=-1;return}
  s.spin=.45
 }
 function jump(){
  if(s.done||s.y>0)return
  s.v=s.pack?7:9;emit('jump')
  if(s.x>20&&s.notes<3&&s.demo<=0){
   const n=Math.round((s.x-20)/2)
   if(n>=1&&n<=3&&near(20+n*2)){
    emit('pitch',n)
    if(tune[s.notes]===n){
     s.notes++
     s.gold++
     emit('good')
    }else{
     s.perfect=false
     if(!main.engaged){
      s.gold-=s.notes
      s.notes=0
     }
     if(wrongAnswer(main,emit,'Nota equivocada'))s.done=true
    }
   }
  }
  if(near(10)&&s.back&&s.returnPit&&s.track>0&&s.x>10.25&&!s.gem){s.gem=true;main.shards=Math.min(3,main.shards+1);emit('gem')}
 }
 function step(dt:number,axis:number,held:boolean){
  if(s.done)return
  s.t+=dt;s.spin-=dt;s.shield-=dt
  if(s.notes===3||s.x<19)s.left-=dt*(s.x>11&&s.x<16?2:1)
  if(s.closed>0){s.closed-=dt;s.left=90;return}
  if(s.left<=0){s.closed=1.4;s.deaths++;s.round=s.hiss=s.y=s.v=s.spin=s.shield=0;s.side=1;s.returnPit=false;s.joining=false;emit('impact','Puerta cerrada · Vuelve al cruce');emit('bad');s.left=90;s.x=0;s.track=0;s.perfect=false;s.pack=true;s.gold=0;s.back=false;s.bridge=0;s.clock=false;s.notes=0;s.demo=0;s.played=-1;s.hp=3;s.arm=false;s.cut=false;s.clear=false;s.plug=false;s.bag=0;s.teeth=false;s.stone=false;s.mobs=0;return}
  s.push=axis;if(axis)s.face=Math.sign(axis)
  s.v-=20*dt;s.y=Math.max(0,s.y+s.v*dt)
  if(!s.track&&axis)s.track=Math.sign(axis)
  if(s.joining){
   if(axis>=0)s.joining=false
   else axis=0
  }
  const prev=s.x
  s.x=clamp(s.x+dt*axis*4*(s.track===-1&&s.x<10?-1:1),0,s.pack?17.35:s.notes<3?27:33)
  if(s.x>13)s.back=true
  if(s.back&&prev>10.85&&s.x<=10.85)s.returnPit=true
  
  if(s.track===-1&&prev<10&&s.x>=10){
   s.track=2
   s.x=10.3
   s.joining=true
  }
  if(s.track===-1&&!s.arm&&near(4+.7*Math.sin(s.t*3))){
   if(s.spin>0&&Math.sin(s.t*4)>0){s.arm=true;s.gold+=4}
   else if(!s.y&&s.x>4)damage(1)
  }
  if(s.track===1){
   for(const x of [3,7])if(Math.abs(x-s.x)<.65&&!s.y)damage(x-1.5)
  }
  if(near(6)&&s.spin>0&&!s.clock){s.left+=10;s.clock=true;s.gold++;emit('burst','Reloj · +10 s')}
  if(near(8.8)&&!s.teeth&&!s.y){
   if(!s.hiss){s.hiss=.42;emit('buzz')}
  }
  if(s.hiss>0&&(s.hiss-=dt)<=0){s.teeth=true;emit('blast',{strike:false});if(near(8.8)&&s.y<.5)damage(6)}
  if(s.x>=10&&s.x<17&&!s.plug){
   s.mobs+=dt*(main.stats.enemySlow||1)
   if(s.mobs>2&&s.spin>0&&Math.abs(s.x-14)*(3-s.mobs)/1.5<1){s.mobs=0;s.gold++}
   if(s.mobs>3){s.mobs=0;if(!s.y)damage(10.5)}
   if(s.x>12&&s.x<12.2&&s.y>.6&&!s.cut){s.cut=true;s.bridge=.95;s.gold+=2}
  }
  if(s.bridge>0){
   s.bridge-=dt
   if(s.x>=15.5){s.bridge=0;s.x=23;s.bag=12;s.pack=false;s.gold+=3;s.stone=false;s.demo=2.4;s.played=-1;emit('burst','Atajo · +3')}
   else if(s.bridge<=0){
    const result=resolveHeartHit(main,emit,true)
    if(result==='ended'){s.done=true;return}
    s.perfect=false;s.deaths++;s.x=0;s.track=0;s.left-=10;s.gold=0;s.pack=true;s.cut=s.arm=s.teeth=s.clock=s.stone=s.back=s.returnPit=false;s.mobs=s.hiss=s.y=s.v=0;emit('impact','Caída · Vuelve al cruce · −10 s');emit('bad')}
  }
  if(prev<19&&s.x>=19&&s.notes<3){s.demo=2.4;s.played=-1}
  if(s.demo>0){
   s.demo-=dt;const i=Math.floor((2.4-s.demo)/.8)
   if(i<3&&s.played!==i){s.played=i;emit('pitch',tune[i])}
  }
  if(s.x>=28){
   const priorRound=s.round
   s.round+=dt*(main.stats.enemySlow||1)
   if(priorRound<.32&&s.round>=.32)emit('callout',bossCue())
   if(s.round>2){
    if((s.x-30.5)*s.side<0&&s.spin>0){s.hp--;s.gold+=3;emit('good')}
    else damage(30)
    s.side*=-1;s.round=0
   }
   if(!s.hp){main.coins+=s.gold+(s.perfect?8:0);if(s.perfect)main.hints=(main.hints||0)+1;s.done=true;finish();return}
  }
  const msg=!s.track?'Izquierda para luchar. Derecha para saltar.':s.joining?
   'Los caminos se unen. Suelta y gira a la derecha.':s.x<10?s.track===-1?s.arm?'Sigue a la izquierda hasta la curva.':'Gira con Acción cuando se abra.':'Salta los dos pozos y las espinas.':s.x<16?s.plug?'Sigue hacia la puerta':s.stone?'Tapa la madriguera · Acción':'Toma la piedra · Acción':s.pack?'Deja la carga con Acción ante la puerta estrecha.':s.notes<3&&s.x<=27?s.demo>0?'Escucha el violín.':s.x>=26.9?'Repite con Acción o vuelve a las notas.':'Salta en las notas. Acción junto al violín repite.':s.x<28?'Cruza el puente.':bossCue()+' Mira los pies. Esquiva y gira cuando ataque.'
  if(s.tip!==msg){s.tip=msg;emit('speak',msg)}
 }
 return {s,step,down,jump,tune,get tip(){return s.tip},trail:{name:'El seto'},index:0}
}
export function paintHedge(c:CanvasRenderingContext2D,g:ReturnType<typeof hedgeRun>,main:any,w:number,h:number){
 const {s,tune}=g,{box,at,draw,text,oval,line}=ink(c)
 const u=Math.min(w/10,h/7),floor=Math.max(h*.69,s.y*u+headroom(w,h,u)),X=(n:number)=>w/2+(n-s.x)*u*(s.track===-1?-1:1)
 const fast=s.x>11&&s.x<16&&(s.notes===3||s.x<19) // the clock runs twice as fast here
 box(0,0,w,h,'#8bcabf')
 const land=painter?.back(c,w,h,main.level,0,s.x*u*.25,0)
 if(!land&&!world('backdrop',c,w,h,main.level,s.x,false,true)) for(let i=-6;i<42;i++){oval(X(i),floor,u,u*(2+.5*Math.cos(i*7)),'#276253');oval(X(i),floor,u,u*1.6,'#438353')}
 if(!painter?.slab(c,-u,floor,w+2*u,h,u,main.level,s.x*u*(s.track===-1?-1:1))){box(0,floor,w,h,'#6c463b');box(0,floor,w,9,'#e1b961')}
 const icon=(x:number,k:string,label='',y=0)=>{
  at(X(x),floor-y*u,u*.011,()=>draw(k,s.t))
  if(label){if(caption(label)){box(X(x)-32,floor-(y+1.65)*u,64,22,'#22233e',5);text(label,X(x),floor-(y+1.65)*u+16,13)}}
 }
 if(!s.track){icon(-3,'guard','lucha');icon(3,'hill','salta')}
 else{
  if(s.track===1)for(const x of [3,7])box(X(x)-.65*u,floor,1.3*u,h,'#17202c')
  if(s.track===-1&&!s.arm){
   const ax=4+.7*Math.sin(s.t*3)
   oval(X(ax),floor-.5*u,.64*u,.54*u,'#442c31')
   for(let j=0;j<4;j++)oval(X(ax+.14*j-.25),floor-.6*u,.15*u,.42*u,'#ab7553')
   if(Math.sin(s.t*4)>0)oval(X(ax+.52),floor-.35*u,.33*u,.22*u,'#deb379')
   line('#f7ce81',3,X(ax),floor-.5*u,X(ax+.48*Math.cos(s.t*9)),floor-(.5+.48*Math.sin(s.t*9))*u);icon(ax,'coin',Math.sin(s.t*4)>0?'¡ahora!':'espera')
  }
  if(!s.clock){icon(6,'crate');icon(6,'clock','seguro',.58)}
  if(!s.teeth){icon(8.8,'crate');icon(8.8,'thorn',s.hiss>0?'¡sssss!':'peligro',.45)}
  if(!s.gem&&s.back){oval(X(10.5),floor,.58*u,.16*u,'#24122d');icon(10.5,'star','vuelve',1)}
  if(!s.plug){if(!s.stone)icon(11,'rock','atajo');icon(14,'burrow','tapa');if(s.mobs>1.5){const m=14+(s.x-14)*clamp((s.mobs-1.5)/1.5,0,1)
    oval(X(m),floor-.38*u,.5*u,.47*u,'#593226');oval(X(m),floor-.36*u,.33*u,.22*u,'#c88e67')
    for(const i of [-1,1])oval(X(m+i*.15),floor-.6*u,.06*u,.07*u,'#fff5ae')}}
  if(!s.pack)icon(s.bag,'basket')
  if(s.joining)icon(11.3,'flag','derecha',1.1)
  if(fast&&!signFilter)text('prisa ×2',w*.5,h*.18,15,'#fff7c2')
  icon(18,'door','estrecha')
  for(let j=0;j<s.notes;j++)box(X(27+j*.68),floor,u*.7,14,'#eca939')
  icon(20,'violin')
  for(let n=1;n<=3;n++)icon(20+2*n,'note',['','do','mi','sol'][n],s.demo>0&&tune[s.played]===n?1:.1)
  if(s.notes<3){
   box(X(27+s.notes*.68),floor,u*(2-s.notes*.68),h,'#121a30')
   if(s.x>=26.9)icon(27,'lock','repite',1.4)
   if(s.x>=19){
    const note=tune[Math.max(0,s.played)]
    const hint=s.demo>0?'Escucha · '+['','do','mi','sol'][note]:'Repite la melodía'
    text(hint,w/2,h*.24,18,'#fff4b4')
   }
  }
  if(s.bridge>0)box(X(12),floor,u*4*s.bridge,12,'#ffb94f');icon(30.5,'guard','×'+s.hp,1.6);oval(X(30.5+s.side*.6),floor-u*1.5,u*.3,u*.14,'#eec884');line('#fe9841',7,X(30.5),floor-u*1.6,X(30.5+s.side),floor-u*(1.6-.7*s.round))
 }
 if(s.closed>0)text('Puerta cerrada',w/2,h*.28,22,'#fff')
 at(X(s.x),floor-s.y*u,u*.014,()=>{c.scale(s.face,1);if(!robe(c,{...main,clock:s.t,v:s.v,ground:!s.y,vx:stride(s,s.x,s.t,s.push).vx,front:false,spin:s.spin}))draw('runner',s.t)})
 if(s.pack||s.stone)icon(s.x-.35,s.stone?'rock':'basket','',s.y+.5)
 const score=caption(Math.ceil(s.left)+' s   ·   '+s.notes+'/3 notas   ·   '+s.gold+' monedas');if(signFilter)status(c,w,h,Math.ceil(s.left)+' s'+(fast?' · prisa ×2':'')+' · '+s.notes+'/3 notas');else if(score){box(w*.1,h*.8,w*.8,34,'#232844',10);text(score,w/2,h*.8+22,14)}
}
