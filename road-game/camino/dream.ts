import {scene} from './scene.ts'
import {painter} from './art.ts'
import {clamp} from './route.ts'

const soft36=[[1.65,2.48],[4.48,5.68],[7.48,8.08]]
const hard36=[[3.63,4.49],[5.69,6.94],[8.09,8.54]]
const fogSoft36=[[1.5,2.21],[4.11,4.86],[6.51,7.28]]
const fogHard36=[[2.96,3.97],[5.46,6.46],[7.93,8.82]]
const shafts36=[[1.92,4.13,6.69],[1.88,3.52,6.07,8.37]]
const herbBeds36=[[3.13],[2.61,5.12,7.63]]
const dreamBubbles36=[2.44,5.13,7.91]

export function dreamAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{near,hit,gain,note,win,say,main,emit}=g
 const s=Object.assign(g.s,{actionLabel:''})
 main.shield??=0;main.hints??=0;main.lives??=3
 let sleep=0,sleepRate=0,sleepLoss=0,air=3.15,depth=0,density='suelo',digRate=0,softTimer=0
 let collapses=0,airLoss=0,airRests=0,shaft=-1,dugFog=false,gateDenied=0
 let boxY=1.25,boxV=0,boxDropping=false,plate=false,switchHits=0
 let swarmX=9.51,swarmTarget=9.51,swarmHits=0,warning=0,beat=-1,buzzStage=0,critTimes:number[]=[],nested=[true,true]
 let giantAwake=false,giantRide=false,bellyBefore=0,perch=false,wakings=0,giantHits=0,giantTimer=0
 let alarm=false,workers=[{x:2.39,goal:4.72,done:false},{x:3.36,goal:8.41,done:false}]
 let dreamTime=0,dreamStart=0,dreamHome={room:0,x:1.08},dreamWon=0,dreamSeen=0
 let fog=0,shadowPulses=0
 const eaten=[new Set<number>(),new Set<number>()],bubbles=new Set<number>()
 s.sky='#836785';s.ground='#745348'
 const naturalJump=g.jump
 g.jump=()=>{
  if((giantRide||perch)&&s.room===0){
   giantRide=perch=false;s.v=8.15;s.tap=true;s.y+=.035;emit('jump')
  }else if(depth<.21)naturalJump()
 }
 const belly=()=>1.03+Math.sin(s.t*2.73)*.27
 function soil(){
  const inAny=(ranges:number[][])=>ranges.some(([a,b])=>s.x>=a&&s.x<=b)
  if(inAny(s.room===1?fogSoft36:soft36))return 'blanda'
  if(inAny(s.room===1?fogHard36:hard36))return 'dura'
  return 'suelo'
 }
 function resetAir(reason:string){
  depth=0;softTimer=0;air=2.08;s.y=s.v=0
  hit(s.room===1?3.09:2.56);note(reason)
  emit(reason.startsWith('Blanda')?'shatter':'impact',reason)
 }
 function beginFog(){
  s.room=1;s.x=1.04;s.y=s.v=s.a=0;s.pace=1
  depth=0;air=3.15;beat=-1;warning=0;buzzStage=0;swarmX=9.51;shaft=-1;giantRide=perch=false
  s.sky='#827183';note('Niebla · El sueño avanza más rápido')
 }
 function beginDream(){
  dreamStart=s.t;dreamHome={room:s.room,x:s.x};s.room=2;s.x=4.86;s.y=s.v=s.a=0;s.pace=1
  depth=0;dreamTime=10;bubbles.clear();dreamSeen++;note('Sueño · Mandos invertidos durante diez segundos');emit('callout','Sueño')
 }
 function napTooLong(){
  sleepLoss++
  const result=g.damage()
  if(result==='ended'||result==='immune')return
  const shielded=result==='shield'
  s.x=1.08;s.y=s.v=0;depth=0;air=3.15;sleep=.08
  s.inv=1.09
  note(shielded?'Te dormiste · El escudo te protegió':'Te dormiste · Perdiste una vida');if(!shielded)emit('bad')
 }
 function wakeGiant(prompt:string){
  if(giantAwake)return
  giantAwake=true;giantRide=false;wakings++;giantTimer=.76
  note(prompt);emit('callout','¡Despierta!')
 }
 function swarm(dt:number){
  const phase=s.a%5.72
  const n=phase<3.13?0:phase<3.52?1:phase<3.93?2:phase<4.63?3:4
  if(nested.some(Boolean)){
   if(n!==beat){
    beat=n
    if(n>=1&&n<=3){
     buzzStage=n;critTimes.push(s.t);if(critTimes.length>12)critTimes.shift()
     emit('pitch',n)
    }
    if(n===3){
     warning=s.t;swarmTarget=s.x;emit('callout','¡Vienen!');note('¡Vienen! · Cava o apártate')
    }
   }
   if(n===4&&phase<5.39){
    swarmX+=clamp((swarmTarget-swarmX)*4.75,-16.7,16.7)*dt
    if(Math.abs(swarmX-s.x)<.82&&depth<.52&&s.y<.69&&s.inv<=0){
     swarmHits++;hit(s.room===1?Math.max(1.08,s.x-.82):Math.max(1.04,s.x-.91))
     note('Enjambre · Te alcanzaron');emit('impact','Enjambre')
    }
   }else swarmX+=(9.52-swarmX)*dt*1.78
  }else swarmX+=(10.3-swarmX)*dt*2.84
 }
 function sleepers(dt:number){
  if(!alarm)return
  for(const [i,w] of workers.entries()){
   if(w.done)continue
   w.x=Math.min(w.goal,w.x+dt*(2.51+i*.34))
   if(w.x>=w.goal){
    w.done=true;nested[i]=false
    note('Despierta · Despejaron un nido');emit('shatter','Nido')
   }
  }
 }

 g.logic=dt=>{
  s.actionLabel=''
  if(s.room===2){
   dreamTime=Math.max(0,10-(s.t-dreamStart))
   s.x=clamp(s.x-s.axis*8*dt,.36,9.65)
   if(s.axis)s.dir=-Math.sign(s.axis)
   say('Sueño · Izquierda y derecha se invierten.')
   s.score='Sueño · '+Math.ceil(dreamTime)+' s · Burbujas '+bubbles.size+'/3'
   for(let i=0;i<dreamBubbles36.length;i++)if(!bubbles.has(i)&&near(dreamBubbles36[i],.53)&&s.y<.55){
    bubbles.add(i);note('Burbuja · '+bubbles.size+'/3');emit('coin')
   }
   if(dreamTime<=0){
    const prize=2+bubbles.size
    s.room=dreamHome.room;s.x=dreamHome.x;s.y=s.v=s.a=0;s.inv=.73
    sleep=.04;air=3.15;dreamWon++;gain(prize)
    note('Despierto · Sueño +'+prize);emit('bell')
   }
   return
  }
  s.pace=depth>.41?.72:1
  const oldDepth=depth
  density=soil()
  digRate=s.held&&density!=='suelo'?(density==='blanda'?2.61:1.24):0
  if(digRate)depth=Math.min(.98,depth+digRate*dt)
  else depth=Math.max(0,depth-2.81*dt)
  if(s.room===0&&!plate&&s.x>5.84)s.x=5.84
  if(depth>.47){
   air-=dt*(density==='blanda'?1.43:1.05)
   const pocket=shafts36[s.room].findIndex(x=>near(x,.31))
   if(pocket>=0&&depth>.56){
    if(pocket!==shaft){airRests++;shaft=pocket;note('Aire · Respira en la bolsa');emit('wood')}
    air=Math.min(3.15,air+dt*6.28)
    if(s.room===1)dugFog=true
   }else shaft=-1
  }else{
   shaft=-1;if(oldDepth>.25&&depth===0)s.y=0
   air=Math.min(3.15,air+dt*1.82)
  }
  if(depth>.68&&density==='blanda'&&shaft<0)softTimer+=dt
  else softTimer=Math.max(0,softTimer-1.66*dt)
  if(softTimer>1.34){collapses++;resetAir('Blanda · Se derrumbó el túnel')}
  else if(air<.005){airLoss++;resetAir('Sin aire · Sal a respirar')}
  if(depth>.01){s.y=-depth;s.v=0}
  if(density!=='suelo')s.actionLabel='Cava'
  if(s.action&&!s.room&&near(2.22,.13)&&!alarm&&depth<.2){
   alarm=true;note('Despierta a todos · Se acercan a los nidos');emit('bell')
   wakeGiant('¡Despierta! · También despertó el gigante')
  }else if(s.action&&near(.99,.41)&&sleep>.61&&sleep<.91&&!digRate){
   beginDream();return
  }
  const factor=s.room===1?2:1
  sleepRate=factor*(depth>.41||(!s.axis&&s.y<.18)?.164:.043)
  sleep=Math.min(1.08,sleep+dt*sleepRate)
  if(sleep>=1){napTooLong();return}
  for(const [i,x] of herbBeds36[s.room].entries())if(!eaten[s.room].has(i)&&near(x,.35)&&depth<.18&&s.y<.46){
   eaten[s.room].add(i);sleep=0;gain(2);note('Hierba amarga · Sueño a cero');emit('bell')
  }
  swarm(dt);sleepers(dt)
  if(!s.room){
   say(!plate?'Cava debajo de la caja para pulsar el interruptor.':giantAwake?'¡Despierta! Esquiva al gigante.':'Sube con cuidado al vientre del gigante.')
   if(!plate&&!boxDropping&&near(5.21,.49)&&depth>.82&&s.held){
    boxDropping=true;boxV=0;note('Debajo · La caja cae');emit('wood')
   }
   if(boxDropping){
    boxV-=dt*13.37;boxY+=dt*boxV
    if(boxY<-.61){
     boxDropping=false;boxV=0;boxY=-.61;plate=true;switchHits++
     note('Debajo · Interruptor activado');emit('wood');gain(3)
    }
   }
   const y=belly()
   if(giantRide&&(!near(7.28,.88)||giantAwake||depth>.1))giantRide=false
   if(!giantAwake&&!perch&&!giantRide&&near(7.28,.88)&&s.v<0&&s.y<=y+.087&&s.y>=y-.22&&depth===0){
    if(s.v< -6.14)wakeGiant('¡Despierta! · Caíste con fuerza')
    else{
     giantRide=true;s.y=y;s.v=0
     note('Vientre · Sube y baja al respirar');emit('wood')
    }
   }
   if(giantRide){s.y=y;s.v=0}
   const beforePerch=perch
   perch=depth<.04&&near(5.88,.32)&&s.v<=0&&s.y>=.62&&s.y<.79
   if(perch){s.y=.72;s.v=0}
   if(!beforePerch&&perch)note('Tocón alto · Salta al vientre despacio')
   giantTimer=Math.max(0,giantTimer-dt)
   if(giantAwake&&giantTimer<=0&&near(7.29,1.04)&&depth<.33&&s.y<.66&&s.inv<=0){
    giantHits++;hit(6.13);note('Gigante · Salta su golpe');emit('impact','Gigante')
   }
   if(giantAwake)s.art=''
   if(s.x>9.12)beginFog()
   bellyBefore=y
  }else{
   fog=Math.min(.68,.15+s.a*.093)
   if(s.a>1&&s.a%1.92<dt)shadowPulses++
   say('Niebla · Busca hierba y respira bajo tierra.')
   if(s.x>9.02){
    if(eaten[1].size>=2&&dugFog){
     if(!sleepLoss)main.shield++
     if(eaten[0].size&&eaten[1].size===3)main.hints++
     gain(4);note('Despierto · Salida de la niebla');emit('bell');win()
    }else{
     s.x=8.94
     if(s.ttl<=0){gateDenied++;note(eaten[1].size<2?'Salida · Faltan dos hierbas':'Salida · Usa una bolsa de aire');emit('wood')}
    }
   }
  }
  s.score='Sueño '+Math.floor(sleep*100)+'% · Aire '+air.toFixed(1)
 }

 g.paint=({icon,rect,label,oval,X,Y,u,line,poly,c})=>{
  if(s.room===2){
   rect(.11,-.19,9.78,.23,'#9170ae')
   for(let i=0;i<dreamBubbles36.length;i++){
    const x=dreamBubbles36[i]
    if(!bubbles.has(i)){
     oval(X(x),Y(.47),u*.26,u*.31,'#baade4b5');icon('star',x,.11,'',.46)
    }
   }
   label(5,3.24,'← derecha · izquierda →','#6c548e')
   return
  }
  for(const [ranges,tint] of [[s.room?fogSoft36:soft36,'#a17866'],[s.room?fogHard36:hard36,'#665a69']] as const){
   for(const [a,b] of ranges)if(!painter?.face(c,tint==='#a17866'?'earth':'stone',X(a),Y(-.01),(b-a)*u,1.4*u,a*u,.62))rect(a,-1.41,b-a,1.4,tint)
  }
  for(const x of shafts36[s.room]){oval(X(x),Y(-.66),u*.21,u*.42,'#a8c2c897');icon('fan',x,-.43,'aire',.52)}
  label(s.room?4.44:5.02,-.37,'blanda','#704d50');label(s.room?6.09:6.55,-.37,'dura','#555364')
  for(const [i,x] of herbBeds36[s.room].entries())if(!eaten[s.room].has(i))icon('sunflower',x,.02,'hierba amarga',.65)
  if(!s.room){
   icon('bed',.99,0,'descanso',.74)
   if(!alarm)icon('bell',2.22,0,'despierta a todos',.66)
   else for(const w of workers)if(!w.done)icon('neighbor',w.x,.06,'',.65)
   for(const [i,x] of [4.72,8.41].entries())if(nested[i])icon('house',x,0,'',.53)
   icon('crate',5.21,boxY,'',.89);icon('switch',5.21,-.75,plate?'abierto':'debajo',.74)
   if(!plate)rect(5.87,0,.38,1.78,'#947576')
   rect(5.56,.5,.64,.22,'#71636e')
   if(giantAwake){
    icon('maul',7.31,.18,'gigante',1.32)
    if(giantTimer<=0)oval(X(7.28),Y(.08),u*1.06,u*.115,'#b27768')
   }else{
    oval(X(7.27),Y(.52),u*.79,u*(bellyBefore*.56+.38),'#8d697d')
    oval(X(7.94),Y(.59),u*.31,u*.25,'#d3a38a')
    line('#6e5360',u*.041,X(7.89),Y(.64),X(8.06),Y(.61))
    rect(6.35,belly()-.13,1.81,.13,'#adc0ba')
    label(7.18,belly()+1.29,'duerme','#685673')
   }
  }else icon('gate',9.34,0,'salida',.89)
  if(nested.some(Boolean)){
   if(beat===3)label(Math.min(8.92,swarmTarget),3.14,'¡vienen!','#684a68')
   if(beat>=2)for(let i=0;i<6;i++){
    const offset=Math.sin(s.t*6+i*2.7)*.45
    icon('bee',swarmX+offset,(beat===4?.69:1.72)+i*.15+Math.cos(s.t*5+i)*.26,'',.4+i*.022)
   }
  }
  if(depth>.43)poly('#b4cbc6',X(s.x-.2),Y(-depth+.02),X(s.x+.2),Y(-depth+.02),X(s.x),Y(-depth-.16))
 }
 g.over=({box,w,h,c,X,Y,u})=>{
  if(s.room===2)box(0,0,w,h,'#783eb437')
  else if(s.room===1){
   const veil=c.createRadialGradient(X(s.x),Y(.8),u*.41,X(s.x),Y(.8),u*4.4)
   veil.addColorStop(0,'#e2dcea10');veil.addColorStop(1,'rgba(209,201,226,'+fog+')')
   c.fillStyle=veil;c.fillRect(0,0,w,h)
  }
 }
 g.measure=()=>eaten[0].size+eaten[1].size
 const dreamState=()=>({sleep,sleepRate,sleepLoss,air,depth,density,digRate,softTimer,collapses,airLoss,airRests,shaft,dugFog,gateDenied,boxY,boxV,boxDropping,
  plate,switchHits,swarmX,swarmTarget,swarmHits,warning,beat,buzzStage,critTimes:critTimes.slice(),nested:nested.slice(),giantAwake,giantRide,
  belly:belly(),perch,wakings,giantHits,alarm,workers:workers.map(w=>({...w})),dreamTime,dreamStart,dreamWon,dreamSeen,bubbles:[...bubbles],
  herbs:eaten.map(set=>[...set]),fog,shadowPulses})
 return Object.assign(g,{dreamState})
}
