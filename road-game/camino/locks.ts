import {scene} from './scene.ts'
import {clamp} from './route.ts'

const shapes39=['redonda','flecha','cuadrada']
const keyArt39=['key','arrowKey','squareKey']
const gateOrder39=[2,0,1]
const sluiceWords39=['abre','llena','sube']
const sluicePlaces39=[2.02,7.94,5.05]

export function lockAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,note,gain,main,next,win,hit,emit}=g
 const view=Object.assign(s,{actionLabel:''})
 main.hints??=0;main.shield??=0;main.lives??=3
 s.sky='#448b9a';s.ground='#326680';s.free=true;s.x=1.11
 const slots=[1.31,2.19,3.02]
 const used:number[]=[]
 let key=-1,gate=0,gateWrong=0,gateCooldown=0,backwash=0,drops=0,lastDrop=0
 let flow=0,current='banco',shallow=false,deep=false,grounded=false,rockHits=0,releaseRock=0
 let lift=0,liftV=0,draft=0,steering=0,flowDistance=0,fastCoins=0
 let eddy=0,turnAngle=0,safeEddy=false,dizzy=0,dizziness=0,eddyLock=false
 let grip=4.2,islandTime=0,islandSize=1,rising=0,warned=false,flooded=false,restored=0,ferryTime=0,slides=0
 let friend=false,rescued=false,friendLoad=0,atDock=false,delivered=false
 let fork=0,forkDistance=0,branchTime=0,branchHits=0,branchMoved=0,treasure=false,branchRock=false
 let lockDepth=0,lockTarget=0,lockStep=0,fill=0,wrongSluice=0,exit=false
 const slowArmor=()=>main.stats?.enemySlow??1
 function travel(dt:number,cap:number,drive=0,drag=8.2){
  const dir=dizzy>0?-s.axis:s.axis
  if(dir)s.dir=Math.sign(dir)
  s.vx+=(dir*cap+drive-s.vx)*Math.min(1,dt*drag)
  s.x=clamp(s.x+s.vx*dt,.27,9.77)
 }
 function room(x=1.1){
  next(x);s.vx=0;lift=liftV=0;view.actionLabel='';gateCooldown=0
 }
 g.jump=()=>{
  if(s.room!==0||lift>.06)return
  liftV=7.05
  if(grounded){grounded=false;releaseRock++;note('Rocas · Liberaste la balsa');emit('wood')}
  emit('jump')
 }
 function river(dt:number){
  const need=gateOrder39[gate]
  gateCooldown=Math.max(0,gateCooldown-dt)
  dizzy=Math.max(0,dizzy-dt)
  flow=s.x<3.66?0:s.x<6.17?.37:deep?1.92:1.39
  current=!flow?'banco':flow<1?'lento':'rápido'
  shallow=s.x>6.85&&s.x<7.57&&!deep
  flowDistance+=flow*dt
  liftV-=dt*17;lift=Math.max(0,lift+liftV*dt);if(!lift)liftV=0
  if(backwash>0){
   backwash=Math.max(0,backwash-dt)
   s.x=Math.max(1.12,s.x-dt*10.9);s.y=.05;s.vx=0
   say('Canal de retorno · Busca la siguiente llave.')
   return
  }
  if(s.action){
   if(s.x<3.67){
    if(key>=0){slots[key]=s.x;lastDrop=s.x;drops++;note('Isla · Dejaste la llave '+shapes39[key]);key=-1;emit('wood')}
    else{
     let nearest=.46,chosen=-1
     for(const [i,x] of slots.entries())if(!used.includes(i)&&Math.abs(s.x-x)<nearest){nearest=Math.abs(s.x-x);chosen=i}
     if(chosen>=0){key=chosen;note('Llave '+shapes39[key]+(key===2?' · Pesada':''));emit('callout',shapes39[key])}
    }
   }else if(near(5.73,.38)){
    deep=!deep;grounded=false
    note(deep?'Hondo · Corriente profunda':'Rocas · Vuelta al paso bajo')
    emit('callout',deep?'Hondo':'Rocas')
   }
  }
  draft=key===2?.26:key>=0?.08:0
  steering=key===2?2.66:key>=0?3.85:4.49
  safeEddy=s.held&&near(4.86,.47)&&!eddyLock
  if(safeEddy){
   eddy+=dt;turnAngle+=dt*7.05;s.x=4.86+Math.cos(turnAngle)*.22;s.vx=0
   if(eddy>=1.68){
    dizzy=2.9;dizziness++;eddy=0;eddyLock=true;safeEddy=false
    note('Mareo · Direcciones invertidas');emit('callout','Mareo')
   }
  }else{
   if(!s.held){eddyLock=false;eddy=0}
   if(!grounded)travel(dt,steering,flow,key===2?4.8:8.2)
  }
  if(!grounded&&!deep&&s.x>6.99&&s.x<7.50&&liftV<=0&&lift<.28){
   const damage=g.damage()
   if(damage==='ended')return
   grounded=true;rockHits++;s.x=7.0;s.vx=0
   note('Rocas · Salta para liberar la balsa')
   if(damage==='heart')emit('impact','Rocas')
  }
  if(!fastCoins&&s.x>7.85&&s.x<8.43&&current==='rápido'){
   fastCoins++;gain(2);note('Rápido · Monedas de la corriente');emit('coin')
  }
  if(s.x>=8.83){
   if(key!==need){
    s.x=8.81;s.vx=0
    if(!gateCooldown){gateCooldown=1.32;gateWrong++;note('Puerta cerrada · Llave '+shapes39[need]);emit('callout',shapes39[need])}
   }else{
    used.push(key);key=-1;gate++;gain(3);emit('bell')
    if(gate===3){s.art='';room();return}
    backwash=.72;deep=false;note('Puerta abierta · Regresa por el canal')
   }
  }
  s.art=key>=0?keyArt39[key]:''
  s.y=lift-draft+(safeEddy?.12+Math.sin(turnAngle)*.06:.07)
  view.actionLabel=s.x<3.67?(key>=0?'Suelta':'Llave'):near(5.73,.44)?'Hondo':near(4.86,.56)?'Remolino':''
  say(dizzy>0?'Mareo · Dirección invertida.':grounded?'Rocas · Salta para soltar la balsa.':key>=0?'Lleva la llave '+shapes39[need]+' a la puerta.':'Busca la llave '+shapes39[need]+'.')
  s.score=(current==='banco'?'Isla':current)+' · '+(key===2?'pesada':shapes39[key]||'sin carga')+' · '+gate+'/3'
 }
 function ferry(dt:number){
  islandTime+=dt;rising+=dt*.086
  islandSize=Math.max(0,1-Math.max(0,islandTime-4.4)*.149)
  if(islandSize<.55&&!warned){
   warned=true;note('La isla se hunde · La orilla se estrecha');emit('callout','La isla se hunde')
  }
  if(islandSize<.04&&!flooded){flooded=true;note('Isla sumergida · Cruza el río');emit('splash')}
  const resting=!flooded&&s.x<1.12+islandSize*.86
  if(resting){
   const before=grip
   grip=Math.min(4.2,grip+dt*1.48)
   restored+=grip-before
  }else if(s.x<3.86)grip=Math.max(.89,grip-dt*(s.axis?.48:.13))
  if(s.action&&near(3.14,.55)&&!friend&&!delivered){
   friend=true;rescued=true;note('Rescata · El viajero subió a la balsa');emit('callout','Rescata')
  }
  friendLoad=friend?.22:0
  steering=friend?2.79:4.48;draft=friendLoad
  const pulling=s.x>=3.88&&s.x<8.88
  if(pulling){
   if(s.held&&grip>.13){
    ferryTime+=dt;grip=Math.max(0,grip-dt*(friend?.92:.83))
    const target=(friend?2.76:3.52)+s.axis*.31
    s.vx+=(target-s.vx)*dt*9
   }else{
    const target=-2.12+Math.min(s.axis,0)*.35
    s.vx+=(target-s.vx)*dt*7.6
    if(s.vx<0)slides+=-s.vx*dt
   }
   s.x=clamp(s.x+s.vx*dt,3.73,9.77)
  }else travel(dt,steering,0,friend?4.9:8.2)
  atDock=s.x>=8.87
  if(atDock&&friend&&s.action){
   friend=false;delivered=true;main.lives++;gain(2);note('Muelle · Viajero a salvo, +1 vida');emit('callout','Viajero a salvo')
  }
  if(s.x>9.36){room(5);note('Cascada · Elige una corriente');return}
  if(grip<=.13&&pulling&&s.ttl<=0)note('Sin fuerza · Vuelve a la isla')
  s.y=.08-draft;s.art=friend?'neighbor':''
  view.actionLabel=atDock&&friend?'Entrega':pulling?'Tira':near(3.14,.59)&&!rescued?'Rescata':''
  say(atDock?friend?'Acción · Entrega al viajero.':'Muelle · Sigue hacia la cascada.':pulling?'Mantén Tira. Si sueltas, la corriente te arrastra.':'Isla · Descansa o rescata al viajero.')
  s.score='Fuerza '+grip.toFixed(1)+(flooded?' · Isla sumergida':friend?' · Viajero a bordo':'')
 }
 function falls(dt:number){
  rising+=dt*.086
  if(!fork){
   travel(dt,4.26,0,8.2)
   if(s.x<3.40||s.x>6.58){
    fork=s.x<3.4?-1:1;branchTime=0;forkDistance=0
    note(fork>0?'Derecha · Rápidos y tesoro':'Izquierda · Tranquila y más larga')
    emit('callout',fork>0?'Derecha':'Izquierda')
   }
  }else{
   branchTime+=dt
   const speed=(fork>0?5.38:3.28)*(1+Math.min(.25,rising*.027))
   forkDistance+=speed*dt
   const prior=s.x
   travel(dt,3.25,fork>0?.32:0,7.9)
   s.x=clamp(s.x,fork>0?6.45:.83,fork>0?9.23:3.35)
   branchMoved+=Math.abs(s.x-prior)
   if(fork>0&&!branchRock&&forkDistance>=2.33&&forkDistance<3.61&&s.x<7.56){
    branchRock=true;branchHits++;s.vx=0;hit(7.86)
    note('Rápidos · Golpeaste la roca');emit('splash')
   }
   if(fork>0&&!treasure&&forkDistance>4.11&&forkDistance<6.48&&s.x>=7.69){
    treasure=true;gain(8);note('Tesoro de los rápidos · +8');emit('shatter','Tesoro')
   }
   if(forkDistance>=(fork>0?8.03:11.36)){room(5);note('Esclusa · Amarra la balsa');return}
  }
  s.y=.11+Math.sin(s.t*7.9)*(fork>0?.09:.025)
  s.score=(fork>0?'Rápidos':fork<0?'Calma':'Bifurcación')+' · Nivel del agua '+Math.floor(rising*10)
  say(!fork?'Izquierda tranquila. Derecha rápida con tesoro.':fork>0?'Derecha · Esquiva la roca y busca el tesoro.':'Calma · Mantén el rumbo hasta la esclusa.')
 }
 function chamber(dt:number){
  travel(dt,3.97,0,8.2)
  lockDepth+=(lockTarget-lockDepth)*Math.min(1,dt*2.85)
  if(lockStep===0&&s.action&&near(sluicePlaces39[0],.49)){
   lockStep=1;lockTarget=.36;note('Abre · Compuerta de entrada abierta');emit('callout','Abre')
  }else if(lockStep===1&&s.held&&near(sluicePlaces39[1],.55)){
   fill+=dt;lockTarget=.36+Math.min(1.39,fill*1.44)
   if(fill>=.985){lockStep=2;lockTarget=1.76;note('Llena · La balsa sube con el agua');emit('callout','Llena')}
  }else if(lockStep===2&&s.action&&near(sluicePlaces39[2],.55)&&lockDepth>1.46){
   lockStep=3;lockTarget=2.46;note('Sube · Compuerta alta abierta');emit('callout','Sube');emit('bell')
  }else if(lockStep<3&&s.action){
   if(g.reject(sluiceWords39[lockStep]))return
   wrongSluice++;note('Primero · '+sluiceWords39[lockStep]);emit('wood')
  }
  if(s.x>8.92&&(lockStep<3||lockDepth<2.24)){s.x=8.92;s.vx=0}
  if(s.x>9.21&&lockStep===3&&lockDepth>=2.24){
   exit=true;gain(6);if(delivered)main.hints++;if(grip>1.55)main.shield++;note('Esclusa · Salida alta');win()
  }
  s.y=lockDepth+.10;s.rise=lockDepth*.47
  view.actionLabel=lockStep<3?sluiceWords39[lockStep][0].toUpperCase()+sluiceWords39[lockStep].slice(1):''
  say(lockStep===0?'Abre · Palanca izquierda.':lockStep===1?'Llena · Mantén la válvula derecha.':lockStep===2?'Sube · Acciona la compuerta central.':'Salida alta · Avanza a la derecha.')
  s.score='Esclusa '+lockStep+'/3 · Agua '+lockDepth.toFixed(1)
 }
 g.logic=dt=>{
  view.actionLabel=''
  if(!s.room)river(dt)
  else if(s.room===1)ferry(dt)
  else if(s.room===2)falls(dt)
  else chamber(dt)
 }
 g.paint=({icon,rect,label,oval,line,X,Y,u})=>{
  for(let i=0;i<18;i++){
   const x=(i*1.11+s.t*(i%3===0?.55:i%3===1?1.4:2.1))%10
   const y=-.87+(i%5)*.23
   line(i%3===0?'#92c8c3':'#75acc0',u*.023,X(x-.28),Y(y),X(x+.29),Y(y+.03))
  }
  if(!s.room){
   rect(.24,-.2,3.39,.27,'#aa956b')
   rect(3.63,-.53,2.53,.51,'#5ba8a7')
   rect(6.17,-.54,2.75,.52,deep?'#2b6688':'#509baa')
   for(let j=0;j<11;j++){
    const currentX=(j*.27+s.t*.36)%2.49+3.63
    line('#a6d0c6',2,X(currentX-.09),Y(-.28+j%3*.13),X(currentX+.11),Y(-.28+j%3*.13))
    const rush=(j*.31+s.t*(deep?2.8:1.9))%2.68+6.19
    line('#c2e3db',2,X(rush-.13),Y(-.27+j%3*.12),X(rush+.17),Y(-.25+j%3*.12))
   }
   for(const [i,x] of slots.entries())if(i!==key&&!used.includes(i))icon(keyArt39[i],x,.12,shapes39[i],.58)
   icon('pool',4.86,.04,'remolino',.63)
   icon('flag',5.73,.12,'hondo',.49)
   if(!deep)icon('rock',7.16,.1,'rocas',.68)
   if(!fastCoins)icon('coin',8.00,.37,'',.53)
   label(4.14,1.65,'lento','#335a64');label(8.02,1.66,'rápido','#324f6c')
   icon('gate',9.07,.06,shapes39[gateOrder39[gate]]??'',.89)
  }else if(s.room===1){
   if(!flooded)oval(X(1.07),Y(.04),u*(.45+islandSize*.46),u*.16,'#ac9a75')
   label(1.25,1.16,flooded?'sumergida':warned?'la isla se hunde':'isla','#415e65')
   if(!rescued){icon('plank',3.13,-.1,'',.59);icon('neighbor',3.14,.02,'rescata',.59)}
   line('#b09670',u*.04,X(3.74),Y(.69),X(8.91),Y(.61))
   for(let i=0;i<8;i++)line('#c6ad81',2,X(3.8+i*.69),Y(.58),X(3.94+i*.69),Y(.72))
   icon('chain',5.93,.15,'tira',.56)
   rect(8.73,-.09,1.08,.16,'#a58768')
  }else if(s.room===2){
   oval(X(5),Y(.22),u*.57,u*.41,'#8fc5c9')
   icon('rock',7.29,.10,fork>0?'roca':'',.70)
   label(2.52,1.72,'izquierda · calma','#35566a');label(7.85,1.76,'derecha · rápidos','#35566a')
   if(!treasure)icon('chest',8.49,.09,'',.55)
  }else{
   rect(.22,-.23,9.52,.32+lockDepth,'#499eb6')
   for(const [i,x] of sluicePlaces39.entries())icon('sluice',x,lockDepth*.84+.08,i<lockStep?'lista':sluiceWords39[i],.72)
   icon('gate',9.12,lockStep===3?lockDepth+.50:lockDepth*.72,'salida',.76)
  }
  icon('raft',s.x,s.y-.14,'',1.14)
 }
 g.measure=()=>gate+lockStep
 const lockState=()=>({key,gate,gateWrong,gateCooldown,backwash,drops,lastDrop,slots:slots.slice(),used:used.slice(),flow,current,shallow,deep,grounded,rockHits,releaseRock,
  lift,draft,steering,flowDistance,fastCoins,eddy,turnAngle,safeEddy,dizzy,dizziness,grip,islandTime,islandSize,rising,warned,flooded,restored,
  ferryTime,slides,friend,rescued,friendLoad,atDock,delivered,fork,forkDistance,branchTime,branchHits,branchMoved,treasure,lockDepth,lockTarget,
  lockStep,fill,wrongSluice,exit})
 return Object.assign(g,{lockState})
}
