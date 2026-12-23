import {scene} from './scene.ts'
import {clamp} from './route.ts'

const covers:Record<number,number[]>={0:[3.32,5.39,7.47],2:[1.84,4.35,8.15]}
const gateX=[5.17,6.92,8.55]
const forks=[{z:17.4,x:8.02},{z:35.2,x:1.99},{z:52.8,x:4.98},{z:70.1,x:8.04}]
const escapeEnd=77.4
const beforeClue=['derecha','izquierda','arriba']
const afterClue=['izquierda','derecha','abajo']
type Patrol={room:number;x:number;dir:number;home:number;seen:boolean;seenKey:boolean;alert:number;mode:string;speed:number;phase:number}

export function promiseAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,hit,main,gain,note,win,emit}=g
 main.shield??=0;main.hints??=0
 const patrols:Patrol[]=[
  {room:0,x:4.7,dir:1,home:4.91,seen:false,seenKey:false,alert:0,mode:'ronda',speed:0,phase:0},
  {room:0,x:8.03,dir:-1,home:7.77,seen:false,seenKey:false,alert:0,mode:'ronda',speed:0,phase:0},
  {room:2,x:7.15,dir:-1,home:7.05,seen:false,seenKey:false,alert:0,mode:'ronda',speed:0,phase:0},
 ]
 let post=0,bell=45,bellFlash=0,heat=0,tier=0
 let real=false,keyRoom=1,keyX=7.73,offered=false,dropped=false,dropPending=false,dropHeld=0,pickupGrace=0
 let fake=false,fakeAvailable=true,throwTime=0,throwX=0,throwY=0,throwVX=0,throwV=0,fakeRoom=0
 let alertRoom=-1,alertAt=0,noise=0,noises=0,quiet=0,wasTile=false,alarmCooldown=0
 let cellKey=false,freed=false,clue:string[]=[],chuteUsed=false,carpetRuns=0
 let wall=5.79,wallRate=0,wallOpen=false
 let oil=5.8,refills=0,doubled=false,secondJumps=0,refusedJumps=0
 let stops=0,warnings=0,pursuits=0,guardHits=0,gateDenied=0
 let escapeZ=0,guardsZ=-7,passed=0,forkHits=0,stumble=0,escapeCheckpoint=0,finished=false
 let priorX=s.x,priorRoom=s.room,stamp=-1
 s.sky='#504d69';s.ground='#696078'

 function region(room:number,x:number){
  s.room=room;s.x=x;s.a=0;s.y=s.v=s.vx=0;s.rise=0;s.inv=Math.max(s.inv,.32)
  priorRoom=room;priorX=x
  wasTile=false;stamp=-1
  if(room===3){s.back=true;s.front=false;s.pace=.91;escapeZ=0;guardsZ=-7;escapeCheckpoint=0}
 }
 function actualTier(){return heat>=9.12?3:heat>=5.9?2:heat>=3.25?1:0}
 const shadow=()=>s.room===1?Math.max(1.04,(real?1.29:2.13)+oil*(real?.28:.51)):6
 function gear(){s.art=real||fake?'key':''}
 function dropKey(){
  real=false;keyX=s.x;keyRoom=s.room;dropped=true;gear()
  note('Suelta · Llave en el suelo');emit('wood')
 }
 function pickup(){
  real=true;offered=true;dropped=false;pickupGrace=.62;gear()
  note('Agarra · Llave verdadera');emit('wood')
 }
 function clang(at:number,power:number){
  noise=power;alertAt=at;alertRoom=s.room;noises++
  emit('wood')
 }
 function behindCover(x:number){
  return !!covers[s.room]?.some(postX=>Math.abs(x-postX)<.53)
 }
 function blockedVision(from:number,to:number){
  return !!covers[s.room]?.some(x=>x>Math.min(from,to)+.1&&x<Math.max(from,to)-.1)
 }
 function patrol(dt:number){
  for(let i=0;i<patrols.length;i++){
   const p=patrols[i],phase=post%2?1:-1
   p.home=i===0?4.39+phase*.61:i===1?7.79-phase*.68:6.94+phase*.76
   p.phase+=dt*(.6+i*.13)*(1+tier*.53)
   let destination=p.home+Math.sin(p.phase+i*1.48+post*.87)*(i===2?1.19:1.41)
   const own=p.room===s.room
   const hidden=own&&s.held&&behindCover(s.x)
   const gap=s.x-p.x
   const sight=own&&!hidden&&Math.abs(gap)<2.26&&Math.abs(gap)>.16&&gap*p.dir>0&&!blockedVision(p.x,s.x)
   if(sight&&(!p.seen||real&&!p.seenKey)){
    if(real){
     pursuits++;p.alert=2.36
     note('¡Alto! · Guardia en persecución');emit('callout','¡Alto!')
    }else{
     warnings++;note('¡Alto! · Ponte a cubierto');emit('callout','¡Alto!')
    }
   }
   p.seen=sight;p.seenKey=sight&&real
   p.alert=Math.max(0,p.alert-dt)
   p.mode='ronda'
   if(real&&p.alert>0&&own&&!hidden){destination=s.x;p.mode='persigue'}
   else if(throwTime>0&&fakeRoom===p.room){destination=throwX;p.mode='falsa'}
   else if(dropped&&p.room===keyRoom){destination=keyX;p.mode='busca llave'}
   else if(noise>0&&alertRoom===p.room){destination=alertAt;p.mode='ruido'}
   const pace=(1.14+tier*.56+Math.min(heat,9)*.028)*(p.mode==='persigue'?1.38:1)*(main.stats?.enemySlow||1)
   const aim=destination-p.x
   p.speed=clamp(aim*2.8,-pace,pace)
   if(Math.abs(aim)>.161)p.dir=Math.sign(aim)
   p.x=clamp(p.x+p.speed*dt,.66,9.39)
   if(own&&!hidden&&real&&p.alert>0&&pickupGrace<=0&&near(p.x,.46)&&s.y<.43&&s.inv<=0){
    guardHits++
    hit(clamp(s.x-p.dir*1.01,.52,9.39))
    note('Guardia · Retrocediste');emit('impact','Guardia')
   }
  }
 }
 function forkLane(x:number){return x<3.45?0:x>6.48?2:1}
 const normalJump=g.jump
 g.jump=()=>{
  if(s.room===0&&real&&near(1.9,.53)&&s.y<.12){
   region(1,1.18);note('Sótano · Conservas la llave');return
  }
  if(s.room===0&&near(3.03,.44)&&s.y<.12){
   region(4,1.17);note('Silencio · Alfombra lateral');carpetRuns++;return
  }
  if(s.room===2&&freed&&!chuteUsed&&near(3.74,.49)&&s.y<.12){
   chuteUsed=true;region(0,1.14);note('Pasadizo · Regreso a la entrada');emit('wood');return
  }
  if(s.y>.18){
   if(!real&&!doubled){s.v=7.58;doubled=true;secondJumps++;emit('jump')}
   else if(real&&!doubled){doubled=true;refusedJumps++;note('Pesado · Un solo salto')}
   s.tap=true
  }else normalJump()
 }
 g.logic=dt=>{
  const oldTier=tier,ring=Math.floor(s.t/45)
  bell=45-s.t%45
  bellFlash=Math.max(0,bellFlash-dt)
  if(ring>post){
   post=ring;bellFlash=1.95;note('La campana · Cambian las rondas');emit('bell');emit('callout','La campana')
   patrols.forEach(p=>{p.alert=0;p.dir*=-1;p.seen=p.seenKey=false})
  }
  alarmCooldown=Math.max(0,alarmCooldown-dt);pickupGrace=Math.max(0,pickupGrace-dt)
  noise=Math.max(0,noise-dt);throwTime=Math.max(0,throwTime-dt)
  if(throwTime>0&&(throwY>0||throwV>0)){
   throwX=clamp(throwX+throwVX*dt,.47,9.44);throwY=Math.max(0,throwY+throwV*dt);throwV-=10.9*dt
   if(!throwY){throwVX=throwV=0;emit('wood')}
  }
  heat=clamp(heat+(real?1:-2.12)*dt,0,12)
  tier=actualTier()
  if(tier>oldTier&&s.room!==3){note(tier+' rejas · La llave se calienta');emit('wood')}
  if(!s.y)doubled=false
  s.pace=(real?.64:1)*(s.held?.58:1)
  s.score=(real?'Pesado':'Ligero')+' · '+(post?'Después':'Antes')+' de la campana · '+Math.ceil(bell)+' s'
  if(s.room===3){
   const target=forks[passed]
   const distance=target?target.z-escapeZ:Infinity
   say(!target?'Salida · Corre al puente.':distance<7?(target.x<3?'Salida a la izquierda.':target.x>7?'Salida a la derecha.':'Arriba · Salta por la salida.'):'Corre con la llave. Mira las puertas.')
   s.pace=1.04
   stumble=Math.max(0,stumble-dt)
   const speed=stumble>0?2.05:4.83
   const old=escapeZ
   escapeZ+=dt*speed;guardsZ+=dt*(4.23+(stumble>0?.93:0))
   s.score='Escape · '+Math.ceil(Math.max(0,escapeEnd-escapeZ))+' m · Guardias '+Math.ceil(Math.max(0,escapeZ-guardsZ))+' m'
   if(target&&old<target.z&&escapeZ>=target.z){
    const sameLane=forkLane(s.x)===forkLane(target.x)
    if(sameLane&&(target.x!==4.98||s.y>.61)){
     passed++;escapeCheckpoint=target.z;gain();note('Salida · Vas bien');emit('wood')
    }else{
     if(g.reject(sameLane?'arriba':target.x<3?'izquierda':'derecha'))return
     forkHits++;stumble=.71;guardsZ+=2.1;escapeZ=target.z-3.53
     note(sameLane?'Arriba · Faltó saltar':'Celda · Volviste al cruce');emit('impact','Celda')
    }
   }
   if(guardsZ>=escapeZ-.19){
    if(g.damage()==='ended')return
    guardsZ=escapeCheckpoint-5;escapeZ=escapeCheckpoint+(passed?1.19:0);s.x=5;s.y=s.v=0;stumble=0
    note('Guardias · Regresa al último cruce');emit('bad')
   }
   if(escapeZ>=escapeEnd&&!finished){
    finished=true
    if(freed)main.shield++
    if(!post||clue===beforeClue)main.hints++
    gain(4);note('Promesa · Escapaste con la llave');emit('bell');win()
   }
   return
  }

  if(s.room===1){
   say('Linterna · Busca la llave verdadera. Reposta en la luz.')
   oil=clamp(oil-(real?.62:.23)*dt,0,6)
  }else if(s.room===2){
   say(wallOpen?'La llave verdadera abre la salida.':'Empuja desde atrás. Mantén Acción para hacer menos ruido.')
  }else if(s.room===4){
   say('Silencio · Rodea la galería por la alfombra.')
   s.pace*=.71
   if(s.x>7.49){region(0,5.77);quiet++;note('Silencio · Regreso seguro')}
  }else{
   say('Linterna por las escaleras. Silencio por la alfombra.')
   const onTile=s.x>3.73&&s.x<4.89&&s.y<.12
   if(onTile&&s.axis){
    if(s.held&&!wasTile){quiet++;note('Silencio · Paso lento')}
    else if(!s.held&&alarmCooldown<=0){clang(s.x,2.36);alarmCooldown=1;note('Baldosas · Crujido')}
   }
   wasTile=onTile
  }

  if(s.action){
   if(s.room===0&&near(.84,.51)&&!cellKey){cellKey=true;note('Llave de la celda');emit('wood')}
   else if(!real&&!fake&&dropped&&s.room===keyRoom&&near(keyX,.68))pickup()
   else if(s.room===0&&!real&&near(1.9,.53)){region(1,1.18);note('Sótano · Linterna')}
   else if(s.room===1&&near(1.19,.46)){region(0,2.13);note('Galería · Regreso a la luz')}
   else if(s.room===1&&near(5.57,.54)){oil=6;refills++;note('Linterna · Aceite repuesto');emit('bell')}
   else if(s.room===0&&s.x>8.99){region(2,1.13);note('Celdas · Busca la puerta mayor')}
   else if(s.room===2&&near(1.08,.33)){region(0,9.13);note('Galería · Puerta de regreso')}
   else if(s.room===2&&near(2.64,.56)&&cellKey&&!freed){
    freed=true;clue=post?afterClue:beforeClue;gain(3)
    note('Rescate · '+clue.join(', '));emit('callout',clue.join(', ')+' · Pasadizo a la entrada')
   }else if(s.room===2&&near(9.17,.55)){
    if(real&&wallOpen){region(3,5);note('Puerta abierta · ¡Corre!');emit('door')}
    else{gateDenied++;note(fake?'Falsa · Esta llave no abre':'Falta la llave verdadera');emit('wood')}
   }else if(!real&&!fake&&s.room===keyRoom&&near(keyX,.68))pickup()
   else if(!real&&!fake&&fakeAvailable&&s.room===0&&near(3.78,.55)){
    fake=true;fakeAvailable=false;gear();note('Falsa · Señuelo');emit('wood')
   }else if(fake){
    fake=false;gear();throwTime=4.3;throwY=.94;throwX=s.x+.31*s.dir;throwV=4.6;throwVX=s.dir*6.1;fakeRoom=s.room
    note('Falsa · Señuelo lanzado');emit('throw')
   }else if(real&&!(s.room===2&&!wallOpen&&near(wall-.34,.7))){
    dropPending=true;dropHeld=0
   }
  }
  if(dropPending){
   if(s.held)dropHeld+=dt
   else{if(dropHeld<.3)dropKey();dropPending=false}
  }
  if(s.room===0&&priorRoom===0){
   let lock=-1
   for(let i=0;i<tier;i++){
    const x=gateX[i]
    if(priorX<=x&&s.x>x-.19){s.x=x-.2;lock=i;break}
    if(priorX>x&&s.x<x+.19){s.x=x+.2;lock=i;break}
   }
   if(lock!==stamp&&lock>=0){stops++;note('Reja cerrada · Suelta la llave');emit('wood')}
   stamp=lock
  }
  if(s.room===2){
   wallRate=0
   if(!wallOpen&&s.x>wall-.36){
    if(s.axis>0&&s.y<.18){
     wallRate=s.held?.96:1.76
     wall+=wallRate*dt
     if(!s.held&&alarmCooldown<=0){clang(s.x,2.15);alarmCooldown=.8;note('Empuja · La piedra hizo ruido')}
    }
    s.x=wall-.37
    if(wall>=8.07){wallOpen=true;note('Empuja · Paso abierto');emit('wood')}
   }
  }
  if(s.room!==3)patrol(dt)
  priorRoom=s.room;priorX=s.x
 }
 g.paint=({icon,rect,poly,X,Y,label,line,oval,u})=>{
  if(s.room===3){
   poly('#71667f',X(4),Y(5),X(6),Y(5),X(11),Y(-2.55),X(-1),Y(-2.55))
   poly('#3d3549',X(-.3),Y(5.3),X(4),Y(5.3),X(.36),Y(-1.7),X(-.3),Y(-1.7))
   poly('#3d3549',X(10.33),Y(5.3),X(6),Y(5.3),X(9.64),Y(-1.7),X(10.33),Y(-1.7))
   for(let i=0;i<7;i++){
    const y=4.72-i*.97+(escapeZ%.97)*.56
    line('#9987a2',u*.034,X(5-(5.12-y)*.91),Y(y),X(5+(5.12-y)*.91),Y(y))
    if(i%2===0)for(const d of [-1,1])icon('torch',5+d*(1.22+(4.9-y)*.62),y,'',.43+i*.067)
   }
   const target=forks[passed]
   if(target){
    const ahead=target.z-escapeZ
    const y=clamp(ahead*.37,.17,4.6)
    const widening=1-clamp(ahead/19,0,.69)
    for(const lane of [2,5,8]){
     const x=5+(lane-5)*widening
     const good=forkLane(lane)===forkLane(target.x)
     const floorY=Math.max(-1.13,y-.13)
     oval(X(x),Y(floorY),u*(.42+widening*.19),u*.08,good?'#92bea2':'#925e78')
     icon(good?'gate':'guard',x,y,'',widening*.71+.36)
     label(lane,Math.min(3.44,y+1.18),good?target.x===4.98?'salida ↑':'salida':'celda',good?'#395c57':'#604155')
    }
   }
   const chase=clamp((escapeZ-guardsZ)*.32,.18,3.36)
   for(const x of [1.09,8.87])icon('guard',x,-chase-.16,'',1)
   icon('key',s.x+.61,.55,'',.59)
   return
  }
  if(s.room===4){
   rect(.42,-.16,8.8,.25,'#85698d')
   for(let x=1;x<9;x+=1.3)rect(x,-.06,.76,.13,'#cbb0bc')
   label(4.76,2.3,'silencio','#533f62')
   icon('arch',7.61,0,'galería',.95)
   return
  }
  if(s.room===1){
   for(const x of [2.47,5.51,8.22])icon(x===5.51?'lamp':'torch',x,.91,x===5.51?'linterna':'',.82)
   rect(.55,-.13,9,.13,'#697285')
   icon('flag',1.05,.06,'escaleras',.71)
  }else if(s.room===0){
   icon('flag',1.9,0,real?'sótano · salta':'sótano',.88)
   if(!cellKey)icon('key',.84,.09,'celda',.68)
   if(fakeAvailable)icon('key',3.78,0,'falsa',.75)
   rect(3.73,-.13,1.16,.22,'#aa8580')
   for(let x=3.8;x<4.8;x+=.28)line('#624e55',u*.034,X(x),Y(.06),X(x+.1),Y(-.09))
   icon('flag',3.04,1.05,'silencio',.71)
   for(let i=0;i<gateX.length;i++)icon('gate',gateX[i],i<tier?0:1.47,i<tier?'cerrada':'',.86)
   icon('arch',9.17,0,'celdas',1)
  }else{
   icon('flag',1.05,0,'galería',.74)
   icon(freed?'arch':'gate',2.65,0,freed?'libre':'celda',.89)
   if(!freed)icon('neighbor',2.63,0,'',.65)
   if(freed&&!chuteUsed)icon('well',3.74,0,'pasadizo',.85)
   if(!wallOpen){
    rect(wall-.16,0,.68,2.69,'#87909b')
    for(let k=0;k<5;k++)line('#535766',u*.045,X(wall-.15),Y(.36+k*.46),X(wall+.52),Y(.34+k*.46))
    line('#393744',u*.045,X(wall+.36),Y(2.66),X(wall+.14),Y(1.46))
    line('#393744',u*.045,X(wall+.14),Y(1.46),X(wall+.54),Y(.69))
    label(wall,3.12,'empuja','#4f4963')
   }
   icon('gate',9.16,0,'salida',1.13)
  }
  for(const x of covers[s.room]||[]){
   rect(x-.25,0,.5,2.26,'#5d576d')
   rect(x-.31,0,.62,.22,'#a092a6')
  }
  for(const p of patrols.filter(p=>p.room===s.room)){
   const boundary=clamp(p.x+p.dir*2.26,.38,9.64)
   const possible=(covers[s.room]||[]).filter(x=>(x-p.x)*p.dir>.12&&(boundary-x)*p.dir>0)
   const stop=possible.sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0]??boundary
   poly(p.mode==='persigue'?'#f69b744c':'#f8da8a47',X(p.x),Y(.91),X(stop),Y(.06),X(stop),Y(1.49))
   icon('guard',p.x,0,p.mode==='ronda'?'':p.mode,.83)
  }
  if(!real&&s.room===keyRoom)icon('key',keyX,.13,'verdadera',.83)
  if(throwTime>0&&fakeRoom===s.room)icon('key',throwX,throwY,'falsa',.65)
  if(s.room===0||s.room===2){
   label(6.55,3.37,post?'después · '+Math.ceil(bell):'antes · '+Math.ceil(bell),'#403756')
   if(bellFlash>0)icon('bell',5,3.36,'campana')
  }
  if(s.room===1)label(5.42,3,'aceite '+oil.toFixed(1),'#424c62')
 }
 g.over=({c,X,Y,u,w,h})=>{
  if(s.room===1){
   const light=c.createRadialGradient(X(s.x),Y(1),u*.24,X(s.x),Y(1),u*shadow())
   light.addColorStop(0,'#100e2400');light.addColorStop(.67,'#100e242b');light.addColorStop(1,'#100e24d9')
   c.fillStyle=light;c.fillRect(0,0,w,h)
  }
 }
 g.measure=()=>passed
 const castleState=()=>({heat,tier,post,bell,bellFlash,real,keyRoom,keyX,offered,dropped,fake,fakeAvailable,throwTime,throwX,throwY,
  fakeRoom,noise,noises,quiet,alertAt,alertRoom,wall,wallRate,wallOpen,cellKey,freed,clue:clue.slice(),chuteUsed,
  carpetRuns,oil,radius:shadow(),refills,secondJumps,refusedJumps,stops,warnings,pursuits,guardHits,gateDenied,
  cover:behindCover(s.x),patrols:patrols.map(p=>({...p})),escapeZ,guardsZ,passed,forkHits,stumble,escapeCheckpoint,finished})
 return Object.assign(g,{castleState})
}
