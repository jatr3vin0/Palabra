import {scene} from './scene.ts'
import {clamp} from './route.ts'

const windows=[
 {x:3.48,room:4,landing:2.6,word:'primero'},
 {x:5.35,room:1,landing:2.2,word:'segundo'},
 {x:7.33,room:5,landing:5.7,word:'tercero'}
]
const floorNames=['Patio','Segundo','Tercero','Tejado','Primero','Tercero · balcón']

export function windowsAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,hit,main,win,note,gain,say,next,emit}=g
 main.shield??=0;main.hints??=0
 let opening=0,firstKey=false,secondKey=false,roofKey=false,usedFirst=false,usedSecond=false
 let lowerLatch=false,upperLatch=false,stairs=0,wake=0,zip=0,lined=false,health=0,clean=true
 let windowIndex=-1,potCue=-1,windCue=-1,callNear=-1
 const open=(index:number)=>(s.t+index*.81)%3.45<1.42
 const potPhase=()=>s.a%4.25
 const potY=()=>potPhase()>=1.62?4.45-(potPhase()-1.62)*5.24:5.1
 const underAwning=()=>s.held&&near(7.66,.61)
 const windPhase=()=>s.a%3.8
 const wind=()=>windPhase()>=1.24&&windPhase()<2.57?(Math.floor(s.a/3.8)%2?-2.36:2.36):0
 s.sky='#8c826a'

 function transfer(room:number,x:number){
  next(x)
  s.room=room;s.pace=s.art==='medicine'?.7:1
  callNear=-1
  if(room===2){potCue=-1;zip=0}
  if(room===3)windCue=-1
 }
 function warnNeighbor(close:boolean){
  const proximity=close?1:0
  if(callNear===proximity)return
  callNear=proximity
  emit('pitch',close?3:1)
  emit('callout',close?'¡Aquí! Cerca':'¡Aquí! Lejos')
 }
 function knock(x:number,message:string){
  if(s.inv<=0){
   if(!main.shield)clean=false
   hit(x);note(message)
  }
 }
 g.logic=dt=>{
  s.pace=s.art==='medicine'?.69:1
  if(s.art==='medicine'&&s.tap&&s.v>0&&s.y<=8*dt)s.v=5.65
  s.score=floorNames[s.room]+(s.art==='medicine'?' · Medicina':'')
  opening=Math.max(0,opening-dt)
  if(!s.room){
   if(stairs>0){
    stairs+=dt;s.pace=0;s.x=9.05;s.y=stairs*1.37;s.v=0
    if(stairs>=1.47){stairs=0;note('Escalera segura · Segundo');transfer(1,1.32)}
    return
   }
   say(s.art?'Lleva la medicina. Mira dentro y fuera.':'Toma la medicina · Acción.')
   if(s.action){
    if(near(1,.5)){
     s.art=s.art?'':'medicine';note(s.art?'Medicina · Usa ambas manos':'Medicina en el soporte')
     return
    }
    if(near(1.88,.28)){
     if(usedFirst)note('Sin regreso · La llave cerró el atajo primero')
     else if(lowerLatch){windowIndex=-1;transfer(4,6.56)}
     else note('Cerrado desde dentro · Busca el pestillo')
     return
    }
    if(near(2.61,.28)){
     if(usedSecond)note('Sin regreso · La llave cerró el atajo segundo')
     else if(upperLatch){windowIndex=-1;transfer(1,5.98)}
     else note('Cerrado desde dentro · Busca el pestillo')
     return
    }
    const index=windows.findIndex(window=>near(window.x,.41))
    if(index>=0){
     const port=windows[index]
     if(open(index)){
      windowIndex=index;transfer(port.room,port.landing);note('Dentro · '+port.word)
     }else{emit('wood');knock(1.13,'Cerrado · ¡La planta mordió!')}
     return
    }
    if(near(9.05,.6)){
     stairs=dt;note('Escalera cubierta · Segundo')
     return
    }
   }
   if(s.tap&&near(8.54,.53)){
    if(s.art==='medicine'){s.v=0;note('Ambas manos ocupadas · Usa la escalera')}
    else{windowIndex=-1;transfer(1,2.2);note('Sube · Balcón segundo')}
   }
  }else if(s.room===4){
   say('Primero · Busca la llave y el pestillo.')
   if(s.action&&near(5.03,.55)&&!firstKey&&!usedFirst){firstKey=true;gain();note('Llave del primero')}
   else if(s.action&&near(6.56,.58)){
    if(!usedFirst){lowerLatch=true;emit('wood');note('Abre · Pestillo del primero')}
    else note('Sin regreso · El atajo quedó cerrado')
   }else if(s.action&&near(1.2,.52)){
    if(lowerLatch&&!usedFirst){transfer(0,1.9);note('Fuera · Atajo abierto')}
    else note('Cerrado · Abre desde el pestillo')
   }else if(s.action&&near(8.5,.62)){transfer(0,3.47);note('Fuera · Ventana del primero')}
  }else if(s.room===1){
   wake=Math.max(0,wake-dt)
   if(s.held)s.pace*=.65
   say(!usedFirst?'Abre con la llave primero.':wake>0?'Espera · El huésped vigila.':'Despacio · El huésped duerme.')
   if(!usedFirst&&s.x>3.24){s.x=3.24;if(s.ttl<=0)note('Cerrado · Llave del primero')}
   if(usedFirst&&s.x>4.05&&s.x<5.34&&!s.held&&s.axis&&!s.y){
    if(!wake){note('¡Ruido! El huésped cierra la puerta');emit('wood')}
    wake=2.32;clean=false
   }
   if(s.x>7.84&&wake){s.x=7.84;if(s.ttl<=0)note('Puerta bloqueada · Espera en silencio')}
   if(s.action&&near(1.42,.43)){transfer(0,5.34);note('Fuera · Ventana del segundo');return}
   if(s.action&&near(3.18,.47)&&!usedFirst){
    if(firstKey){firstKey=false;usedFirst=true;lowerLatch=false;emit('wood');note('Sin regreso · Atajo primero cerrado')}
    else note('Cerrado · Llave del primero')
    return
   }
   if(s.action&&near(5.98,.34)){
    if(!usedSecond){upperLatch=true;emit('wood');note('Abre · Pestillo del segundo')}
    else note('Sin regreso · Atajo segundo cerrado')
   }else if(s.action&&near(6.78,.42)&&!secondKey&&!usedSecond){
    secondKey=true;gain();note('Llave del segundo')
   }else if(s.action&&near(8.26,.53)){
    if(wake)note('Puerta bloqueada · Espera en silencio')
    else if(secondKey||usedSecond){
     secondKey=false;usedSecond=true;upperLatch=false;emit('wood');transfer(5,5.7);note('Sin regreso · Atajo segundo cerrado')
    }else note('Cerrado · Llave del segundo')
   }
  }else if(s.room===5){
   warnNeighbor(false)
   say('Balcón tercero. Abre hacia las cuerdas.')
   if(s.action&&near(1.27,.53)){transfer(0,7.33);note('Fuera · Ventana del tercero');return}
   if(s.action&&near(6.95,.66)){
    if(usedSecond){transfer(2,1.35);note('Dentro · Cuerdas del tercero')}
    else note('Cerrado · Gira la llave del segundo')
   }
  }else if(s.room===2){
   const close=s.x>7.58
   if(close&&callNear!==1||s.x<7.15&&callNear!==0)warnNeighbor(close)
   say(zip===1?s.x<4.75?'Rápido · Salta la sábana.':'Rápido · Agáchate bajo la sábana.':lined?'Maceta · Refúgiate bajo el toldo.':'Rápido · Agarra la cuerda.')
   if(s.action&&near(1.38,.46)&&!lined&&zip===0){zip=1;note('Rápido · La cuerda no se detiene')}
   if(!lined&&zip===0&&s.x>1.8){s.x=1.8;if(s.ttl<=0)note('Agarra la cuerda · Acción')}
   if(zip===1){
    s.pace=0;s.x+=dt*3.77
    if(near(4.04,.29)&&s.y<.43&&s.inv<=0){
     knock(1.37,'Sábana baja · Salta antes')
     if(s.x<2)zip=0
    }else if(near(5.57,.27)&&(!s.held||s.y>.4)&&s.inv<=0){
     knock(1.37,'Sábana alta · Agáchate')
     if(s.x<2)zip=0
    }
    if(s.x>=6.79){lined=true;zip=0;s.pace=s.art==='medicine'?.69:1;note('Balcón · Suelta la cuerda')}
    return
   }
   if(lined&&underAwning())s.pace*=.62
   if(lined){
    const cycle=Math.floor(s.a/4.25)
    if(potPhase()>1&&potPhase()<1.62&&potCue!==cycle){potCue=cycle;emit('callout','¡Cuidado, arriba!')}
    if(potY()>=0&&potY()<.62&&near(7.67,.48)&&!underAwning()&&s.y<.33)knock(6.81,'Maceta · Refúgiate bajo el toldo')
   }
   if(lined&&near(8.58,.36)&&s.action&&!roofKey){roofKey=true;note('Llave del tercero · Sin regreso')}
   if(lined&&near(9,.55)&&s.art&&s.held){
    health=Math.min(1,health+dt)
    s.score='Cura '+Math.round(health*100)+'%'
    if(health===1){s.art='';gain(4);note('Vecino curado · +4');emit('bell')}
   }
   if(lined&&near(9.26,.32)&&s.action&&!s.art){
    if(health<1)note('Falta medicina · Vuelve por el balcón')
    else if(!roofKey)note('Cerrado · Llave del tercero')
    else{roofKey=false;transfer(3,1.63);note('Sin regreso · Tejado abierto');return}
   }
   if(s.action&&!s.art&&health<1&&near(1.34,.4)&&lined){transfer(5,6.94);lined=false}
  }else{
   const cycle=Math.floor(s.a/3.8)
   if(windPhase()>.59&&windPhase()<1.24&&windCue!==cycle){
    windCue=cycle;emit('callout','¡Viento! Agáchate');note('Viento · Agáchate')
   }
   say('Agáchate con Acción. Salta el hueco.')
   s.pace=s.held?.52:1
   if(!s.held)s.x=clamp(s.x+wind()*dt,.2,9.8)
   if(s.x<.33&&!s.held&&wind())knock(1.63,'Viento · Caída cerca del borde')
   if(s.x>4.35&&s.x<5.59&&s.y<.22){
    knock(3.31,'Hueco · Salta desde la marca')
    s.x=3.31
   }
   if(s.action&&near(1.27,.37))note('Sin regreso · El tejado está cerrado atrás')
   if(s.x>9.05&&s.axis>0){if(clean)main.shield++;if(lined)main.hints++;win()}
  }
 }
 g.paint=({icon,rect,label,line,oval,poly,X,Y,u})=>{
  for(let x=1;x<10;x+=2){rect(x-.74,1,1.48,3,'#b6916e');rect(x-.51,2.03,1.02,1.54,'#493a4a')}
  if(!s.room){
   if(!s.art)icon('medicine',1.05)
   if(lowerLatch||usedFirst)icon('door',1.88,0,usedFirst?'sin regreso':'atajo 1',.65)
   if(upperLatch||usedSecond)icon('door',2.61,0,usedSecond?'cerrado':'atajo 2',.65)
   for(const [index,port] of windows.entries()){
    const ready=open(index)
    icon('window',port.x,0,'')
    label(port.x,3.26,port.word)
    label(port.x,1.51,ready?'abierto':'cerrado',ready?'#285951':'#793d45')
    if(!ready){
     const head=port.x+.14+Math.sin(s.t*10+index)*.11
     const jaw=.07+.18*Math.abs(Math.sin(s.t*13+index))
     icon('plant',port.x+.14,0,'',.75)
     line('#4f7950',3,X(port.x+.14),Y(.52),X(head),Y(.83))
     oval(X(head),Y(.88+jaw),u*.25,u*.13,'#476c40')
     oval(X(head),Y(.85-jaw),u*.23,u*.10,'#476c40')
     poly('#f7deb1',X(head-.12),Y(.85+jaw),X(head-.02),Y(.86+jaw),X(head-.06),Y(.76+jaw))
     poly('#f7deb1',X(head+.14),Y(.85-jaw),X(head+.04),Y(.85-jaw),X(head+.09),Y(.95-jaw))
    }
   }
   label(5.36,4.19,'dentro')
   icon('vine',8.54,1.1,'sube')
   for(let i=0;i<5;i++)rect(8.73+i*.17,i*.18,.57,.18,'#b07e5b')
   label(9,4,'escalera')
  }else if(s.room===4){
   label(4.72,3.48,'balcón primero')
   icon('door',1.2,0,lowerLatch&&!usedFirst?'fuera':'cerrado')
   if(!firstKey&&!usedFirst)icon('key',5.03,0,'primero')
   icon('lever',6.56,0,'abre')
   icon('window',8.5,0,'fuera')
  }else if(s.room===1){
   icon('window',1.42,0,'fuera')
   icon('door',3.18,0,usedFirst?'abierto':'cerrado')
   if(!usedFirst)label(3.4,3.06,'sin regreso')
   icon('bed',4.66,0,'despacio')
   icon('lever',5.98,0,'abre')
   if(!secondKey&&!usedSecond)icon('key',6.78,0,'segundo')
   label(8.26,3.1,'sin regreso')
   icon('door',8.26,0,wake?'espera':'tercero')
   if(wake)icon('neighbor',7.82,0,'despierto')
  }else if(s.room===5){
   label(5.3,3.12,'balcón tercero')
   icon('window',1.27,0,'fuera')
   icon('door',6.95,0,usedSecond?'dentro':'cerrado')
   label(7.62,3.62,'¡Aquí! Lejos')
  }else if(s.room===2){
   line('#372738',4,X(1.34),Y(1.76),X(6.83),Y(1.76))
   icon('chain',1.34,0,'rápido')
   icon('linen',4.04,-.17,'salta',.65)
   icon('linen',5.55,1.08,'agáchate',.76)
   rect(7.04,1.42,1.24,.19,'#c0906e')
   label(7.66,2.57,'toldo')
   if(lined&&potPhase()>1&&potY()>=0){
    oval(X(7.66),Y(.06),u*(.24+Math.max(0,4.64-potY())*.058),u*.103,'#45293899')
    icon('pot',7.67,potY())
    if(potPhase()<1.62)label(7.65,3.62,'¡Cuidado, arriba!')
   }
   if(!roofKey&&health<1)icon('key',8.58,0)
   icon(health===1?'wave':'neighbor',9,0,health===1?'curado':'curar',health===1?1:.82)
   if(lined)label(7.79,3.55,callNear===1?'¡Aquí! Cerca':'¡Aquí! Lejos')
  }else{
   rect(4.35,-1.07,1.24,1.22,'#35243d')
   icon('flag',5,2.74,'viento')
   if(wind()||windPhase()>.59&&windPhase()<1.24){
    for(let i=0;i<4;i++){
     const x=2+(i*2.34+s.t*(wind()||1))%7
     icon('gust',x,.48+i*.32,'',.61)
    }
    label(7.09,2.27,'agáchate')
   }
   icon('gate',9.18)
  }
 }
 g.measure=()=>health*4
 return Object.assign(g,{houseNetwork:()=>({windowIndex,firstKey,secondKey,roofKey,usedFirst,usedSecond,lowerLatch,upperLatch,stairs,wake,zip,lined,health,clean,callNear,open:windows.map((_,i)=>open(i)),potY:potY(),potPhase:potPhase(),underAwning:underAwning(),wind:wind(),windPhase:windPhase()})})
}
