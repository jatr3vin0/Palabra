import {painter} from './art.ts'
import {scene} from './scene.ts'
import {clamp} from './route.ts'

const gardenPads37=[
 {x:3,y:.61,width:.95,name:'nueva'},
 {x:6.57,y:.63,width:.95,name:'nueva'},
 {x:8.62,y:.49,width:.71,name:'vieja'}
]
const summitPads37=[
 {x:3,y:.89,width:.99,name:'izquierda'},
 {x:6.13,y:2.19,width:.96,name:'derecha'},
 {x:3.48,y:3.55,width:.95,name:'izquierda'},
 {x:6.57,y:4.96,width:.89,name:'derecha'}
]
const arc37=[[3.83,1.86],[4.62,2.35],[5.42,2.39],[6.16,1.94]]
const beatNames37=['','uno','dos','tres']

export function elasticAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,main,note,next,gain,emit,win}=g
 const view=Object.assign(s,{actionLabel:''})
 main.hints??=0;main.shield??=0;main.lives??=3
 s.x=1.58;s.sky='#548ca4';s.ground='#5a5260'
 let combo=0,best=0,lastPerfect=-1,miss=0,mounted=-1,onBell=false
 let cycle=0,ring=1,lowest=false,pulse=0,lastBounce=-1,bounceSpeed=0,peak=0,landingCycle=0,airRebounds=0
 let weak=0,perfect=0,fruitReward=false,arcMiss=0,thorns=0,falls=0
 let ropeAge=Infinity,ropePulls=0,ropeDrops=0,stepHeight=0,currentStep=0,atTop=false
 let tear=false,tearAge=0,gardenVisits=[0,0,0],summitVisits=[0,0,0,0]
 let keyHeld=false,keyOnPair=false,keyFlying=false,keyHeight=0,keyV=0,keyX=6.57,keyUsed=false
 let tilt=0,tiltFloor=-1,tiltRise=-1
 let slothX=7.22,blocked=false,slothWake=0,shake=0,lastShove=0,quiet=0
 let wind=0,windTarget=0,flag=false,lastFlag=false,windCalls=0,drift=0
 const fruit=new Set<number>()
 const baseJump=g.jump
 const pads=()=>s.room===2?summitPads37:gardenPads37
 const phaseFor=(i:number)=>(s.a/.94+i*.21)%1
 const isLow=(phase:number)=>phase>=.38&&phase<=.65
 const floorHeight=(i:number)=>{
  const pad=pads()[i]
  return pad.y-.19*Math.sin(Math.PI*phaseFor(i))
   +(s.room!==0?0:i===tiltRise?tilt:i===tiltFloor?-tilt*.39:0)
 }
 function contact(i:number){
  mounted=i;cycle=phaseFor(i);ring=1-cycle;lowest=isLow(cycle);s.y=floorHeight(i);s.v=0
  ;(s.room===2?summitVisits:gardenVisits)[i]++
  if(s.room===0&&i===1&&blocked&&s.held){quiet++;note('Suave · El perezoso sigue dormido');emit('wood')}
 }
 function resetCount(){
  if(combo){combo=0;lastPerfect=-1;miss++}
 }
 function launch(i:number){
  const quietPass=s.room===0&&i===1&&blocked&&s.held
  const wake=s.room===0&&i===1&&blocked&&!s.held
  const changed=i!==lastPerfect
  if(wake){
   slothWake++;shake=.69;bounceSpeed=5.35;note('¡Ruido! · La hamaca se sacude');emit('callout','¡Ruido!')
   resetCount()
  }else if(quietPass){
   quiet++;bounceSpeed=5.7;note('Suave · Pasa sin ruido');emit('wood')
   resetCount()
  }else if(lowest){
   combo=changed?combo+1:1
   best=Math.max(combo,best);lastPerfect=i;perfect++
   bounceSpeed=9.45+Math.min(combo-1,4)*.91
   note('¡Ahora! · Rebote '+combo);emit('good')
   if(combo<=3)emit('callout',beatNames37[combo])
   if(s.room===0&&i<2){
    tilt=.62;tiltFloor=i;tiltRise=1-i
    if(keyOnPair&&!keyUsed&&!keyFlying&&i===0){
     keyX=gardenPads37[1].x;keyHeight=floorHeight(1)+.24;keyV=8.2;keyFlying=true
     note('Baja · Sube la llave');emit('callout','Sube')
    }
   }
  }else{
   weak++;bounceSpeed=5.8;resetCount()
   note('Rebote bajo · Espera ¡Ahora!');emit('wood')
  }
  if(s.room===0&&i===2){tear=true;tearAge=.53;note('Vieja · Se rasgó');emit('shatter','Hamaca')}
  peak=s.y;lastBounce=i;mounted=-1;pulse=0
  s.v=bounceSpeed;s.y+=.026
 }
 g.jump=()=>{
  if(s.room===1||onBell){baseJump();return}
  if(mounted>=0){launch(mounted);return}
  if(!s.y&&s.room===0){lastBounce=-1;baseJump();return}
  pulse=.19
 }
 function platforms(dt:number,priorY:number){
  const list=pads()
  if(mounted>=0){
   if(!near(list[mounted].x,list[mounted].width)){mounted=-1;cycle=0;lowest=false;resetCount()}
   else{
    cycle=phaseFor(mounted);lowest=isLow(cycle);ring=1-cycle
    s.y=floorHeight(mounted);s.v=0
   }
  }else{
   if(lastBounce>=0)peak=Math.max(peak,s.y)
   if(s.v<=0){
    const index=list.findIndex((p,i)=>near(p.x,p.width)&&!(s.room===0&&i===2&&tear)&&priorY>=floorHeight(i)-.035&&s.y<=floorHeight(i)+.045)
    if(index>=0){
     contact(index)
     if(pulse>0){landingCycle=cycle;airRebounds++;launch(index)}
    }
   }
  }
  pulse=Math.max(0,pulse-dt)
 }
 function stairs(dt:number){
  view.actionLabel='Tira'
  if(s.action&&near(1,.58)){
   ropeAge=0;ropePulls++;note('Sube rápido');emit('callout','¡Sube rápido!')
  }
  const previous=ropeAge
  ropeAge+=dt
  const factor=Math.max(0,Math.min(ropeAge*3.6,1,(3.48-ropeAge)*1.4))
  currentStep=Math.max(0,Math.min(5,Math.floor((s.x-.22)/1.46)))
  stepHeight=factor*currentStep*.48
  if(currentStep&&stepHeight>.1&&s.v<=0){s.y=Math.max(s.y,stepHeight);s.v=0}
  if(ropeAge>=3.48&&s.x>2&&previous<3.48){
   if(g.damage(true)==='ended')return
   ropeDrops++;s.x=1;s.y=s.v=0;note('Baja · Se hundieron los peldaños');emit('impact','Peldaños')
  }
  if(ropeAge>=3.48&&s.x>2.13)s.x=2.13
  say(ropeAge<3.48?'Sube rápido · Cruza antes de que bajen.':'Tira de la cuerda para levantar los peldaños.')
  s.score=ropeAge<3.48?'Peldaños · '+Math.max(0,3.48-ropeAge).toFixed(1)+' s':'Cuerda · Acción'
  if(s.x>8.64&&stepHeight>.79){
   next(3);atTop=true;contact(0);lastPerfect=-1;combo=0;lastBounce=-1
   note('Cumbre · Enlaza las hamacas')
  }
 }
 function garden(dt:number){
  if(!keyHeld&&!keyOnPair&&!keyUsed&&!keyFlying&&near(1.78,.36)&&s.y<.48){
   keyHeld=true;note('Llave · Colócala en la hamaca izquierda');emit('callout','Llave')
  }
  view.actionLabel=keyHeld?'Coloca':''
  if(keyHeld&&s.action&&near(gardenPads37[0].x,1.01)&&s.y<1.45){
   keyHeld=false;keyOnPair=true;keyX=gardenPads37[1].x;keyHeight=floorHeight(1)+.24
   note('Llave · Rebota fuerte en la izquierda');emit('wood')
  }
  if(keyOnPair&&!keyFlying)keyHeight=floorHeight(1)+.24
  if(keyFlying){
   keyV-=dt*17;keyHeight+=dt*keyV
   if(keyHeight>=2.86&&keyV>0){
    keyUsed=true;keyOnPair=keyFlying=false;gain(3);note('Sube · Llave en la cerradura');emit('bell')
   }
  }
  const phase=s.a%5.6
  const roll=phase<2.12?0:phase<3.19?(phase-2.12)/1.07:phase<4.83?1:(5.6-phase)/.77
  slothX=6.61+roll*1.14;blocked=roll<.53
  if(shake>0){
   shake=Math.max(0,shake-dt)
   const shove=Math.sin(s.t*31)*dt*3.6
   lastShove+=Math.abs(shove)
   if(near(6.57,1.01))s.x+=shove
  }
  if(lastBounce===0&&!fruitReward){
   for(const [i,[x,y]] of arc37.entries())if(!fruit.has(i)&&near(x,.36)&&Math.abs(s.y-y)<.46){
    fruit.add(i);emit('coin')
   }
   if(fruit.size===arc37.length){
    fruitReward=true;gain(4);main.lives++;note('Toda la fruta · +1 vida');emit('callout','Toda la fruta')
   }else if((mounted>=0||s.y<=.05)&&fruit.size){fruit.clear();arcMiss++;note('Fruta incompleta · Prueba otro arco')}
  }
  if(mounted<0&&s.y<=.01&&lastBounce>=0){resetCount();lastBounce=-1}
  if((s.x<.71||s.x>9.31)&&s.y<.56&&s.inv<=0){
   thorns++;resetCount();lastBounce=-1;mounted=-1;g.hit(3)
   note('Espinas · Vuelve a la hamaca');emit('impact','Espinas')
  }
  if(s.x>8.98&&s.x<9.3&&s.y<1.1){
   if(keyUsed){next(1.01);mounted=-1;lastBounce=-1;ropeAge=Infinity;return}
   s.x=8.98
   if(s.ttl<=0)note('Salida cerrada · Levanta la llave')
  }
  if(mounted>=0){
   say(lowest?'¡Ahora!':blocked&&mounted===1?'Suave · Mantén Acción o espera al perezoso.':'Espera el punto más bajo de la hamaca.')
  }else say(lastBounce<0?'Salta a la hamaca izquierda.':lastBounce===0?'Derecha · Busca la hamaca nueva.':'Izquierda · Evita las espinas.')
 }
 function summit(dt:number){
  s.rise=Math.max(0,s.y-2.1)
  const phase=s.a%4.65
  flag=phase>=2.08&&phase<3.95
  if(flag&&!lastFlag){windCalls++;note('Viento · Espera que baje la bandera');emit('callout','¡Viento!')}
  lastFlag=flag
  windTarget=phase>=2.70&&phase<3.83?(Math.floor(s.a/4.65)%2?-1:1)*1.91:0
  wind+=(windTarget-wind)*Math.min(1,dt*8)
  if(mounted<0&&!onBell&&s.y>.38){s.x=clamp(s.x+wind*dt,.2,9.8);drift+=Math.abs(wind*dt)}
  if(!onBell&&mounted<0&&s.v<=0&&s.y<=6.07&&s.y>=5.75&&near(5.25,.75)&&summitVisits.every(Boolean)){
   onBell=true;s.y=6.02;s.v=0;note('Campana de la cumbre · Acción')
  }
  if(onBell){
   if(!near(5.25,.78))onBell=false
   else{
    s.y=6.02;s.v=0;view.actionLabel='Campana'
    if(s.action){gain(best);if(!falls)main.shield++;main.hints++;note('Cumbre · Cadena '+best);emit('bell');win()}
   }
  }else if(mounted<0&&s.y<=.12){
   if(g.damage(true)==='ended')return
   falls++;resetCount();s.x=3;s.y=s.v=0;lastBounce=-1;contact(0)
   note('Caíste · Vuelve a la primera hamaca');emit('bad')
  }
  say(onBell?'Toca Campana para coronar la subida.':lowest&&mounted>=0?'¡Ahora!':flag?'Viento · Mira la bandera.':'Sube por las hamacas, sin suelo.')
 }
 let priorY=s.y
 g.logic=dt=>{
  view.actionLabel=''
  s.pace=s.room===1?1:mounted>=0||onBell?.82:1.35
  if(s.room===1)stairs(dt)
  else{
   tilt=Math.max(0,tilt-.83*dt);tearAge=Math.max(0,tearAge-dt)
   platforms(dt,priorY)
   if(s.room===0)garden(dt)
   else summit(dt)
   if(s.room!==1)s.score='Rebotes '+combo+' · Mejor '+best+(s.room===0?' · Fruta '+(fruitReward?4:fruit.size)+'/4':'')
  }
  priorY=s.y
 }

 g.paint=({c,icon,line,X,Y,u,label,rect,poly,box,w,h,oval})=>{
  if(s.room===1){
   icon('chain',1,.08,'tira',.86)
   const factor=Math.max(0,Math.min(ropeAge*3.6,1,(3.48-ropeAge)*1.4))
   for(let i=1;i<=5;i++){
    const y=factor*i*.48
    rect(.22+i*1.46,y-.23,1.4,.23,'#94705a')
   }
   if(ropeAge<3.48)label(4.8,3.10,'sube rápido','#55455b')
   return
  }
  if(s.room===2){
   if(!painter)box(0,Y(.28),w,h+Math.abs(Y(.28)),'#55426a')
   for(let i=0;i<5;i++)poly(i%2?'#69577d':'#6e617f',X(i*2.6-.8),Y(painter?0:.27),X(i*2.6),Y(2.10+i%3*.55),X(i*2.6+.75),Y(painter?0:.27))
   rect(4.45,5.82,1.60,.20,'#aa8b69')
   icon('bell',4.80,6.68,'campana',.91)
   icon('flag',8.1,Math.max(2.4,s.y+.26),flag?'viento':'',flag?.94:.7)
  }else{
   icon('thorn',.55,.02,'',.73);icon('thorn',9.66,.02,'',.73)
   icon('gate',9.15,.02,keyUsed?'abierto':'llave',.67)
   const sy=floorHeight(1)+.1
   oval(X(slothX),Y(sy+.24),u*.35,u*.25,'#805748')
   oval(X(slothX-.22),Y(sy+.31),u*.19,u*.19,'#a97859')
   oval(X(slothX-.24),Y(sy+.32),u*.14,u*.13,'#e3bb90')
   line('#695144',2,X(slothX-.31),Y(sy+.35),X(slothX-.26),Y(sy+.34))
   line('#684637',u*.09,X(slothX+.06),Y(sy+.29),X(slothX+.22),Y(sy+.12),X(slothX+.35),Y(sy+.105))
   if(blocked&&slothWake===0)label(slothX,sy+1.20,'suave','#495b69')
   if(shake>0)label(6.57,1.9,'¡ruido!','#854a53')
  }
  for(const [i,pad] of pads().entries()){
   const y=floorHeight(i)
   const wobble=i===1&&shake?Math.sin(s.t*33)*.13:0
   if(s.room===0&&i===2&&tear){
    if(tearAge>0)line('#ab7350',4,X(pad.x-pad.width),Y(pad.y+.21),X(pad.x-.11),Y(pad.y-.41+tearAge*.58))
    label(pad.x,pad.y+1.89,'vieja · rota','#775158')
    continue
   }
   line('#704636',5,X(pad.x-pad.width-.24),Y(pad.y+.41),X(pad.x-pad.width),Y(y+.13+wobble))
   line('#704636',5,X(pad.x+pad.width+.24),Y(pad.y+.41),X(pad.x+pad.width),Y(y+.13-wobble))
   poly(pad.name==='vieja'?'#bc8857':'#60998b',X(pad.x-pad.width),Y(y+.13+wobble),X(pad.x),Y(y),X(pad.x+pad.width),Y(y+.13-wobble),X(pad.x+.45),Y(y-.17),X(pad.x-.45),Y(y-.17))
   const side=i===0?'izquierda':i===1?'derecha':pad.name
   label(pad.x,y+(s.room===0&&i===2?1.85:.97),(s.room===0&&i<2?pad.name+' · ':'')+side,'#495b69')
  }
  if(!s.room){
   if(!fruitReward)for(const [i,[x,y]] of arc37.entries())if(!fruit.has(i))icon('apple',x,y-.19,'',.42)
   if(!keyUsed)icon('key',keyHeld?s.x+.43:!keyOnPair&&!keyFlying?1.78:keyX,keyHeld?s.y+.71:!keyOnPair&&!keyFlying?.1:keyHeight,'',.54)
   if(tilt>.15){label(gardenPads37[tiltRise].x,3,'sube');label(gardenPads37[tiltFloor].x,.25,'baja')}
  }
  const target=mounted>=0?mounted:s.room===0?(lastBounce===0?1:0):Math.min(summitPads37.length-1,lastBounce+1)
  if(!onBell&&target>=0){
   const phase=phaseFor(target),low=isLow(phase)
   const x=pads()[target].x,y=floorHeight(target)+.48,r=u*(.17+(1-phase)*.45)
   c.save();c.strokeStyle=low?'#fff3a4':'#a9d5d4';c.lineWidth=low?4:2
   c.beginPath();c.arc(X(x),Y(y),r,0,Math.PI*2);c.stroke();c.restore()
  }
 }
 g.measure=()=>best
 const elasticState=()=>({combo,best,lastPerfect,miss,mounted,onBell,cycle,ring,lowest,lastBounce,bounceSpeed,peak,weak,perfect,landingCycle,airRebounds,
  fruit:[...fruit],fruitReward,arcMiss,thorns,falls,ropeAge,ropePulls,ropeDrops,stepHeight,currentStep,atTop,tear,tearAge,
  gardenVisits:gardenVisits.slice(),summitVisits:summitVisits.slice(),keyHeld,keyOnPair,keyFlying,keyHeight,keyV,keyX,keyUsed,
  tilt,tiltFloor,tiltRise,heights:pads().map((_,i)=>floorHeight(i)),slothX,blocked,slothWake,shake,lastShove,quiet,wind,flag,windCalls,drift})
 return Object.assign(g,{elasticState})
}

