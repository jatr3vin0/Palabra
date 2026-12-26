import {awardHeartPrize} from './heart-prizes.ts'
import {scene} from './scene.ts'
import {painter} from './art.ts'
import {clamp} from './route.ts'

type Hazard = {key:string;z:number;x?:number}
const routes={
 short:{end:81,mud:[30.8,35.2],flood:3.4,events:[
  {key:'crate',z:14.8,x:7.36},{key:'pit',z:20.6},{key:'wagon',z:26.5},{key:'tree',z:39.7,x:5},
  {key:'rescue',z:44.5,x:8.04},{key:'lightning',z:50.6,x:7.86},{key:'slide',z:56.3},
  {key:'crate',z:60.1,x:2.04},{key:'pit',z:65.1}] as Hazard[]},
 long:{end:108,mud:[39,46],flood:3.87,events:[
  {key:'crate',z:16,x:8.1},{key:'pit',z:24},{key:'wagon',z:33},{key:'tree',z:51.2,x:5.28},
  {key:'rescue',z:60.9,x:8.12},{key:'lightning',z:68.2,x:2.12},{key:'slide',z:75.6},
  {key:'crate',z:82.1,x:7.95},{key:'pit',z:89.2}] as Hazard[]}
}
const vocabulary:Record<string,string>={
 crate:'Tesoro',pit:'¡Hoyo!',wagon:'¡Carro!',tree:'¡Árbol!',rescue:'¡Ayuda!',lightning:'¡Rayo!',slide:'¡Agáchate!'
}
const instructions:Record<string,string>={
 crate:'Tesoro · Cargarlo te frena.',pit:'¡Hoyo! Salta.',wagon:'¡Carro! Salta alto sobre el techo.',
 tree:'¡Árbol! Esquiva por un lado.',rescue:'¡Ayuda! Acércate con Acción.',lightning:'¡Rayo! Sal de la zona quemada.',
 slide:'¡Agáchate! Mantén Acción bajo las ramas.'
}

export function rushAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,main,note,gain,win,emit}=g
 main.shield??=0;main.lives??=3;main.hints??=0
 let z=0,water=-14,speed=4.4,floodSpeed=0,grade=0,surface='hierba'
 let short=false,chosen=false,course=routes.long,mark=0,carry=0,victim=false,clean=true
 let sprint=0,roof=0,slow=0,fall=0,fallKind='',edge=false,stance=0,warning=-1,flashed=false,driver=false,flash=0
 let dropHold=0,releaseLoad=false,closed=0,retry=0,hits=0,repelled=0,roofLandings=0
 let lastEvent='',greedStops=0,fallenTrees=0,safeSlides=0,rescueGap=0,waterCatches=0,gateMiss=false
 const used=new Set<number>()
 const fork=8
 s.sky='#485b76';s.ground='#536846';s.x=5;s.front=true

 const doorStart=()=>course.end-14
 const gap=()=>z-water
 const gradeAt=(p:number)=>Math.sin((p-3)*.32)
 const cartX=()=>5+Math.sin(s.t*2.28+.42)*2.39
 const closePct=()=>clamp((water-(course.end-16))/16.8,0,1)
 function penalty(reason:string,magnitude=1.35){
  clean=false;hits++
  const result=g.damage()
  if(result==='shield'){repelled++;note(reason+' · Escudo')}
  else if(result==='heart'){slow=Math.max(slow,.69);water+=magnitude;note(reason);emit('impact',reason)}
 }
 function doorRetry(){
  closed++;clean=false;retry=.94;gateMiss=false;slow=0;sprint=0;roof=0;s.y=s.v=0
  note('Puerta cerrada · Suelta peso o bombea para correr');emit('bad')
 }
 g.logic=dt=>{
  flash=Math.max(0,flash-dt);slow=Math.max(0,slow-dt);roof=Math.max(0,roof-dt)
  sprint=Math.max(0,sprint-1.65*dt)
  if(fall>0){
   fall=Math.max(0,fall-dt);s.scale=.72
   if(!fall){
    s.scale=1
    if(fallKind==='edge'){s.x=6.16;note('Piedra · Volviste al camino')}
    else note('Hoyo · Recuperaste el paso')
   }
  }
  if(retry>0){
   retry=Math.max(0,retry-dt);speed=0
   if(!retry){z=doorStart();water=z-4.45;s.x=5;note('Última subida · Nuevo intento')}
   return
  }
  const atDoor=z>=doorStart()
  const active=chosen?course.events[mark]:undefined
  const distance=active?active.z-z:Infinity
  if(active&&distance<8.02&&warning!==mark){
   warning=mark;flashed=driver=false
   if(['pit','wagon','tree','rescue','lightning','slide'].includes(active.key))emit('callout',vocabulary[active.key])
  }
  if(active?.key==='wagon'&&!driver&&distance<5.27){
   driver=true;emit('callout','¡Cuidado!')
  }
  if(active?.key==='lightning'&&!flashed&&distance<4.95){
   flashed=true;flash=.38;emit('thunder')
  }
  if(atDoor){
   say(carry?'Centro · Pulsa Acción. Mantén para soltar el tesoro.':'Centro · Pulsa Acción para llegar al refugio.')
   if(s.action){sprint=Math.min(3.1,sprint+1.27);dropHold=0;releaseLoad=false}
   if(s.held&&carry&&!releaseLoad){
    dropHold+=dt
    if(dropHold>.48){carry=0;releaseLoad=true;note('Suelta · Corres más ligero');emit('wood')}
   }
   if(!s.held){dropHold=0;releaseLoad=false}
  }else if(!chosen){
   say('Izquierda · Atajo. Centro y derecha · Camino largo.')
  }else if(active&&distance<7.8){
   say(instructions[active.key])
  }else{
   say('Corre al refugio. Mira las señales del camino.')
  }
  if(!atDoor&&s.held&&s.y<.15)stance=.16
  else stance=Math.max(0,stance-dt)
  if(!fall)s.scale=stance>.03?.66:1

  surface='hierba'
  let factor=1
  if(chosen&&z>=course.mud[0]&&z<course.mud[1]){
   if(s.x<3.53){surface='lodo';factor=.63}
   else if(s.x>3.91&&s.x<6.34){surface='piedra';factor=1.16}
   else if(s.x>7.62){surface='borde';factor=.73
    if(!edge&&s.y<.12){edge=true;fall=.53;fallKind='edge';penalty('Borde roto · Vuelve a la piedra',1.05);emit('shatter')}
   }
  }
  grade=gradeAt(z)
  const raw=4.62-carry*.43-(victim?.49:0)+sprint+(roof>0?1.32:0)
  speed=raw*factor*(slow>0?.65:1)*(fall>0?.7:1)
  const old=z
  z+=dt*speed
  floodSpeed=(atDoor?5.38:course.flood-grade*1.12)*(main.stats?.enemySlow||1)
  water+=floodSpeed*dt
  if(!chosen&&z>=fork){
   short=s.x<3.5;course=short?routes.short:routes.long;chosen=true
   note(short?'Atajo · 81 m en total':'Camino largo · 108 m en total');emit('wood')
  }
  if(active&&active.key==='rescue'&&!victim&&distance<2.15&&distance>-.12&&near(active.x||8,.96)&&s.action&&s.y<.25){
   victim=true;rescueGap=gap();note('Rescate · Pesa más. Vida al llegar');emit('bell')
  }
  if(active&&old<active.z&&z>=active.z){
   lastEvent=active.key;mark++
   switch(active.key){
    case 'crate':
     if(near(active.x||8,1.02)&&s.y<.34&&!used.has(active.z)){
      used.add(active.z);carry++;greedStops++;slow=.52
      note('Tesoro · +5 al llegar. Pierdes paso');emit('coin')
     }
     break
    case 'pit':
     if(s.y<.54){
      const result=g.damage(true)
      if(result==='ended')return
      if(result==='heart'){fall=.37;fallKind='pit';slow=.69;water+=1.52;clean=false;hits++;note('Hoyo · Caíste');emit('crumble')}
      else if(result==='shield'||result==='revive'){repelled++;note('Hoyo · A salvo')}
     }
     else{note('Hoyo · Salto limpio');emit('wood');awardHeartPrize(main,'challenge',0,'Salta el hoyo',emit)}
     break
    case 'wagon':
     if(near(cartX(),1.7)){
      if(s.y>=1.08){roof=1.12;s.y=Math.max(s.y,1.19);s.v=5.15;roofLandings++;note('Techo del carro · Impulso');emit('wood')}
      else penalty('Costado del carro · Tarde',1.37)
     }
     break
    case 'tree':
     if(near(active.x||5,short?1.83:1.16))penalty('Árbol · Busca un lado',1.2)
     else{note('Árbol · Esquivado');emit('wood')}
     break
    case 'lightning':
     if(near(active.x||8,1.27)){flash=.44;penalty('Rayo · Zona alcanzada',1.65)}
     else{note('Rayo · Cambiaste de carril');emit('wood')}
     break
    case 'slide':
     if(!s.held||s.y>.18){fallenTrees++;penalty(s.y>.18?'Ramas · Saltaste demasiado alto':'Ramas · Agáchate',1.44)}
     else{safeSlides++;note('Agachado · Pasaste bajo el tronco');emit('wood');awardHeartPrize(main,'challenge',1,'Agáchate bajo el tronco',emit)}
     break
   }
  }
  if(s.done)return
  if(gap()<=.04&&!atDoor){
   waterCatches++;clean=false;carry=0;s.x=5;s.y=s.v=0;slow=.43;water=z-7.3
   const result=g.damage()
   if(result==='ended')return
   note('El agua te alcanzó · Recupera el camino')
   if(result==='heart')emit('bad')
  }
  ;(s as any).lane=true
  s.score=Math.max(0,Math.ceil(course.end-z))+' m · Agua '+Math.max(0,Math.floor(gap()))+' m · '+surface
  if(atDoor&&z>course.end-.33&&!near(5,Math.max(.31,1.12-closePct()*.82))){
   z=course.end-.31;speed=0
   if(!gateMiss){gateMiss=true;note('Puerta · Entra por el centro');emit('wood')}
  }
  if(atDoor&&(gap()<.16||z>course.end-.4&&closePct()>=.88)){
   doorRetry();return
  }
  if(z>=course.end){
   if(victim)main.lives++
   if(clean)main.shield++
   if(short)main.hints++
   gain(4+carry*5)
   note(victim?'Refugio · Viajero a salvo':'Refugio · A salvo');emit('bell');win()
  }
 }

 g.paint=({icon,rect,poly,X,Y,label,line,oval,u,c,w,h,at,draw})=>{
  const depth=(distance:number)=>-.51*distance
  const color=grade>0?'#a18d64':'#cfac7f'
  const painted=painter?.lane(c,29,w,h,{l:X(3.75),r:X(6.25),y:Y(4.65)},{l:X(-.57),r:X(10.57),y:Y(-3.4)},z,Y(0),.51*u,9)
  if(!painted)poly(color,X(3.75),Y(4.65),X(6.25),Y(4.65),X(10.57),Y(-3.4),X(-.57),Y(-3.4))
  if(!painted)for(let i=0;i<9;i++){
   const y=4.4-i*.96+(z%.96)*.75
   const width=2+(4.7-y)*1.11
   line('#6f765973',u*.034,X(5-width*.38),Y(y),X(5+width*.38),Y(y))
  }
  const floodLevel=clamp(.3+gap()*.27,.3,4.4) // far behind him it stands small on the horizon, close behind him it towers over him (it was the other way round)
  if(!painter?.wave(c,w,Y(floodLevel),u*(1.2+(4.4-floodLevel)*.62),s.t)){
  poly('#356886',X(.05),Y(5.9),X(9.96),Y(5.9),X(8.61),Y(floodLevel+.21),X(6.55),Y(floodLevel+.36),X(4.11),Y(floodLevel),X(1.2),Y(floodLevel+.11))
  for(let i=0;i<4;i++){
   const y=floodLevel+i*.24+.07*Math.sin(z*2+i*1.12)
   line(i===0?'#b9e4df':'#70aac0',u*.04,X(.57+i*.31),Y(y),X(9.5-i*.34),Y(y))
  }}
  if(z<doorStart()){
   const rising=gradeAt(z+2.4)>.08
   label(.92,3.69,rising?'sube':'baja','#365d71')
  }
  if(!chosen){
   const y=depth(fork-z)
   icon('flag',2.43,Math.max(-2.4,y),'atajo',.85)
   icon('flag',7.19,Math.max(-2.4,y),'camino largo',.85)
  }
  if(chosen&&z>course.mud[0]-4&&z<course.mud[1]+1){
   const y=depth(clamp(course.mud[0]-z,-1.9,3.85))
   if(painter){at(X(1.86),Y(y+.1),u*.021,()=>draw('mudsnail',s.t));for(let i=0;i<6;i++)at(X(4.3+i%3*.82),Y(y+.75-(i>2?.62:0)),u*.0075,()=>draw('slabstone',s.t));painter.rift(c,'earth',X(7.5),Y(y+.93),u*2.4,u*.95,300)}
   else{rect(.31,y,3.1,1.15,'#71573f')
   rect(3.89,y,2.5,1.19,'#b6b2ab')
   poly('#3e3b4a',X(7.64),Y(y+.85),X(9.78),Y(y+.93),X(10),Y(y-.06),X(7.49),Y(y-.03))}
   label(2.12,y+1.52,'lodo','#614b3c');label(5.16,y+1.52,'piedra','#514c50')
  }
  const target=course.events[mark]
  if(chosen&&target){
   const d=target.z-z
   const y=depth(d),x=target.x||5
   if(target.key==='lightning'&&d<7.92){
    oval(X(x),Y(Math.max(-1.94,y)),u*.82,u*.136,'#382e3c')
    if(flash>0){
     poly('#fff5a3',X(x+.34),Y(5),X(x-.25),Y(3.62),X(x+.13),Y(3.54),X(x-.17),Y(Math.max(-1.94,y)),X(x+.64),Y(3.85),X(x+.26),Y(3.94))
     label(x,2.75,'¡rayo!','#604a55')
    }
   }
   if(d<3.71&&d>-1.5)switch(target.key){
    case 'crate':icon('crate',x,y,'tesoro',.97);break
    case 'pit':
     if(!painter?.rift(c,'earth',X(.1),Y(y+.11),u*9.8,u*.8,target.z*90)){poly('#313142',X(.24),Y(y+.11),X(9.76),Y(y+.11),X(9.9),Y(y-.55),X(.1),Y(y-.55))
     line('#b0a385',u*.05,X(.24),Y(y+.10),X(9.76),Y(y+.10))};label(5,y+1.15,'hoyo','#514759')
     break
    case 'wagon':icon('wagon',cartX(),y,'carro',1.24);break
    case 'tree':icon('log',x,y,'árbol',1.44);break
    case 'rescue':icon('rock',x,y);icon('neighbor',x,y+.46,'ayuda',.83);break
    case 'slide':
     rect(.82,y+.62,8.36,.24,'#634b3a')
     for(let i=0;i<4;i++)icon('log',2.1+i*1.9,y+.65,'',.6)
     label(5,y+1.56,'agáchate','#584554')
     break
   }
  }
  if(victim)icon('neighbor',s.x-.72,.2,'',.79)
  if(z>=doorStart()-1){
   const y=depth(Math.min(3.74,course.end-z))
   const closure=closePct()
   const aperture=2.1*(1-closure)
   rect(3.34,y,3.32,2.84,'#5f5363')
   rect(3.83,y+.07,2.34,2.25,'#332e3c')
   rect(3.83,y+.07,1.17-aperture*.5,2.25,'#a2755e')
   rect(5+aperture*.5,y+.07,1.17-aperture*.5,2.25,'#a2755e')
   icon('torch',3.45,y+.45);icon('torch',6.57,y+.45)
   label(5,y+3.02,retry?'cerrada':'refugio',retry?'#783f46':'#3b6171')
   if(retry)label(5,4.24,'¡Se cerró!','#7c3948')
  }
 }
 g.measure=()=>4*z/course.end
 const rushState=()=>({z,water,gap:gap(),speed,floodSpeed,grade,surface,short,chosen,courseEnd:course.end,
  mud:course.mud.slice(),events:course.events.map(e=>({...e})),mark,upcoming:course.events[mark],
  visible:chosen&&!!course.events[mark]&&course.events[mark].z-z<3.71,warning,driver,flash,cartX:cartX(),
  carry,victim,sprint,roof,slow,fall,edge,stance,closed,retry,hits,repelled,roofLandings,lastEvent,
  greedStops,fallenTrees,safeSlides,rescueGap,waterCatches,gateMiss,door:closePct()})
 return Object.assign(g,{rushState})
}
