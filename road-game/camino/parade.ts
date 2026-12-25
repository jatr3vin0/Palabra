import {scene} from './scene.ts'
import {veil} from './art.ts'
import {clamp} from './route.ts'

const stallGates=[2.6,6.68]
const alleyGates=[2.75,5.02,7.28]
const gaps=[2,5,8,5,2]
const numbers=['uno','dos','tres']
const coins=[5.14,5.81,6.42]
const directions=['izquierda','centro','derecha']

export function paradeAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,next,hit,gain,note,win,main,emit}=g
 let bounces=0,thief=true,stolen=false,shot=0,origin=0,launchHeight=0,beat=0,shots=0,lastCart=-1
 let guard=8.83,guardActive=false,purse=0,ride=false,roof=0,trail=0,alleyFails=0,alleyCleared=false,crowdExit=false
 let flashWarn=-1,blindStart=0,blindFault=false,blindDone=-1,blindCycle=-1,confettiBonus=false
 let cartHit=0,gateHit=0,callBeat=-1,toll=0
 const foundCoins=new Set<number>()
 const cartCycle=()=>Math.floor(s.a/4.4)
 const cartTime=()=>s.a%4.4
 const cartDir=()=>cartCycle()%2===0?-1:1
 const cartInStreet=()=>cartTime()>=.68&&cartTime()<=3.94
 const cart=()=>cartDir()*(cartTime()-.68)*3.32+(cartDir()===1?-.42:10.42)
 const thiefX=()=>5.77+1.16*Math.sin((s.a-.92)*1.86)
 const thiefY=()=>2.41+.31*Math.cos((s.a-.92)*1.86)
 const wheel=(time=s.t)=>({x:7+1.3*Math.cos(time*2),y:2.22+.72*Math.sin(time*2)})
 const airShot=()=>launchHeight+shot*3.42-shot*shot*2.15
 const clue=(x:number)=>directions[x===2?0:x===5?1:2]
 const confettiPhase=()=>s.a%7
 const fog=()=>s.room===0&&confettiPhase()>=4.24&&confettiPhase()<6.24
 const flow=()=>s.y>.28||ride?0:s.x>2.88&&s.x<4.42?1.55:s.x>5.23&&s.x<6.53?-1.42:0
 const gatePhase=(index:number,alley=false)=>(s.a+(alley?index*.59:index*1.18))%(alley?1.55:3.25)
 const gateOpen=(index:number,alley=false)=>alley?gatePhase(index,true)>.57&&gatePhase(index,true)<1.04:gatePhase(index)>.87&&gatePhase(index)<2.34
 const gateBlink=(index:number,alley=false)=>{
  const phase=gatePhase(index,alley)
  return (alley?[.57,1.04]:[.87,2.34]).some(turn=>turn-phase>=0&&turn-phase<.3)
 }
 s.sky='#9964a0';s.coins=3

 function change(room:number,x:number){
  next(x);s.room=room;s.pace=1;roof=0;ride=false
 }
 function enterHoop(){
  change(1,2)
  s.art='ball'
 }
 function stopAtGate(x:number,index:number){
  if(!gateOpen(index)&&s.y<1.72&&near(x,.21)){
   s.x=x+(s.dir<0?.235:-.235)
   if(s.axis){
    gateHit++
    if(fog())blindFault=true
    if(s.ttl<=0)note('Cerrado · Espera el cambio')
   }
  }
 }
 function prizeTrail(){
  while(trail<coins.length&&s.a>2.1+trail*.76)trail++
  for(let i=0;i<trail;i++){
   if(!foundCoins.has(i)&&near(coins[i],.34)&&s.y>1.35){
    foundCoins.add(i);gain();note('Monedas · Sigue la pista')
   }
  }
 }
 g.logic=dt=>{
  s.score=s.room===2?'Paso '+(beat+1)+'/5':s.room===1?'Tiros '+shots:s.room===3?'Calle difícil · Intenta '+(alleyFails+1):stolen&&thief?'Sigue las monedas de la bolsa':'Feria'
  if(s.room===0){
   const crowd=flow()
   say(fog()?'¡Confeti! Mantén el rumbo.':near(1.15,.39)&&!stolen?'Acción · Calle difícil':stolen&&thief?'Rebota para alcanzar al ladrón.':'Cruza cuando esté abierto.')
   if(near(1.14,.46)&&s.action){change(3,1);note('Difícil · Cruza las tres rejas');return}
   if(near(3.96,.23)&&s.action&&!s.y){s.v=8.55;crowdExit=true;note('Salida · Subiste el escalón')}
   if(!stolen&&s.a>.92){
    stolen=true;purse=s.coins+Math.min(2,main.coins||0)
    main.coins=Math.max(0,(main.coins||0)-(purse-s.coins));s.coins=0
    emit('callout','¡Mi bolsa!');note('El ladrón tomó la bolsa')
   }
   const phase=confettiPhase(),cycle=Math.floor(s.a/7)
   if(phase>=3.72&&phase<4.24&&flashWarn!==cycle){flashWarn=cycle;emit('callout','¡Confeti!');note('¡Confeti! · Refugio o cruza')}
   if(fog()&&blindCycle!==cycle){
    blindCycle=cycle;blindStart=s.x;blindFault=false;emit('wood')
   }
   if(blindCycle===cycle&&phase>=6.24&&blindDone!==cycle){
    blindDone=cycle
    const crossed=[2.6,4.42,6.68].some(x=>Math.min(blindStart,s.x)<x&&Math.max(blindStart,s.x)>x)
    if(!confettiBonus&&!blindFault&&crossed&&Math.abs(s.x-blindStart)>2.1){
     confettiBonus=true;gain(2);note('¡Confeti! · Paso limpio +2')
    }
   }
   if(lastCart!==cartCycle()){
    lastCart=cartCycle()
    emit('pitch',cartDir()===1?1:3)
    emit('callout',cartDir()===1?'¡Carro por la izquierda!':'¡Carro por la derecha!')
   }
   s.x=clamp(s.x+crowd*dt,.2,9.8)
   stallGates.forEach(stopAtGate)
   if(cartInStreet()&&!ride&&near(cart(),.58)&&s.y>.67&&s.y<.96&&s.v<0){ride=true;note('En el techo del carro')}
   if(ride){
    s.x=clamp(cart(),.26,9.73);s.y=.82;s.v=0
    if(s.tap){s.v=8.2;ride=false}
    else if(!cartInStreet())ride=false
   }else if(cartInStreet()&&s.x>.77&&near(cart(),.43)&&s.y<.15&&s.inv<=0){
    cartHit++;if(fog())blindFault=true;hit(1.36);note('¡Carro! · Salta o espera')
   }
   if(!ride&&near(4.72,.61)&&s.y>.45&&s.y<.79&&s.v<0&&bounces<2){
    if(bounces===0){bounces=1;s.y=.66;s.v=11.4;emit('wood');note('Rebote · Ahora está débil')}
    else{bounces=2;s.v=-4;emit('shatter','¡Débil! La lona se rompió');note('Débil · Caída a la calle')}
   }
   if(!ride&&s.v<=0&&near(5.96,.71)&&s.y>=2.21&&s.y<=2.43){s.y=2.34;s.v=0;roof=1}
   else if(!ride&&s.v<=0&&near(8.18,.73)&&s.y>=.86&&s.y<=1.03){s.y=.95;s.v=0;roof=2}
   else if(!ride&&s.v<=0&&near(3.9,.32)&&s.y>=1.01&&s.y<=1.12){s.y=1.06;s.v=0;roof=3}
   else if(roof===1&&!near(5.96,.71)||roof===2&&!near(8.18,.73)||roof===3&&!near(3.9,.32))roof=0
   if(s.tap&&roof){s.v=8;roof=0}
   if(stolen&&thief){
    prizeTrail()
    if(bounces>0&&near(thiefX(),.67)&&s.y>=2.43&&Math.abs(s.y-thiefY())<.85){
     const reward=6+purse
     thief=false;gain(reward);purse=0;emit('bell');note('¡Bolsa recuperada! · +'+reward)
    }
   }
   if(s.x>7.2||guardActive){
    guardActive=s.x>6.88
    const speed=s.y>1.15?.52:1.31
    guard=clamp(guard+dt*(guardActive?Math.sign(s.x-guard)*speed:Math.sign(8.83-guard)),7.02,9.25)
    if(guardActive&&near(guard,.37)&&s.y<1.12&&s.inv<=0){
     if(!toll)note('¡Guardia! · Salta o aléjate')
     toll+=dt
     if(toll>.42){
      if(s.coins)s.coins--
      if(fog())blindFault=true
      toll=0;hit(7.07,'retry');note('Caro · El guardia cobra peaje')
     }
    }else toll=0
   }
   if(s.x>9.15&&!ride&&s.axis>0){enterHoop();return}
  }else if(s.room===3){
   say('Difícil · Espera abierto y atraviesa la reja.')
   for(const [i,x] of alleyGates.entries()){
    if(!gateOpen(i,true)&&near(x,.16)&&s.axis){
     const result=g.damage()
     if(result==='ended')return
     alleyFails++;s.x=1;s.y=s.v=0;s.a=0
     if(result==='heart'){emit('impact','Reja cerrada · Vuelve al inicio');note('Espera a que se abra la reja')}
     return
    }
   }
   if(s.x>9.07){
    alleyCleared=true;main.shards=Math.min(3,(main.shards||0)+1);gain(5);emit('gem')
    note('Difícil · Gema y 5 monedas');enterHoop()
   }
  }else if(s.room===1){
   say('Lanza con Acción. El aro gira y la gente empuja.')
   s.x=clamp(s.x+Math.sin(s.t*3)*dt*1.7,.2,9.8)
   if(s.action&&!shot){origin=s.x;launchHeight=1+s.y;shot=dt;shots++;s.art='';emit('wood')}
   if(shot&&(shot+=dt)>.8){
    const target=wheel()
    if(Math.abs(origin+4-target.x)<.68&&Math.abs(airShot()-target.y)<.74){
     gain(4);emit('bell');note('¡Aro! +4');change(2,5);s.front=true;s.rise=1.2
    }else{s.art='ball';note(origin+4<target.x?'Corto · Avanza →':'Largo o alto · Ajusta el tiro')}
    shot=0
   }
  }else{
   const lane=gaps[beat]
   const count=beat%3
   say(numbers[count]+' · '+clue(lane))
   if(beat!==callBeat){callBeat=beat;emit('callout',numbers[count]+' · '+clue(lane));emit('pitch',count+1)}
   if(s.a>1.42){
    if(near(lane,1.06)){beat++;gain();note('¡Paso libre!')}
    else{hit(5,'retry');note('Busca el hueco · '+clue(lane))}
    s.a=0;emit('wood')
    if(beat===5){if(!thief)main.shield=(main.shield||0)+1;if(shots===1)main.hints=(main.hints||0)+1;win()}
   }
  }
 }
 g.paint=({icon,rect,label,line,oval,X,Y,u})=>{
  const shutter=(x:number,index:number,alley=false)=>{
   const open=gateOpen(index,alley),blink=gateBlink(index,alley)
   const bar=open?1.96:0,shade=blink&&Math.floor(s.a*11)%2?'#f0b567':open?'#346b5e':'#7f3b48'
   rect(x-.29,0,.17,2.24,'#86575e');rect(x+.12,0,.17,2.24,'#86575e')
   rect(x-.19,bar,.38,1.95,shade)
   for(let plank=1;plank<4;plank++)line('#ebb9a2',1.8,X(x-.18),Y(bar+plank*.48),X(x+.18),Y(bar+plank*.48))
   label(x,!alley&&index===1?3.8:2.42,blink?(open?'cierra · abierto':'abre · cerrado'):open?'abierto':'cerrado',shade)
  }
  if(!s.room){
   stallGates.forEach((x,i)=>shutter(x,i))
   rect(2.88,-.09,1.54,.08,'#37716e');rect(5.23,-.09,1.3,.08,'#775390')
   label(3.6,4.02,'con la gente →');label(5.82,4.92,'← contra la gente')
   rect(3.58,.92,.64,.14,'#38786f')
   label(3.77,3.21,'salida ↑')
   for(let i=0;i<3;i++){
    const right=2.88+((s.a*.75+i*.53)%1.54)
    const left=6.53-((s.a*.74+i*.47)%1.3)
    icon('neighbor',right,-.21,'',.44);icon('neighbor',left,-.28,'',.43)
   }
   if(cartInStreet()){icon('wagon',cart());rect(cart()-.60,.66,1.2,.16,'#d89d59')}
   else if(cartTime()<.68)label(cartDir()===1?2.15:8.2,3.27,cartDir()===1?'¡Carro! →':'← ¡Carro!')
   if(bounces<2){rect(4.11,.49,1.22,.17,bounces?'#df9844':'#bd4267');label(4.72,1.68,bounces?'débil':'barato')}
   else{rect(4.11,.22,.32,.36,'#91556c');rect(5.01,.16,.31,.29,'#91556c')}
   rect(5.25,2.14,1.42,.20,'#704b68')
   rect(7.45,.75,1.46,.20,'#7a4b4e');label(8.18,2.01,'caro')
   icon('guard',guard,0)
   if(thief){
    icon('sackMob',stolen?thiefX():s.x+.45,stolen?thiefY():.36)
    for(let i=0;i<trail;i++)if(!foundCoins.has(i))icon('coin',coins[i],1.71,'',.62)
   }
   icon('door',1.1)
   if(near(1.1,.61)&&(confettiPhase()<3.72||confettiPhase()>=6.24))label(1.1,3.08,'difícil')
   if(confettiPhase()>=3.72&&confettiPhase()<6.24){
    rect(.2,-.08,.56,.1,'#4e8173');label(.52,1.64,'refugio')
    if(!fog())label(5,5,'¡Confeti!')
   }
  }else if(s.room===3){
   rect(0,-.42,10,.43,'#4b364a')
   rect(0,3.38,10,1.33,'#58364b')
   for(let i=0;i<8;i++)rect(.36+i*1.31,2.73,.17,1.81,'#9c6a70')
   label(4.9,4.62,'calle difícil')
   alleyGates.forEach((x,i)=>shutter(x,i,true))
   icon('gem',9)
  }else if(s.room===1){
   const now=wheel(),after=wheel(s.t+.8)
   oval(X(7),Y(2.22),1.38*u,.83*u,'#9e704f');oval(X(7),Y(2.22),1.25*u,.72*u,'#674652')
   for(let j=0;j<6;j++){
    const angle=s.t*2+j*Math.PI/3
    const x=7+Math.cos(angle)*1.26,y=2.22+Math.sin(angle)*.71
    line('#be9164',2,X(7),Y(2.22),X(x),Y(y))
    rect(x-.12,y-.14,.24,.2,'#b54d66')
   }
   for(let j=0;j<8;j++)rect(7+(now.x-7)*j/8,2+(now.y-2)*j/8,.13,.14,'#dfb25f')
   rect(after.x-4-.67,0,1.34,.14,'#ffdb6d')
   oval(X(now.x),Y(now.y),.8*u,.46*u,'#ffce53');oval(X(now.x),Y(now.y),.65*u,.31*u,'#502836')
   label(now.x,now.y+.82,'aro')
   if(shot)icon('ball',origin+shot*5,airShot())
   else if(near(after.x-4,.67))label(s.x,1.7,'¡Lanza!')
  }else{
   const d=3.7-s.a*2.6
   for(const x of [2,5,8]){
    if(x===gaps[beat]){rect(x-.6,d-.16,1.2,.12,'#e9c884');continue}
    icon('guard',x,d,'',1.35)
    icon('guard',x+.31,d+.72,'',.92)
   }
   label(gaps[beat],d+1.02,numbers[beat%3])
  }
 }
 g.over=({c,box,w,h})=>{
  const thick=veil(c,w,h,'#f6d9bc',!!fog(),.5)
  for(let j=0;j<150*thick;j++)box(w*(.5+.5*Math.sin(j)),(j*89+s.t*178)%h,10,15,['gold','teal','pink','#fff1bc'][j%4])
 }
 g.measure=()=>beat
 return Object.assign(g,{fairState:()=>({bounces,thief,stolen,purse,shot,shots,origin,beat,guard,guardActive,roof,ride,trail,trailCoins:foundCoins.size,alleyCleared,alleyFails,crowdExit,blindStart,blindFault,confettiBonus,fog:fog(),flow:flow(),cart:cart(),cartDir:cartDir(),cartHit,gateHit,gates:stallGates.map((_,i)=>gateOpen(i)),alleyGates:alleyGates.map((_,i)=>gateOpen(i,true)),wheel:wheel(),shotY:airShot()})})
}
