import {scene} from './scene.ts'
import {clamp} from './route.ts'

const penFence=7.72
const flockNumbers=['uno','dos','tres','cuatro','cinco']
const flockMarks={ven:2.74,here:3.42,bell:4.16,ve:5.06,there:6.38,left:7.06,right:8.83}
type Sheep={id:number;x:number;v:number;spook:number;admitted:boolean;caught:number;lane:number}
function spawnFlock(night=false):Sheep[]{
 return (night?[2.48,3.63,4.56,5.32,6.6]:[2.66,3.8,4.9,6.62]).map((x,id)=>({id,x,v:0,spook:0,admitted:false,caught:0,lane:id%3}))
}

export function flockAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,main,gain,emit,note,win}=g
 main.lives??=3;main.hints??=0;main.shield??=0
 let herd=spawnFlock(),count=0,gate=0,gateSwing=0,locked=false
 let openedLeft=0,openedRight=0,closing=0,miscounts=0,slipped=0,pluggedStops=0,sheepEntries=0
 let command='',voice=0,called=0,deniedCalls=0,brakes=0,damped='hielo'
 let wolf=9.52,wolfDirection=-1,wolfSpeed=0,scare=0,wolfTarget=-1,wolfCatches=0
 let dog=1.31,dogGoal=1.31,dogCommand='',dogTime=0,dogNudges=0
 let ballX=1.61,ballV=0,ballSize=.21,ballExit=false,ballArmed=false,counterforce=0,pushBall=0
 let parked=false,lamb=false,delivered=false,dusk=false
 let avalanche=-1.05,slideStarted=false,avalancheFails=0,rockBlocked=0,rockJumped=false
 const stepper={v:0}
 s.sky='#a4c2ce';s.ground='#cfe4e6';s.pace=0;s.x=1.1

 const visitors=()=>herd.filter(a=>a.id===(dusk?4:3))
 const target=()=>dusk?4:3
 const duskRadius=()=>dusk?2.62:7
 const inside=(a:Sheep)=>a.x>penFence+.055&&a.caught===0
 function beginSlope(){
  s.room=1;s.x=1.12;s.y=s.v=s.vx=s.a=0;stepper.v=0;s.art=''
  avalanche=-1.24;slideStarted=false;rockJumped=false
  herd=[2.66,3.12,3.63,4.18].map((x,id)=>({id,x,v:0,spook:0,admitted:false,caught:0,lane:id%3}))
  note('Resbala cuesta abajo · Guía a las ovejas')
 }
 function beginDusk(){
  s.room=2;s.x=1.11;s.y=s.v=s.vx=s.a=0;stepper.v=0;count=0;gate=gateSwing=0;locked=false
  dusk=true;herd=spawnFlock(true);wolf=9.48;wolfDirection=-1;scare=0;dog=1.31;dogCommand='';dogTime=0
  voice=0;command='';s.sky='#4a6580';s.ground='#92aabe'
  note('Anochece · El lobo va más rápido');emit('callout','Anochece')
 }
 function commandCall(nextCall:string){
  if(lamb){deniedCalls++;note('Carga · Deja el cordero para poder llamar');emit('wood');return}
  command=nextCall;voice=1.48;called++;emit('callout',nextCall==='ven'?'¡Ven!':'¡Ve!')
  note(nextCall==='ven'?'Ven · Vienen hacia ti':'Ve · Se alejan')
 }
 function dogCall(where:string){
  if(lamb){deniedCalls++;note('Carga · No puedes silbar con el cordero');return}
  const exposed=herd.filter(a=>!inside(a)&&!a.caught)
  const group=exposed.length?exposed.reduce((acc,a)=>acc+a.x,0)/exposed.length:5.1
  dogCommand=where;dogTime=6.15
  dogGoal=where==='aquí'?s.x:clamp(group+(s.x>group?-2.15:2.15),.76,9.17)
  emit('callout',where==='aquí'?'¡Aquí!':'¡Allá!');note(where==='aquí'?'Aquí · El perro viene':'Allá · El perro rodea el rebaño')
 }
 function ringBell(){
  scare=5.1;wolfTarget=-1
  herd.forEach((a,i)=>{if(!a.caught&&(!inside(a)||!locked||gate>0)){a.spook=1.16+(i%2)*.24;a.v=(inside(a)&&!locked||i%2===0?-1:1)*(2.3+i*.26)}})
  emit('bell');emit('callout','La campana');note('Campana · El lobo huye, el rebaño se dispersa')
 }
 function closeGate(timed=false){
  gate=0;closing++
  const correct=count===target()&&visitors().every(a=>!inside(a))
  if(correct){
   locked=true;emit('bell');note(dusk?'Cuatro · Redil cerrado':'Tres · Rebaño a salvo en el corral lateral')
   if(!dusk)parked=true
   else{
    if(!wolfCatches&&!avalancheFails)main.shield++
    if(ballExit)main.hints++
    gain(5);win()
   }
  }else{
   locked=false;miscounts++
   note(count>target()?'Sobran ovejas · Vuelve a abrir':count<target()?'Faltan ovejas · Abre otra vez':'Cuenta las ovejas de este rebaño')
   emit(timed?'wood':'bad')
  }
 }
 function operateGate(side:number){
  if(gate>0){closeGate();return}
  gate=6.8;locked=false;command=''
  if(side===0)openedLeft++;else openedRight++
  note('Abre · Se cierra en siete segundos');emit('wood')
 }
 function herdUpdate(dt:number){
  const prevCount=count
  const avg=herd.reduce((acc,a)=>acc+a.x,0)/herd.length
  const penShut=gate<=0
  for(let i=0;i<herd.length;i++){
   const a=herd[i],prior=a.x
   const inPen=inside(a)
   if(a.caught>0){
    a.caught=Math.max(0,a.caught-dt)
    if(a.caught===0){a.x=1.49;a.v=.21;note('La oveja escapó del lobo');emit('wood')}
    continue
   }
   let motive=Math.sin(s.t*.94+i*.89)*.66+clamp(avg-a.x,-1.25,1.25)*.47
   a.spook=Math.max(0,a.spook-dt)
   const gap=a.x-s.x
   if(a.spook>0)motive=Math.sign(a.v||Math.sin(i+1))*2.85
   else if(!lamb&&voice>0&&Math.abs(gap)<6.36&&Math.abs(gap)>.31){
    motive=Math.sign(gap)*(command==='ven'?-4.59:4.59)
   }else if(!lamb&&Math.abs(gap)<1.82&&Math.abs(gap)>.14){
    motive=Math.sign(gap)*(s.held?1.98:3.89)
   }
   if(dogTime>0&&Math.abs(a.x-dog)<1.89&&Math.abs(a.x-dog)>.22&&!inPen){
    motive+=Math.sign(a.x-dog)*3.08;dogNudges++
   }
   const visitor=a.id===(dusk?4:3)
   if(!visitor&&!inPen&&!penShut&&a.x>6.22&&gap>.24&&command!=='ven')motive+=2.74
   if(visitor&&!a.spook){
    if(inPen&&!penShut&&s.x>8.25)motive=-5.25
    else if(!inPen&&Math.abs(gap)>.83)motive=(6.53-a.x)*1.34
   }
   if(inPen&&locked)motive=(8.62+.11*a.lane-a.x)*2.94
   else if(inPen&&!a.spook&&voice<=0&&Math.abs(gap)>1.52)motive+=(8.58-a.x)*.84
   if(inPen&&ballX>6.72&&!ballExit&&a.x<8.89)motive-=4.81
   if(penShut&&!inPen&&a.x>7.17)motive-=.77
   for(const other of herd){
    if(other===a||other.caught)continue
    const distance=a.x-other.x
    if(Math.abs(distance)<.43)motive+=Math.sign(distance||i-other.id)*(.43-Math.abs(distance))*1.95
   }
   a.v=clamp((a.v+motive*dt)*Math.exp(-dt*(a.spook>0?.71:1.37)),-2.84,2.84)
   a.x=clamp(a.x+a.v*dt,.63,9.52)
   if(prior<=penFence&&a.x>penFence&&penShut){a.x=penFence-.04;a.v=Math.min(0,a.v)}
   if(prior>=penFence&&a.x<penFence){
    const wantsGap=!locked&&a.spook>0
    if(penShut&&(!wantsGap||ballExit)){
     a.x=penFence+.067;a.v=.14
     if(wantsGap&&ballExit){pluggedStops++;if(pluggedStops===1)note('La bola tapa el hueco')}
    }else{slipped++;note('Se salió una oveja · Cuenta otra vez');emit('wood')}
   }
   if(prior<=penFence+.055&&a.x>penFence+.055){
    sheepEntries++
    if(!a.admitted){a.admitted=true;gain(2)}
    emit('callout',flockNumbers[Math.min(herd.filter(inside).length-1,4)]||'uno')
   }
  }
  count=herd.filter(inside).length
  if(prevCount!==count&&count>target())note('Sobran ovejas · La cuenta no coincide')
 }
 function playerIce(dt:number,slope=false){
  const gravel=!slope&&s.x>=5.63&&s.x<=6.13
  const damp=gravel?4.43:s.held?3.12:.87
  damped=gravel?'grava':'hielo'
  if(gravel&&Math.abs(stepper.v)>1.16)brakes++
  const push=s.axis*(lamb?5.57:slope?9.83:8.52)+(slope&&s.x>2.08?.64:0)
  const max=lamb?2.87:slope?5.03:4.32
  const before=s.x
  stepper.v=clamp((stepper.v+push*dt)*Math.exp(-damp*dt),-max,max)
  s.x=clamp(s.x+stepper.v*dt,.34,9.68);s.vx=stepper.v
  if(!slope&&gate<=0&&s.y<.64){
   if(before<penFence&&s.x>=penFence-.13){s.x=penFence-.14;stepper.v=0}
   if(before>penFence&&s.x<=penFence+.14){s.x=penFence+.15;stepper.v=0}
  }
 }
 function snowball(dt:number){
  if(ballExit||!ballArmed)return
  const nearBall=near(ballX,.62+ballSize*.57)
  const touch=nearBall&&s.x<ballX+.12&&s.axis>0&&s.y<.22
  counterforce=herd.filter(a=>!a.caught&&a.x>ballX-.14&&a.x<ballX+1.26&&a.v<-.12).length
  if(touch)pushBall=Math.min(1,pushBall+.45*dt)
  ballV=clamp((ballV+((touch?4.71+pushBall:0)-counterforce*1.43)*dt)*Math.exp(-(1.29+ballSize)*dt),-1.13,3.56)
  const before=ballX
  ballX=clamp(ballX+ballV*dt,.63,7.46)
  if(ballX>before)ballSize=Math.min(.83,ballSize+(ballX-before)*.109)
  if(ballX>=7.3&&ballSize>=.67){ballExit=true;ballX=7.36;ballV=0;note('Bola · Hueco tapado');emit('wood')}
  if(touch&&s.x>ballX-.27)s.x=ballX-.28
 }
 function wolfUpdate(dt:number){
  scare=Math.max(0,scare-dt)
  const enemies=(main.stats?.enemySlow||1)*(dusk?1.48:1)
  if(scare>0){
   wolfSpeed=2.6*enemies;wolf+=dt*wolfSpeed
   if(wolf>9.52)wolf=9.52
   return
  }
  const animalsOutside=herd.filter(a=>!inside(a)&&!a.caught)
  const visitor=dusk?4:3
  const exposed=animalsOutside.filter(a=>a.x>3.71)
  const straggler=exposed.filter(a=>a.id!==visitor).sort((a,b)=>b.x-a.x)[0]
  const pursuit=s.a>2.66&&straggler&&s.a%9.4<5.65&&Math.abs(wolf-straggler.x)<5.4
  if(pursuit&&straggler){
   wolfTarget=straggler.id
   wolfDirection=Math.sign(straggler.x-wolf)||wolfDirection
   wolfSpeed=1.19*enemies
  }else{
   wolfTarget=-1;wolfSpeed=.93*enemies
   if(wolf<2.62)wolfDirection=1
   if(wolf>9.45)wolfDirection=-1
  }
  wolf=clamp(wolf+dt*wolfDirection*wolfSpeed,2.53,9.54)
  if(pursuit&&straggler&&Math.abs(straggler.x-wolf)<.26){
   const result=g.damage()
   if(result==='ended')return
   if(result==='shield'){
    scare=2.15;note('Escudo · El lobo retrocede')
   }else if(result==='heart'){
    straggler.caught=1.14;straggler.v=0
    wolfCatches++;scare=1.82;note('¡Lobo! Atrapó a una rezagada');emit('impact','Lobo')
   }
  }
 }
 g.logic=dt=>{
  if(s.room===1){
   say(slideStarted?'¡Avalancha! Guía el rebaño y salta la roca.':'Resbala por la nieve. Mantente detrás del rebaño.')
   playerIce(dt,true)
   if(!slideStarted&&s.x>2.45&&stepper.v>2.31){
    slideStarted=true;avalanche=.28;emit('callout','¡Avalancha!');note('¡Avalancha! · Sigue al rebaño')
   }
   if(slideStarted)avalanche+=dt*3.29
   if(s.x>5.16&&s.x<5.95&&!rockJumped){
    if(s.y>.39){rockJumped=true;note('Roca superada');emit('wood')}
    else{s.x=5.13;stepper.v*=.42;rockBlocked++;if(rockBlocked===1)note('Roca · Salta')}
   }
   for(const a of herd){
    const distance=a.x-s.x
    const directed=distance>-.15&&distance<2.72
    a.v=directed?(s.axis>0?3.88:2.75):.71
    a.x=Math.min(9.51,a.x+a.v*dt)
   }
   if(slideStarted&&(avalanche>s.x-.04||herd.some(a=>a.x<avalanche+.08))){
    const result=g.damage(true)
    if(result==='ended')return
    avalancheFails++;s.x=1.11;s.y=s.v=s.vx=0;stepper.v=0
    slideStarted=false;avalanche=-1.24;rockJumped=false;rockBlocked=0
    herd.forEach((a,i)=>{a.x=2.66+i*.47;a.v=0})
    note('Avalancha · Recupera el rebaño');emit('impact','Avalancha')
   }
   s.score='Nieve '+(slideStarted?'· '+Math.max(0,(s.x-avalanche)).toFixed(1)+' m':'· Desciende')
   if(herd.every(a=>a.x>9.13)&&s.x>9.24)beginDusk()
   return
  }

  say(lamb?'Carga · Deja el cordero dentro del corral.':parked&&!dusk?'Carga · Recoge el cordero en la cornisa.':dusk?'Farol · Cuenta cuatro ovejas y cierra.':'Guía tres ovejas al corral. Cuenta y cierra.')
  playerIce(dt)
  snowball(dt)
  if(gate>0){
   gate-=dt
   if(gate<=0)closeGate(true)
  }
  const targetAngle=gate>0?1:0
  gateSwing=clamp(gateSwing+Math.sign(targetAngle-gateSwing)*dt*3.6,0,1)
  if(Math.abs(gateSwing-targetAngle)<.035)gateSwing=targetAngle
  voice=Math.max(0,voice-dt);dogTime=Math.max(0,dogTime-dt)
  if(dogTime>0){
   if(dogCommand==='aquí')dogGoal=clamp(s.x-.52,.55,9.48)
   dog+=clamp((dogGoal-dog)*dt*3.18,-dt*3.27,dt*3.27)
  }
  if(s.action){
   if(!dusk&&!lamb&&!delivered&&near(1.67,.51)&&s.y>.51){
    if(!parked||!locked||count!==3){note('Primero guarda las tres ovejas');emit('wood')}
    else{lamb=true;s.art='sheep';note('Carga · Llevas el cordero');emit('wood')}
   }else if(near(flockMarks.left,.38))operateGate(0)
   else if(near(flockMarks.right,.39))operateGate(1)
   else if(near(flockMarks.ven,.39))commandCall('ven')
   else if(near(flockMarks.ve,.41))commandCall('ve')
   else if(near(flockMarks.here,.32))dogCall('aquí')
   else if(near(flockMarks.there,.33))dogCall('allá')
   else if(near(flockMarks.bell,.41)&&!lamb)ringBell()
   else if(lamb){deniedCalls++;note('Carga · Lleva el cordero al corral')}
   else if(near(ballX,.75)&&!ballExit){ballArmed=true;pushBall=1;ballV=Math.min(3.5,ballV+.72);note('Empuja la bola')}
  }
  herdUpdate(dt)
  wolfUpdate(dt)
  if(lamb&&s.x>8.39&&gate>0&&s.y<.2&&herd.slice(0,3).every(inside)){
   delivered=true;lamb=false;s.art='';gain(4);emit('callout','cuatro')
   beginSlope();note('Cuatro · Cordero a salvo')
  }
  s.score=count+'/'+target()+' · '+(gate>0?'Abierto '+Math.ceil(gate):locked?'Cerrado':'Abre')
 }

 g.paint=({icon,rect,oval,X,Y,u,label,line,poly})=>{
  if(s.room===1){
   poly('#eaf1f1',X(0),Y(2.66),X(6.8),Y(.34),X(10),Y(-.63),X(0),Y(-.63))
   icon('rock',5.57,0,'salta',1.13)
   if(slideStarted){
    rect(0,-.28,Math.max(.1,avalanche),2.02,'#a5c4da')
    for(let i=0;i<4;i++)oval(X(avalanche-.15-i*.36),Y(.43+i*.3),u*(.4+i*.1),u*.28,'#dfebf5')
    label(Math.max(.7,avalanche+.28),2.62,'¡avalancha!','#4c6d89')
   }else label(2.61,2.6,'resbala','#47637b')
   for(const a of herd)icon('sheep',a.x,.13+a.lane*.16,'',.64)
   icon('flag',9.45,0,'redil',.73)
   return
  }
  rect(.15,-.12,7.47,.11,'#a6ccdf')
  for(let i=0;i<6;i++)line('#e5f4f3',u*.031,X(1.21+i),Y(-.04),X(1.55+i),Y(-.11))
  rect(5.63,-.11,.5,.13,'#a18d7c');label(5.88,1.79,'frena','#666471');label(2.17,2.03,'resbala','#4e6d84')
  rect(penFence,-.14,2.22,.17,dusk?'#54656e':'#6a8a78')
  for(const x of [7.32,8.46,9.48])icon('fence',x,.08)
  icon('gate',penFence,gateSwing*1.04,locked?'cerrado':'',.88)
  icon('lever',flockMarks.left,0,gate>0?'cierra':'abre',.72)
  icon('lever',flockMarks.right,0,gate>0?'cierra':'abre',.72)
  label(8.77,2.84,target()+' ovejas',dusk?'#4d627c':'#4c6877')
  icon('sign',flockMarks.ven,0,'ven',.67);icon('sign',flockMarks.ve,0,'ve',.67)
  label(flockMarks.here,2.75,'aquí','#4b6c7d');label(flockMarks.there,2.75,'allá','#4b6c7d')
  icon('bell',flockMarks.bell,0,'campana',.69)
  icon('dog',dog,.13,dogTime>0?dogCommand:'',.73)
  if(!dusk&&!lamb&&!delivered){
   icon('rock',1.72,.63)
   icon('sheep',1.62,.93,'carga',.66)
  }
  oval(X(ballX),Y(ballSize*.66),u*ballSize*.72,u*ballSize*.72,'#ecf6fb')
  oval(X(ballX-.06),Y(ballSize*.6),u*ballSize*.61,u*ballSize*.53,'#a7c0d6')
  if(ballExit)label(7.25,1.85,'hueco tapado','#536e85')
  else if(Math.abs(s.x-ballX)<1.67)label(ballX,.96+ballSize*.7,'empuja la bola','#536e85')
  if(dusk)icon('lamp',s.x-.37,.21,'',.61)
  for(const a of herd){
   if(a.caught>0)continue
   icon('sheep',a.x,.08+a.lane*.18,a.id===(dusk?4:3)?'visitante':'',.72+(a.id===3&&dusk?-.14:0))
  }
  icon('wolf',wolf,.17,scare>0?'huye':'lobo',.98)
  if(scare>0)label(4.17,3.35,'campana · '+Math.ceil(scare),'#4d6584')
 }
 g.over=({c,X,Y,u,w,h,oval})=>{
  if(!dusk||s.room!==2)return
  const lantern=c.createRadialGradient(X(s.x),Y(.66),u*.23,X(s.x),Y(.66),u*duskRadius())
  lantern.addColorStop(0,'#24345322');lantern.addColorStop(.63,'#23314b65');lantern.addColorStop(1,'#222e4cb5')
  c.save();c.globalAlpha=Math.min(1,s.a/.72)
  c.fillStyle=lantern;c.fillRect(0,0,w,h);c.restore()
  for(const a of herd)if(!a.caught)oval(X(a.x),Y(.51+a.lane*.18),u*.25,u*.14,'#f3e9b642')
 }
 g.measure=()=>count
 const shepherdState=()=>({herd:herd.map(a=>({...a,inside:inside(a)})),count,gate,gateSwing,locked,openedLeft,openedRight,
  closing,miscounts,slipped,pluggedStops,sheepEntries,command,voice,called,deniedCalls,brakes,damped,wolf,wolfDirection,wolfSpeed,wolfTarget,
  scare,wolfCatches,dog,dogGoal,dogCommand,dogTime,dogNudges,ballX,ballV,ballSize,ballExit,ballArmed,counterforce,pushBall,
  parked,lamb,delivered,dusk,radius:duskRadius(),avalanche,slideStarted,avalancheFails,rockBlocked,rockJumped})
 return Object.assign(g,{shepherdState})
}
