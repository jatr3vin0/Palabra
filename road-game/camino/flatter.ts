import {scene} from './scene.ts'
import {painter} from './art.ts'
import {clamp} from './route.ts'

const mirrors35=['derecha','izquierda']
const cave35=['primera izquierda','primera derecha','derecha reflejada','izquierda reflejada']

export function flatterAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{near,main,gain,hit,note,say,win,emit}=g
 const s=Object.assign(g.s,{actionLabel:''})
 main.hints??=0;main.shield??=0;main.lives??=3
 let index=0,praise=0,companion=4.57,fork=0,branchStart=0,lockBack=0,bail=0,alert=-1,warningAt=0,openedAt=0,trapOpen=false
 let trapHits=0,clears=0,spring=0,springs=0,key=false,pan=0,life=0,keyUses=0,map=0
 let toll='',tollAt=0,paid=0,travel=0,hazard=-.92,longHits=0
 let cable=0,speed=0,pumped=0,pumpPending=false,pumpHold=0,curveHits=0,hangingHit=0,hangingClear=0,lean=0,leanDir=0
 let offers=3,accepted=0,refuseWait=0,blocked=0,bossJolt=0,bossMarks=0,praisedOffer=4
 const walked=new Set<number>()
 const opened=new Set<string>()
 s.x=5;s.sky='#81977b';s.ground='#7f694d'
 const trueSide=()=>-1
 const currentPath=()=>index*2+(fork>0?1:0)
 const safeBranch=()=>fork===trueSide()
 const gateStop=()=>offers===3?7.92:offers===2?8.08:8.18
 const curve=()=>cable>=9.18&&cable<13.88

 function region(room:number,x=1.09){
  s.room=room;s.x=x;s.y=s.v=s.vx=s.a=0;s.pace=1;s.actionLabel=''
  spring=0
 }
 function resetFork(){
  region(index,5);fork=0;praise=0;companion=4.61;alert=-1;trapOpen=false
 }
 function commit(side:number){
  fork=side;branchStart=s.t;alert=-1;trapOpen=false
  region(5,1.11);companion=.7
  note(side===trueSide()?'Huellas · Elegiste el paso marcado':'Seguro · Eso dice el cartel…')
 }
 function nextFork(){
  if(index===0){index=1;resetFork();note('Espejo · Lee derecha en el cartel')}
  else{region(2,5);note('Corto o largo · Tú eliges')}
 }
 function callPraise(side:number){
  if(side!==praise&&side){
   emit('callout',side===trueSide()?'Excelente':'¡Excelente!')
   companion=Math.min(s.x+.34,9.55)
  }
  praise=side
 }
 function showMap(){
  map=4.5
  note('Mapa · '+walked.size+' de 4 caminos');emit('wood')
 }
 function trapSignal(){
  alert=index===0?.52:.37;warningAt=s.t
  const word=index===0?'¡Cuidado!':'¡Cae!'
  emit('callout',word);note(word)
 }
 function goCable(short:boolean){
  travel=s.t-tollAt;region(3,5);speed=0;cable=short?4.83:0
  note(short?'Corto · Subes al cable antes':'Largo · Llegaste al cable')
 }

 g.logic=dt=>{
  s.actionLabel=''
  map=Math.max(0,map-dt)
  refuseWait=Math.max(0,refuseWait-dt)
  lean=Math.max(0,lean-dt)
  s.score='Mapa '+cave35.map((_,i)=>walked.has(i)?'●':'○').join(' ')
  if(s.room<=1){
   const side=s.x<3.72?-1:s.x>6.29?1:0
   callPraise(side)
   companion+=(s.x-.63-companion)*dt*3.12
   say(index===0?'Mira las huellas y las ramas rotas.':'Espejo · Lee el cartel que dice derecha.')
   if(s.action&&near(5,.61))showMap()
   if(s.x<2.09||s.x>7.91)commit(s.x<5?-1:1)
  }else if(s.room===5){
   const safe=safeBranch()
   const spot=index===0?6.39:6.04
   companion+=(s.x-.68-companion)*dt*2.41
   say(safe?'Seguro · Los cofres dicen lo que guardan.':s.x<4.78?'Regresa cuesta una vida.':'No creas al cartel. Escucha la trampa.')
   if(s.x<.97){
    s.x=.97
    if(!lockBack||s.ttl<=0){lockBack++;note('Cruce cerrado · Regresa desde la mitad');emit('wood')}
   }
   if(s.x>2.51&&!walked.has(currentPath())){walked.add(currentPath());note('Mapa · Camino recorrido');emit('wood')}
   if(s.action&&near(4.24,.45)){
    if(main.lives<=1){note('Regresa · Necesitas una vida para pagar');emit('wood')}
    else{main.lives--;bail++;resetFork();note('Regresa · −1 vida');emit('heartHit',{lives:main.lives});emit('bad');return}
   }
   if(!safe){
    if(alert<0&&!trapOpen&&s.x>(index===0?4.27:4.39))trapSignal()
    if(alert>=0){
     alert-=dt
     if(alert<=0){alert=-1;trapOpen=true;openedAt=s.t}
    }
    if(trapOpen&&Math.abs(s.x-spot)<.44&&s.y<.57&&s.inv<=0){
     trapHits++;hit(spot-.71);note(index===0?'Púas · ¡Cuidado!':'Hoyo · ¡Cae!');emit('impact',index===0?'Púas':'Hoyo')
    }
    if(trapOpen&&near(spot,.31)&&s.y>.58&&!opened.has('salto'+index)){
     clears++;opened.add('salto'+index);note('Salto · Pasaste la trampa');emit('wood')
    }
    if(s.action&&near(7.17,.52)&&!opened.has('falso'+index)){
     opened.add('falso'+index);spring=.62;s.v=8.26;s.y=Math.max(.08,s.y);springs++
     note('Tesoro falso · Resorte hacia atrás');emit('impact','Resorte')
    }
    if(spring>0){spring=Math.max(0,spring-dt);s.x=Math.max(.99,s.x-dt*5.63)}
   }else{
    if(index===0&&s.action&&near(5.7,.53)&&!opened.has('pan')){
     pan++;opened.add('pan');gain(4);note('Pan · Cuatro monedas');emit('bell')
    }
    if(index===1&&s.action&&near(5.72,.53)&&!opened.has('llave')){
     key=true;opened.add('llave');gain(4);note('Llave · Abre el atajo al cable');emit('bell')
    }
    if(s.action&&near(7.43,.52)&&!opened.has('vida')){
     life++;opened.add('vida');main.lives++;note('Vida · +1');emit('bell')
    }
   }
   if(s.x>9.22)nextFork()
  }else if(s.room===2){
   say('Corto · Tres monedas. Largo · Cruza la cuesta.')
   if(s.action&&near(2.06,.59)){
    if(s.coins>=3){s.coins-=3;paid+=3;toll='corto';tollAt=s.t;goCable(true)}
    else note('Corto · Faltan tres monedas')
   }else if(s.x>8.38){
    toll='largo';tollAt=s.t;hazard=-.91;region(6);note('Largo · La cuesta se hunde detrás')
   }
  }else if(s.room===6){
   say('Largo · Corre. La tierra cede detrás.')
   hazard+=dt*3.18
   if(s.x<hazard+.14){
    hazard=-.91;longHits++;s.x=1.1;s.y=s.v=0;note('La cuesta cedió · Repite');emit('impact','Cuesta')
   }
   if(s.x>9.26)goCable(false)
  }else if(s.room===3){
   const curveAhead=cable>=7.43&&cable<13.88
   s.actionLabel=curveAhead?'Frena':'Bombea'
   s.score='Cable · '+Math.floor(cable)+'/25 · '+speed.toFixed(1)
   say(curveAhead?'Frena · Mantén para reducir la velocidad.':cable>14&&cable<21?'Inclínate a un lado para esquivar.':'Bombea con toques para mover el cable.')
   if(s.action){pumpPending=true;pumpHold=0}
   if(pumpPending){
    if(s.held)pumpHold+=dt
    else{
     if(pumpHold<.25){speed=Math.min(6.43,speed+1.86);pumped++}
     pumpPending=false
    }
   }
   speed=Math.max(0,speed-(s.held?4.83:.52)*dt)
   if(s.axis){lean=.34;leanDir=Math.sign(s.axis)}
   const old=cable
   cable+=speed*dt
   if(curve()&&speed>4.26&&old<10.31&&cable>=10.31){
    curveHits++;cable=8.46;speed=1.17
    note('Curva · Frena antes de entrar');emit('impact','Curva')
   }
   if(old<18.89&&cable>=18.89){
    if(near(5,1.26)||!lean&&Math.abs(s.x-5)<1.78){
     hangingHit++;cable=16.63;speed=1
     note('Ramas del cable · Inclínate');emit('impact','Cable')
    }else{
     hangingClear++;note('Inclinación · Esquivaste las ramas');emit('wood')
    }
   }
   if(cable>=25.1){
    region(4,key?6.33:5.03);companion=7.63
    if(key){keyUses++;note('Llave · Abre el paso derecho');emit('wood')}
    else note('La última encrucijada')
   }
  }else{
   bossJolt=Math.max(0,bossJolt-dt)
   s.score='Rechazos '+(3-offers)+'/3'
   say(!offers?'La salida está libre.':offers===3?'No, gracias · Rechaza el primer regalo.':offers===2?'No, gracias · Ofrece dos regalos.':'No, gracias · Rechaza el último trato.')
   const right=near(7.71,1.11)
   if(offers&&right){
    s.actionLabel='No, gracias'
    if(praisedOffer!==offers&&refuseWait<=0){
     praisedOffer=offers;emit('callout',offers===3?'¡Excelente!':offers===2?'¡Excelente! Dos regalos.':'¡Excelente! Un último regalo.')
    }
   }
   if(s.x<2.3||s.x>4.39&&s.x<5.61&&s.axis<0){
    if(!bossMarks||s.ttl<=0){bossMarks++;note('Ese sendero termina en la trampa');emit('wood')}
   }
   if(offers&&s.x>gateStop()){
    s.x=gateStop()
    if(!bossJolt){
     bossJolt=.72;blocked++;accepted++;s.v=s.y>.16?1.6:0
     note('Regalo · Bloqueó la salida');emit('impact','Regalo')
    }
   }
   if(offers&&right&&s.action&&refuseWait<=0){
    refuseWait=.47;offers--;gain();emit('callout','No, gracias')
    note(offers===2?'Primero rechazado · Insiste con dos regalos':offers===1?'Segundo rechazado · Última oferta':'Los regalos se retiraron')
   }
   if(!offers&&s.x>9.22){
    if(!trapHits)main.hints++
    if(walked.size===4)main.shield++
    gain(3);win()
   }
  }
 }
 g.paint=({icon,oval,X,Y,u,label,line,rect,poly,c})=>{
  if(s.room<=1){
   const left=index===1?mirrors35[0]:'huellas'
   const right=index===1?mirrors35[1]:'seguro'
   icon('arch',1.76,0,left,.9);icon('arch',8.3,0,right,.9)
   for(let i=0;i<7;i++){
    const x=5-(i+1)*.43,y=2.7-i*.43
    oval(X(x-.11),Y(y),u*.085,u*.126,'#614937')
    oval(X(x+.11),Y(y+.12),u*.076,u*.109,'#614937')
   }
   for(const x of [6.89,7.43,8.21]){
    line('#574437',u*.055,X(x-.28),Y(.18),X(x+.08),Y(.02),X(x+.31),Y(.32))
    line('#a77957',u*.034,X(x),Y(.23),X(x+.27),Y(.07))
   }
   icon('neighbor',companion,0,praise>0?'¡excelente!':praise<0?'excelente':'',.84)
   icon('map',5.04,0,'mapa',.8)
  }else if(s.room===5){
   const good=safeBranch()
   icon('gate',.85,0,'cerrado',.75)
   icon('flag',4.24,0,'regresa · 1 vida',.75)
   if(good){
    const first=index===0?'pan':'llave'
    icon(opened.has(first)?'openChest':'chest',index===0?5.7:5.72,0,first,.89)
    icon(opened.has('vida')?'openChest':'chest',7.43,0,'vida',.86)
    label(9.07,1.84,'seguro','#546653')
   }else{
    const pos=index===0?6.39:6.04
    if(alert>0)label(pos,2.17,index===0?'¡cuidado!':'¡cae!','#884d54')
    if(trapOpen){
     if(index===0)for(const x of [pos-.32,pos,pos+.32])icon('thorn',x,0,'',.63)
     else if(!painter?.rift(c,'earth',X(pos-.62),Y(.02),u*1.24,u*.5,pos*70))poly('#473348',X(pos-.59),Y(.01),X(pos+.59),Y(.01),X(pos+.65),Y(-.38),X(pos-.63),Y(-.38))
    }
    icon(opened.has('falso'+index)?'spring':'chest',7.17,0,opened.has('falso'+index)?'resorte':'tesoro',1)
   }
   icon('neighbor',companion,0,'',.81);icon('arch',9.52,0,'salida',.77)
  }else if(s.room===2){
   icon('arch',2.05,0,'corto · 3 monedas',.92)
   icon('arch',8.65,0,'largo · cuesta',.93)
  }else if(s.room===6){
   rect(0,-.3,10,.36,'#b1a482')
   rect(0,-.78,Math.max(0,hazard),2.16,'#82615f')
   for(let i=0;i<4;i++)if(hazard>i)icon('rock',i,-.38,'',.67)
   icon('flag',9.35,0,'cable',.82)
  }else if(s.room===3){
   line('#4b3c49',u*.091,X(0),Y(3.48),X(10),Y(2.47))
   line('#c9b493',u*.033,X(0),Y(3.53),X(10),Y(2.52))
   line('#4e4751',u*.057,X(s.x),Y(2.9),X(s.x+leanDir*(lean?.27:0)),Y(.64))
   icon('wagon',s.x+leanDir*(lean?.27:0),-.18,'',1.11)
   if(cable<13.88)label(5.1,3.97,cable>=7.43?'frena':'curva', '#63505e')
   if(cable>14.3&&cable<20.2)icon('thorn',5,.62+(18.89-cable)*.22,'ramas',1.01)
  }else{
   for(const x of [1.98,5.04,9.18])icon('arch',x,0,x>8?'salida':'sendero',.83)
   for(let i=0;i<6;i++)oval(X(5.69+i*.54),Y(.1+i*.075),u*.085,u*.124,'#684b3b')
   if(offers){
    icon('neighbor',gateStop(),.16,'',1.03+(.06*(3-offers)))
    for(let i=0;i<4-offers;i++)icon('gift',gateStop()+.39,.16+i*.52,i?'':'regalo',.88)
   }else icon('neighbor',8.39,0,'',.76)
  }
  if(map>0&&(s.room<=1||s.room===5)){
   rect(1.04,3.57,7.91,.42,'#475860')
   label(5,4.54,'mapa','#53636c')
   for(let i=0;i<4;i++){
    const x=1.74+i*2.16
    oval(X(x),Y(3.79),u*.19,u*.16,walked.has(i)?'#b5d4a1':'#817b75')
   }
  }
 }
 g.measure=()=>3-offers
 const flatterState=()=>({index,praise,companion,fork,safe:safeBranch(),branchStart,lockBack,bail,alert,warningAt,openedAt,trapOpen,trapHits,clears,
  spring,springs,key,pan,life,keyUses,map,walked:[...walked],toll,tollAt,paid,travel,hazard,longHits,cable,speed,pumped,curve:curve(),curveHits,
  hangingHit,hangingClear,lean,leanDir,offers,accepted,refuseWait,blocked,bossMarks})
 return Object.assign(g,{flatterState})
}
