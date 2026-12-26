import {scene} from './scene.ts'
import {painter} from './art.ts'
import {clamp} from './route.ts'

const lanes=[2,8,5,2,8,2],names=['izquierda','derecha','centro','izquierda','derecha','izquierda']
const reach=6
const bridge=2

export function nightAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,main,hit,gain,next,win,note,emit}=g
 let flood=0,wave=0,announced=-1,ven=0,free=0,panic=false,oilDrop=-1
 let highest=0,oil=1,friend=0,echo=0,bat=0,z=0,mud=0,multi=1,hand=0,water=0,helped=false,dry=false
 let stumble=0,treeBeat=-1,bridgeBroken=false,bridgeChecked=false,perched=false
 const lamp=()=>oil*(s.held?3:1.85)
 const cell=()=>Math.min(lanes.length-1,Math.floor(z/reach))
 const remaining=()=>reach*(cell()+1)-z
 const speed=()=>mud?.3:(s.held?.75:1)*(dry&&cell()===1?.86:1)
 const companionGap=()=>z-friend
 const warns=()=>flood>=18
 const marker=()=>z%reach<1.5&&Math.abs(companionGap())<4
 const trees=()=>s.a%3.5
 s.x=5;s.sky='#111333';s.ground='#252238';s.art='lamp';s.rise=2.9;s.front=true

 function nearMiss(){
  multi++
  gain(multi)
  note('¡Cerca! ×'+multi+' · +'+multi)
 }
 function hazard(message:string){
  multi=1
  hit(5)
  note(message)
 }
 function startClimb(){
  next(5)
  water=0
  s.ttl=0
 }
 g.logic=dt=>{
  s.pace=s.room===1&&stumble>0?0:mud&&s.room===0?.45:1
  ;(s as any).lane=s.room===0
  s.score=s.room===2?'Manos '+hand+'/4':s.room===1?'Espera el paso':'Aceite '+Math.round(oil*100)+'% · cerca ×'+multi
  if(!s.room){
   const i=cell(),left=remaining(),phase=reach-left
   const hint=i===bridge&&left<2.3?'Uno a solas · Dos juntos':marker()?'Acción · Ven':'Acción · ¿Dónde?'
   say(mud?'¡Barro! Salta para salir.':warns()?'¡Viene el agua! Sube a la piedra.':hint)
   if(s.action){
    if(ven<=0&&marker()){friend=z;panic=false;ven=4;oilDrop=z+1.2;helped=true;note('¡Ven! · Aceite adelante');emit('callout','¡Ven!')}
    else{echo=2;bat=2;emit('callout','¿Dónde?');emit('bell')}
   }
   if(oilDrop>=0&&z>=oilDrop){
    if(near(4.1,1.2)){oil=1;gain();note('Aceite · Lámpara llena')}
    oilDrop=-1
   }
   echo=Math.max(0,echo-dt);bat=Math.max(0,bat-dt);ven-=dt;free-=dt
   const sight=lamp()
   if(i!==announced&&left<=sight+speed()*.5){
    announced=i
    emit('callout','¡'+names[i]+'!')
   }
   if(companionGap()>4&&!panic){panic=true;note('¡Espera al viajero!')}
   const prevFlood=flood
   flood+=dt
   if(prevFlood<18&&warns()){emit('callout','¡Viene el agua!');emit('flood-roar')}
   if(flood>=20){
    flood-=20;wave=1.1
    if(s.x<3.65&&s.y<.65)hazard('¡Agua! · Salta a la piedra')
    else if(s.x<3.65)nearMiss()
   }
   wave=Math.max(0,wave-dt)
   perched=(warns()||wave>0)&&near(3.5,.65)&&s.y>.6&&s.y<.82&&s.v<=0
   if(perched){s.y=.74;s.v=0}
   if(bat>0&&bat<.55&&s.y<.56&&s.inv<=0)hazard('Murciélago · Salta')
   if(i===1&&phase<2.8&&near(5)&&!s.y&&free<=0&&!mud)mud=3
   if(i===1&&phase<2.8&&near(8))dry=true
   if(s.tap&&mud){mud--;if(!mud)free=2.2;oil=Math.max(.35,oil-.15);emit('wood');note(mud?'Barro · '+mud+' saltos':'¡Libre! · Menos aceite')}
   friend=Math.min(z,friend+dt*(panic?.44:ven>0?1.06:.85))
   if(i===bridge&&left<1.35&&near(5,1.2)&&companionGap()>1){friend+=dt*1.4;return}
   if(i===bridge&&left<1.2&&near(2,1.05)&&!bridgeChecked){
    bridgeChecked=true
    if(companionGap()<1){
     bridgeBroken=true
     hazard('Uno · Se rompió')
     emit('shatter','Puente roto')
    }
    else note('Uno · Paso a solas')
   }
   z+=dt*speed()
   if(z>=reach*(i+1)){
    const atBridge=i===bridge&&(bridgeBroken||near(2,1.45)||near(5,1.45))
    const d=Math.abs(s.x-lanes[i])
    if(!atBridge&&d>1.45&&s.y<.65)hazard('Faltó la piedra · '+names[i])
    else if(!atBridge&&d>.65&&d<=1.45)nearMiss()
    else{multi=1;gain();if(i===bridge&&!bridgeBroken&&near(5))note('Dos · Los dos cruzaron')}
   }
   if(z>=reach*lanes.length){next(5);s.rise=0;s.front=false}
  }else if(s.room===1){
   if(stumble>0){
    stumble-=dt
    say('Agua bajo el árbol · Recupera el paso')
    if(stumble<=0){s.x=5;s.a=0}
    return
   }
   const t=trees(),beat=t<.9?0:t<2?1:2
   say(beat===2?'¡Ahora! Corre a la derecha.':beat===0?'Espera bajo el árbol.':'Espera…')
   if(beat!==treeBeat){treeBeat=beat;emit(beat===2?'callout':'wood',beat===2?'¡Ahora!':undefined)}
   if(beat<2&&s.axis){
    const result=g.damage(true)
    if(result==='ended')return
    stumble=.68;s.x=2.25;s.y=s.v=0
    if(result==='heart'){emit('impact','Rama · Espera la señal');note('¡Rama! · Caíste al agua')}
   }
   if(beat===2&&s.x>7.5)startClimb()
  }else{
   water+=dt*(.45+s.a*.065)
   const x=hand%2?8:2
   say(x===2?'Mano izquierda. Toca para subir.':'Mano derecha. Toca para subir.')
   if(s.tap&&near(x,1.4)){hand++;if(hand>highest){highest=hand;gain(2)}else note('Paso recuperado')}
   else if(s.tap){
    if(g.reject(x===2?'izquierda':'derecha'))return
    note(x===2?'← Mano izquierda':'Mano derecha →')
   }
   if(hand<4&&water>hand+2){hand=Math.max(0,hand-1);water=hand;s.a=0;hit(5);note('El agua subió · Recupera el paso')}
   if(hand===4){if(helped)main.hints=(main.hints||0)+1;if(dry&&oil===1)main.shield=(main.shield||0)+1;win()}
  }
 }
 g.paint=({icon,label,rect,poly,X,Y,line,oval,u,c,w,h})=>{
  if(!s.room){
   const radius=lamp(),i=cell(),depth=(d:number)=>-.72*d
   if(!painter?.lane(c,20,w,h,{l:X(4.05),r:X(5.95),y:Y(4.4)},{l:X(-.8),r:X(10.8),y:Y(-4.2)},z,Y(0),.72*u,9))poly('#6e5646',X(4.05),Y(4.4),X(5.95),Y(4.4),X(10.8),Y(-4.2),X(-.8),Y(-4.2))
   const lampColor=oil<.72?'#d8a45c55':'#ffdf8a7a' // light lies ON the path: you see the stones through it
   const lightWidth=Math.min(4.7,2.15+radius*.7)
   if(painter){ // the lamp lights the ground before his feet
    const far=u*(1.1+radius*.75),gx=X(s.x),gy=Y(depth(radius)*.45);c.save();c.translate(gx,gy);c.scale(1,.62);c.globalCompositeOperation='lighter';const l=c.createRadialGradient(0,0,far*.1,0,0,far);l.addColorStop(0,oil<.72?'#8a5a2a99':'#c9954caa');l.addColorStop(.55,oil<.72?'#5a3a1e55':'#80592d66');l.addColorStop(1,'#00000000');c.fillStyle=l;c.beginPath();c.arc(0,0,far,0,7);c.fill();c.restore()
   }else poly(lampColor,X(s.x-1.25),Y(0),X(s.x+1.25),Y(0),X(s.x+lightWidth),Y(depth(radius)),X(s.x-lightWidth),Y(depth(radius)))
   if(!painter)for(let j=1;j<=Math.floor(radius+.001);j++){
    const y=j-z%1
    line('#e3bd6766',1.5,X(s.x-1.5-y*.4),Y(depth(y)),X(s.x+1.5+y*.4),Y(depth(y)))
   }
   if(z<3.65){
    icon('stepstone',5,depth(.8),'',.8)
    label(5,2.25,s.held?'lento · 3 piedras':'rápido · luz corta')
   }
   if(!painter||wave>0||flood>18)rect(.12,-2.25,3.45,Math.max(.18,wave*2.8+Math.max(0,flood-18)*.27),wave>0?'#378db0':'#213f5c')
   if(warns()||wave>0)icon('stone',3.5,.67)
   if(warns()){
    label(5,3.8,'¡Viene el agua! · Salta',Math.floor(flood*4)%2?'#713648':'#1e4061')
   }
   if(wave>0){
    for(let j=0;j<4;j++){
     const y=depth(j*.5+wave*.5)
     line('#adf4ee',2,X(.2),Y(y),X(2.7),Y(y-.07))
    }
   }
   for(let n=i;n<Math.min(lanes.length,i+3);n++){
    const y=reach*(n+1)-z
    const echoStone=echo>0&&n-i===Math.min(2,Math.floor((2-echo)*1.5))
    if(echoStone&&y>radius){
     const at=Math.min(4.8,radius+.42+(n-i)*.73)
     oval(X(lanes[n]),Y(depth(at)),u*.78,u*.14,'#f1d774')
     icon('stepstone',lanes[n],depth(at),'',.63)
    }
    if(y>radius)continue
    if(n===bridge){
     for(const x of [2,5]){
      if(x===2&&bridgeBroken){icon('rock',x,depth(y));continue}
      rect(x-.63,depth(y),1.26,-depth(2.4),x===2?'#7a493a':'#896645')
      for(let plank=1;plank<5;plank++){
       const board=depth(y-plank*.48)
       line('#d8ad74',2,X(x-.55),Y(board),X(x+.55),Y(board))
      }
      label(x,depth(y)+1.16,x===2?'uno':'dos')
     }
    }else icon('stepstone',lanes[n],depth(y),n===1?'seco':names[n])
   }
   if(i===1&&z%reach<3){
    icon('mud',5,depth(Math.min(radius*.66,2.8-z%reach)))
    rect(7.38,depth(radius),1.24,-depth(radius),'#896645') // dry boards beside the mud
    for(let plank=0;plank<4;plank++){const board=depth(radius*(plank+.5)/4);line('#5a3a22',2,X(7.42),Y(board),X(8.58),Y(board))}
    label(8,.44,'seco')
   }
   if(oilDrop>=z)icon('lamp',4.1,depth(oilDrop-z),'aceite',.55)
   icon('neighbor',s.x-.9,Math.min(2.65,.24+companionGap()*.51))
   if(ven<=0&&marker())label(6.4,1.55,'ven · Acción')
   if(panic)label(s.x-1.05,1.55,'¡Ven!')
   if(bat>0)icon('bat',s.x+Math.sin(s.t*8)*bat*.65,bat)
  }else if(s.room===1){
   rect(.1,-.45,3.05,stumble>0?.73:.36,'#3178ab')
   icon('pine',5,1,'paciente')
   const t=trees()
   if(t<2)icon('rock',stumble>0?2.25:6.15,stumble>0?stumble*1.2:Math.max(.12,3.2-t%1*3))
   else label(7,2,'¡Ahora! →')
  }else{
   poly('#45394c',X(.9),Y(-.4),X(2.9),Y(5),X(7.1),Y(5),X(9.1),Y(-.4))
   rect(0,-1,10,Math.max(0,1+water-hand),'#327696')
   for(let ripple=0;ripple<3;ripple++){
    const y=water-hand-ripple*.19
    if(y>-.92)line('#79b8c8',1.5,X(.5+ripple*.65),Y(y),X(9.5-ripple*.65),Y(y))
   }
   for(let j=0;j<4-hand;j++){
    const y=1+j
    const x=(hand+j)%2?8:2
    icon('rock',x,y,j?'':hand%2?'mano derecha':'mano izquierda',j?.68:1.1)
   }
  }
 }
 g.measure=()=>hand
 return Object.assign(g,{nightState:()=>({z,cell:cell(),flood,wave,oil,radius:lamp(),friend,panic,oilDrop,echo,bat,mud,multi,hand,water,stumble,bridgeBroken,bridgeChecked,announced,dry,perched})})
}
