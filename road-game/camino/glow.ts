import {scene} from './scene.ts'
import {clamp} from './route.ts'

const leafBases=[2.31,5.08,7.79]
const fruitTrees=[2.08,3.03,4.03]
const codes=['L','U','Z']
const fishDelay=.66, fishStart=1.31, fishEnd=2.17
const currentBreak=4.48
const highBank=8.73

export function glowAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,say,near,gain,hit,win,note,emit}=g
 main.hints??=0;main.shield??=0
 let raftSpeed=0,poleTime=0,spin=0,spins=0,dockHits=0,fruit=0,delivered=0,gapFalls=0
 let leafPhase=0,leafRide=-1,onLedge=false,swimming=false,wet=0,rockHits=0,leafDrops=0,current=0
 let combo=0,ordered=0,letterCoins=0
 let dropChoice=-1,drop=0,landed=false,treasure=false,fishHits=0,fishCue=-1,rainCue=-1
 let light=1.05,wind=0,screened=false,charge=0,defenses=0,lampHits=0
 const picked=new Set<number>(), harvested=new Set<number>()
 let weather=0,rain=false,rainWarn=false,waterHeight=0
 s.sky='#719cab';s.ground='#24617d';s.pace=0;s.x=1.16

 function turn(room:number,x=1){
  s.room=room;s.x=x;s.y=s.v=s.vx=s.a=0;s.pace=1;s.rise=0
  swimming=false;leafRide=-1;onLedge=false;current=0;fishCue=-1;rainCue=-1;rain=rainWarn=false
  if(room===0){s.pace=0;raftSpeed=0;poleTime=spin=0}
 }
 function loadWord(){return fruit===0?'Ligero':fruit===1?'Fruta · 1':'Pesado · '+fruit}
 function updateFruit(){s.art=fruit?'apple':''}
 const ordinaryJump=g.jump
 g.jump=()=>{
  if((leafRide>=0||onLedge)&&s.room===1){
   const base=onLedge?.72:leafPoint(leafRide).y
   s.y=Math.max(.15,base);s.v=fruit?Math.max(4.9,8.15-fruit*.98):8.15;s.tap=true
   leafRide=-1;onLedge=false;emit('jump')
  }else{
   ordinaryJump()
   if(s.y===0&&s.v>0&&fruit)s.v=8-fruit*.99
   if(swimming&&s.y===0&&s.v>0)s.v=Math.min(s.v,5.75)
  }
 }
 function leafPoint(i:number){
  const phase=leafPhase+i*1.13
  const x=leafBases[i]+Math.sin(phase*.52+i)*.23
  const y=.42+Math.sin(phase)*.4
  return {x,y,rising:Math.cos(phase)>.10,under:y<(.17+waterHeight*.77)}
 }
 function escapeWater(reason:string){
  if(s.inv>0)return
  const shore=s.x<currentBreak?1.13:7.72
  hit(shore)
  if(s.inv>0){rockHits++;note(reason);emit('impact','Roca de río')}
 }
 function updateWeather(dt:number){
  weather=s.a%10
  rainWarn=weather>=1.52&&weather<4.52
  rain=weather>=4.52&&weather<7.76
  const cycle=Math.floor(s.a/10)
  if(rainWarn&&cycle!==rainCue){rainCue=cycle;emit('callout','¡Ya llueve!')}
  waterHeight=clamp(waterHeight+(rain?1.3:-.69)*dt,0,.38)
  leafPhase+=dt*(rain?3.18:1.66)
 }
 function fishBody(){
  const clock=s.a%3.47
  const part=clamp((clock-fishStart)/(fishEnd-fishStart),0,1)
  const route=s.room===1?[4.7,7.48]:s.room===2?[2.03,4.28]:[9.21,6.74]
  return {x:route[0]+(route[1]-route[0])*part,y:.12+Math.sin(part*Math.PI)*(s.room===4?.73:1.32),
   rising:part<.5,warning:clock>=fishDelay&&clock<fishStart,active:clock>=fishStart&&clock<fishEnd,
   from:route[0],to:route[1],part,clock}
 }
 function checkFish(finishing=false){
  const f=fishBody()
  const cycle=Math.floor(s.a/3.47)
  if(f.warning&&fishCue!==cycle){fishCue=cycle;emit('callout','¡Un pez!');emit('splash')}
  if(f.active&&near(f.x,finishing?.48:.42)&&Math.abs(s.y+.37-f.y)<.59&&s.inv<=0){
   fishHits++
   if(finishing){lampHits++;charge=Math.max(0,charge-.84);light=clamp(light-.84,1,9.3)}
   hit(finishing?6.48:s.room===2?1.67:4.61)
   note(finishing?'Pez · Perdió fuerza el farol':'Pez · Espera su salto');emit('impact','Pez')
  }
  return f
 }
 function collectLetter(i:number){
  if(picked.has(i))return
  picked.add(i)
  const expected=ordered
  const correct=i===expected
  const bonus=correct?++combo:1
  if(!correct){combo=0;note('Sin cadena · Sigue con '+codes[expected])}
  else note(codes[i]+' · Cadena ×'+combo)
  letterCoins+=bonus;gain(bonus)
  while(picked.has(ordered))ordered++
 }
 function updateEscort(dt:number,finishing=false){
  const gust=Math.sin(s.a*1.68)
  wind=Math.abs(gust)>.33?gust:0
  const distance=s.x-light
  screened=wind!==0&&distance*wind<0&&Math.abs(distance)<1.28
  const follow=clamp(distance*(finishing?1.88:1.46),-2.04,2.04)
  light=clamp(light+dt*(follow+(screened?0:wind*(finishing?1.46:3.15))),.43,9.3)
  if(!finishing&&s.x>8.7&&light>8.08&&s.y<.28){turn(4,6.55);light=6.73;note('Ya llegó · Enciende el farol')}
 }
 g.logic=dt=>{
  if(s.room===0||s.room===1)updateWeather(dt)
  else if(waterHeight>0)waterHeight=Math.max(0,waterHeight-dt*.69)
  if(s.room===0){
   s.score=loadWord()+' · '+(spin>0?'¡Giro!':s.axis<0?'Izquierda':s.axis>0?'Derecha':'Balsa')
   say('Rema hacia los juncos. Acción para amarrar en el huerto.')
   if(s.axis&&!s.held) poleTime+=dt
   else poleTime=Math.max(0,poleTime-dt*2.1)
   if(poleTime>1.26&&spin<=0){
    spin=.76;spins++;poleTime=0;raftSpeed*=-.67;note('¡Giro! · Suelta el remo');emit('wood')
   }
   if(spin>0)spin-=dt
   ;(s as any).spin=s.room===0?spin:0 // the shared whirl of costume.ts
   const force=spin>0?s.axis*-1.8:s.axis*9.5
   raftSpeed=clamp((raftSpeed+force*dt)*Math.exp(-(s.held?5.3:1.36)*dt),-4.85,4.85)
   s.x=clamp(s.x+raftSpeed*dt,.49,9.55)
   if(s.action&&near(3.32,.75)){
    if(Math.abs(raftSpeed)>1.9||spin>0){
     dockHits++;raftSpeed*=-.56;hit(1.64);note('Rama · Acércate despacio');emit('impact','Muelle')
    }else{turn(5,1.05);note('Huerto · Fruta para la cesta');emit('wood')}
   }else if(s.x>9.13){turn(1,1.09);note('Cruza las hojas')}
  }else if(s.room===5){
   s.score=loadWord()
   say('Recoge fruta. Déjala en la cesta antes de saltar el canal.')
   for(let i=0;i<fruitTrees.length;i++){
    if(!harvested.has(i)&&s.action&&near(fruitTrees[i],.43)){
     harvested.add(i);fruit++;updateFruit();note(loadWord());emit('wood')
    }
   }
   if(s.action&&near(4.73,.43)&&fruit){
    delivered+=fruit;gain(fruit*3);note('Fruta entregada · +'+fruit*3);fruit=0;updateFruit();emit('bell')
   }
   if(s.x>5.28&&s.x<8.07&&s.y<.043&&s.v<=0){
    gapFalls++;s.x=4.78;s.y=s.v=0;note('Salto corto · Vuelve al huerto');emit('splash')
   }
   if(s.x>9.16){turn(0,6.32);note('De vuelta a la balsa');emit('wood')}
   if(s.x<.36){turn(0,3.49);note('Regreso al muelle')}
  }else if(s.room===1){
   s.score=(picked.size?[...picked].map(i=>codes[i]).join(' · ')+'   ':'')+(rain?'Lluvia':'Cruza el río')
   say(picked.size===3?'LUZ · Llega a la orilla.':'Salta a las hojas al subir. Recoge L, U y Z.')
   let landing=-1
   for(let i=0;i<leafBases.length;i++){
    const b=leafPoint(i)
    if(!b.under&&near(b.x,.76)&&s.v<=0&&s.y>=b.y-.15&&s.y<b.y+.16)landing=i
   }
   if(leafRide>=0){
    const b=leafPoint(leafRide)
    if(b.under||!near(b.x,.75)){
     if(b.under){leafDrops++;note('¡Se hunde!');emit('splash')}
     leafRide=-1;s.v=-1;s.y=Math.max(0,b.y-.18)
    }else{s.y=b.y;s.v=0}
   }
   if(leafRide<0&&landing>=0){leafRide=landing;s.y=leafPoint(landing).y;s.v=0}
   if(leafRide>=0)collectLetter(leafRide)
   onLedge=near(highBank,.42)&&s.v<=0&&s.y>=.65&&s.y<=.81
   if(onLedge){s.y=.72;s.v=0}
   const waterLeft=1.38,waterRight=9.19
   swimming=!onLedge&&leafRide<0&&s.x>waterLeft&&s.x<waterRight&&s.y<.13+waterHeight*.32&&s.v<.22
   current=0
   if(swimming){
    wet+=dt
    const rate=s.x<currentBreak?-1.31:2.33
    current=rate*(rain?1.68:1)
    s.x=clamp(s.x+(current-s.axis*2.12)*dt,.39,9.68)
    if(s.x<1.57||s.x>8.97)escapeWater('La corriente te llevó a la roca')
   }
   checkFish()
   if(s.x>=9.29&&picked.size===3){turn(2,1.04);note('Cascada · Sin regreso')}
  }else if(s.room===2){
   s.score=landed?(dropChoice===0?'Poza del tesoro':'Poza tranquila'):'Cascada por delante'
   say(landed?'Cruza la poza. El farol está al otro lado.':'Sin regreso. Salta por el tesoro o sigue a la poza tranquila.')
   if(!landed&&dropChoice<0&&s.x>=3.07){
    dropChoice=s.y>.13?0:1;drop=.78;s.pace=0;note(dropChoice===0?'Izquierda · Tesoro y peces':'Derecha · Paso tranquilo')
   }
   if(drop>0){
    drop=Math.max(0,drop-dt)
    s.x+=((dropChoice===0?2.06:5.36)-s.x)*Math.min(1,dt*5)
    s.y=Math.max(s.y,drop*1.94)
    s.rise=-.25*drop
    if(!drop){
     landed=true;s.a=0;s.pace=1;s.y=s.v=0
     emit('splash');note('Sin regreso · Sigue a la derecha')
    }
   }
   if(landed){
    s.x=Math.max(dropChoice===0?1.57:4.63,s.x)
    if(dropChoice===0){
     checkFish()
     if(!treasure&&s.action&&near(3.54,.65)){treasure=true;gain(7);note('Tesoro · +7');emit('bell')}
    }
    if(s.x>8.95){turn(3,1.07);light=.85}
   }
  }else if(s.room===3){
   say('Cúbrela del viento. Guía la luciérnaga entre los juncos.')
   updateEscort(dt)
   s.score=(wind>0?'Viento →':wind<0?'← Viento':'Calma')+(screened?' · Protegida':'')
  }else{
   say('Mantén Acción cerca del farol. Salta cuando llegue el pez.')
   updateEscort(dt,true)
   s.x=Math.max(5.94,s.x)
   const f=checkFish(true)
   if(near(8.06,.68)&&Math.abs(light-8.06)<1.24&&s.held){
    if(f.active&&near(f.x,.72)&&s.y>.7&&s.inv<=0&&f.part>.37&&f.part<.72)defenses++
    charge+=dt*(s.y>.56?.74:1)
   }else charge=Math.max(0,charge-dt*.52)
   s.score='Luz '+Math.min(100,Math.floor(charge/2.62*100))+'%'
   if(charge>=2.62){
    if(wet<.08)main.hints++
    if(combo===3)main.shield++
    gain(5);note('Farol encendido');emit('bell');win()
   }
  }
 }
 g.paint=({icon,rect,label,line,poly,oval,X,Y,u})=>{
  if(s.room!==5){
   rect(0,-.3,10,.32+waterHeight,'#438fa3')
   for(let i=0;i<13;i++){
    const x=(i*.88+s.t*(i%2?.37:-.24)+14)%11-.5
    line('#91bdc1',Math.max(1,u*.037),X(x),Y(.04+waterHeight),X(x+.42),Y(.04+waterHeight))
   }
   if(rain)for(let i=0;i<23;i++){
    const x=(i*.47+s.t*.39)%10,y=(i*.318-s.t*5+900)%5
    line('#c4edf6',Math.max(1,u*.022),X(x),Y(y),X(x+.13),Y(y-.35))
   }
   if(rainWarn)icon('cloud',5.16,3.77,'¡llueve!',1.05)
  }
  if(s.room===0){
   rect(2.57,-.18,1.48,.28,'#61895a');icon('dock',3.32,-.41,'huerto',.69)
   icon('apple',3.32,.32,'fruta',.73)
   icon('raft',s.x,-.55,'',spin>0?.81+.17*Math.cos(spin*15):1)
   const angle=spin>0?Math.sin(spin*16):s.axis||s.dir
   line('#7d5037',u*.075,X(s.x-angle*.3),Y(.78),X(s.x+angle*.69),Y(-.26))
   label(.82,1.92,'izquierda','#32596e');label(8.75,1.92,'derecha','#32596e')
   icon('flag',9.1,0,'río',.7)
  }else if(s.room===5){
   rect(0,-.42,5.28,.51,'#779e52');rect(8.07,-.42,1.93,.51,'#779e52')
   rect(5.28,-.42,2.79,.32,'#357e9f')
   for(let i=0;i<fruitTrees.length;i++){
    const x=fruitTrees[i]
    line('#55604c',u*.13,X(x),Y(.05),X(x),Y(1.62))
    oval(X(x),Y(1.75),u*.61,u*.42,'#739545')
    if(!harvested.has(i))icon('apple',x,.42,'fruta',.71)
   }
   icon('basket',4.72,.03,'entrega',.83)
   label(6.59,.73,'canal','#365e74')
   icon('flag',9.3,.04,'balsa',.69)
  }else if(s.room===1){
   icon('dock',.5,-.36);icon('rock',1.27,.02);icon('rock',9.05,.02)
   rect(highBank-.41,-.06,.82,.78,'#4c8285')
   icon('rock',highBank,.52,'alto',.54)
   for(let i=0;i<leafBases.length;i++){
    const b=leafPoint(i)
    if(!b.under||b.y>.11)icon(i===1?'raft':'lily',b.x,b.y-(i===1?.52:.09),b.under?'se hunde':b.rising?'sube':'baja',.92)
    if(!picked.has(i))label(b.x,1.71,codes[i],'#21547b')
   }
   label(3.46,.7,'← lento','#2c637c');label(6.42,.7,'rápido →','#2c637c')
   icon('dock',9.76,-.32)
  }else if(s.room===2){
   if(!landed){
    rect(0,-.24,3.14,.24,'#686580')
    rect(3.1,-.23,.35,2.23,'#b2dfe4')
    label(3.09,2,'sin regreso','#32596e')
    label(2.18,3.3,'Salta · Izquierda','#32596e')
    label(6.53,3.3,'Sigue · Derecha','#32596e')
   }else{
    rect(dropChoice===0?1.5:4.61,-.25,8.6,.22,'#687e7c')
    if(dropChoice===0&&!treasure)icon('chest',3.54,0,'tesoro',.85)
    if(dropChoice===1)label(5.48,1.32,'poza tranquila','#32596e')
    label(dropChoice===0?1.58:4.65,2.25,'sin regreso','#32596e')
   }
  }else{
   rect(s.room===3?.4:5.74,-.23,s.room===3?9.2:4.04,.22,'#6a8d5f')
   icon('firefly',light,.93,'',.8)
   if(wind&&s.room===3)label(5.16,3.1,wind>0?'viento →':'← viento','#315672')
   if(screened)oval(X(light),Y(1.22),u*.25,u*.28,'#d9f0b240')
   if(s.room===4){icon(charge>1.91?'lamp':'darkLamp',8.06,.04,'farol',.93)
    rect(7.45,1.61,1.21,.1,'#315672');if(charge>0)rect(7.45,1.61,charge/2.62*1.21,.1,'#f5d56c')
   }
  }
  if(s.room===1||s.room===2&&landed&&dropChoice===0||s.room===4){
   const f=fishBody()
   if(f.warning){
    oval(X(f.from),Y(.11),u*.35,u*.12,'#b6e6ea')
    label(f.from,1.91,'¡pez!','#2b6380')
   }
   if(f.active)icon('fish',f.x,f.y,'',.83)
  }
 }
 g.measure=()=>picked.size
 const riverState=()=>({raftSpeed,poleTime,spin,spins,dockHits,fruit,delivered,gapFalls,
  leaves:leafBases.map((_,i)=>leafPoint(i)),leafPhase,leafRide,onLedge,swimming,wet,rockHits,leafDrops,current,
  picked:[...picked],combo,ordered,letterCoins,dropChoice,drop,landed,treasure,fishHits,fish:fishBody(),
  light,wind,screened,charge,defenses,lampHits,weather,rain,rainWarn,waterHeight})
 return Object.assign(g,{riverState})
}
