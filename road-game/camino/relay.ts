import {scene} from './scene.ts'
import {clamp} from './route.ts'

const galleryNames40=['Llave ardiente','Hamacas','Corriente','Galería en sombra','Huellas y viento']
const finalGates40=[4.75,9.05,13.44,17.88,22.45]
const finalLanes40=[2.69,7.31,5,2.69,7.31]
const finalWords40=['casa','puente','luz','llave','mensaje']
const finalDirections40=['Izquierda','Derecha','Centro','Izquierda','Derecha']
const bellPositions40=[2.54,5.00,7.44]
const bellLedges40=[1.3,3.66,6.10,8.72]

export function relayAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,main,note,gain,win,next,emit}=g
 const view=Object.assign(s,{actionLabel:''})
 main.hints??=0;main.shield??=0
 s.art='mail';s.sky='#7485aa';s.ground='#876c82'
 let stamps=0,message=true,checkpoint=0,mailFly=0,mailX=1.1,dropped=0,recovered=0,loss=0,lastReason=''
 let key=false,heat=0,heatLoss=0,cooled=0,heatProof=false
 let bounceCombo=0,bounceMiss=0,bounceTop=0,lastBounce=0,bounceWindow=false
 let flow=1,paceEffect=1,bridge=1,bridgeDrops=0,currHits=0,currentCross=false
 let lamp=false,lit=true,guardHits=0,stealth=false,trail=false,lies=0
 let rival=1.12,rivalLap=0,raceResult=0,shortcut=false,shortcutUsed=false,shortcutDenied=0
 const rivals:number[]=[]
 let gust=0,warned=false,windCalls=0,sheltered=false,safeGust=0,windLoss=0
 let ride=0,leftCab=2,rightCab=2,cabWindow=false,switching=false,switchAge=0,transfers=0,liftDrops=0
 let ring=-1,lastRing=-1,tones=0,bellFlight=0,bellFall=0,bellAttempts=0,restStone=0,airBell=-1,bellHeight=0
 let denied=0,missing='',doorWait=0,opened=false,keyStand=false,mailStand=false
 let finalDistance=0,finalIndex=0,finalCue=-1,finalMisses=0,finalRetreat=0,delivered=false
 let previousY=s.y
 const jump=g.jump
 function goto(x=1.09){
  next(x);s.pace=1;s.rise=0;previousY=0
 }
 function lose(reason:string,wound:'fall'|'hit'|null=null){
  if(!message||mailFly>0)return
  if(wound&&g.damage(wound==='fall')==='ended')return
  lastReason=reason
  mailX=s.x;mailFly=.52;message=false;dropped++;loss++;bridge=1
  s.a=0;s.v=0
  note(reason);emit('impact',reason)
 }
 function recall(dt:number){
  if(mailFly>0){
   mailFly=Math.max(0,mailFly-dt)
   s.x=Math.max(1.07,s.x-dt*17.9);s.y=Math.max(-.78,s.y-dt*5.7)
   if(!mailFly){s.x=1.07;s.y=s.v=0;note('Mensaje devuelto al sello '+checkpoint);emit('callout','Mensaje')}
   return false
  }
  if(s.room<7&&!message){
   view.actionLabel='Recoge'
   say('Recoge el mensaje en el último sello.')
   if(s.x>2.12)s.x=2.12
   if(s.action&&near(1.12,.65)){message=true;recovered++;note('Mensaje recuperado');emit('wood')}
   return false
  }
  return true
 }
 function setRival(dt:number){
  rivalLap+=dt
  rival=Math.min(9.04,rival+dt*(2.36+s.room*.14))
  if(rival>=9.04&&!raceResult){raceResult=-1;note('Rival primero · Sigue por la ruta segura');emit('wood')}
 }
 function relayStamp(ready:boolean){
  if(s.x>8.53&&s.y<.53){
   view.actionLabel='Sella'
   if(s.action&&ready){
    const index=s.room
    if(!raceResult){raceResult=1;gain(2);note('Rápido · Ganaste al mensajero');emit('callout','Rápido')}
    rivals[index]=raceResult
    if(index===0)shortcut=raceResult===1
    stamps++;checkpoint=stamps
    gain(1);emit('callout','Sello '+stamps);emit('bell')
    goto();note('Sello '+stamps+'/5 · Mensaje sellado')
    rival=1.12;rivalLap=0;raceResult=0;bridge=1
    if(stamps===5){ride=0;gust=0;warned=false}
   }else if(s.action&&!ready)note('Sello cerrado · Resuelve la galería')
  }
 }
 function crowd(dt:number){
  flow=s.a%6.4<3.2?1:-1
  const inLane=s.x>2.48&&s.x<6.82&&s.y<.23
  paceEffect=inLane&&s.axis?s.axis===flow?1.30:.63:1
  s.pace=paceEffect
  setRival(dt)
 }
 function hotKey(dt:number){
  if(!key&&near(2.68,.34)&&s.y<.39){
   key=true;heat=.08;note('Cuadrada · La llave se calienta');emit('callout','Cuadrada')
  }
  if(key){
   const cooling=near(5.09,.58)&&s.held&&s.y<.3
   const before=heat
   heat=clamp(heat+dt*(cooling?-.92:.283),0,1.07)
   if(cooling){cooled+=Math.max(0,before-heat);view.actionLabel='Enfría'}
   if(heat>=1){
    key=false;heat=0;heatLoss++;lose('Llave caliente · Enfría en la fuente')
   }
  }
  if(near(5.09,.61)&&key)say('Mantén Enfría en la fuente.')
  else say(key?'Lleva la llave cuadrada al sello.':'Recoge la llave cuadrada.')
  if(key&&s.x>8.53&&s.action)heatProof=true
  relayStamp(key&&heatProof)
 }
 function bounceRoom(){
  bounceWindow=(s.a/1.02+bounceCombo*.25)%1>.27&&(s.a/1.02+bounceCombo*.25)%1<.70
  const pad=bounceCombo===0?2.38:5.70
  if(bounceCombo<2&&near(pad,.56)&&s.tap&&s.y<.23){
   if(bounceWindow){
    bounceCombo++;lastBounce=9.16+(bounceCombo-1)*1.23;s.v=lastBounce
    note('¡Ahora! · Rebote '+bounceCombo);emit('callout',bounceCombo===1?'Uno':'Dos')
   }else{
    bounceMiss++;lastBounce=5.30;s.v=lastBounce;note('Suave · Espera ¡Ahora!');emit('wood')
   }
  }
  bounceTop=Math.max(bounceTop,s.y)
  if(bounceCombo===0&&s.x>3.45)s.x=3.45
  if(bounceCombo===1&&s.x>7.32)s.x=7.32
  say(bounceCombo>=2?'Lleva el mensaje al sello.':near(pad,.67)?bounceWindow?'¡Ahora!':'Espera a la hamaca.':'Salta en la hamaca señalada.')
  relayStamp(bounceCombo===2)
 }
 function fadingBridge(dt:number){
  const on=s.room===2?s.x>3.25&&s.x<4.63:s.x>5.15&&s.x<6.37
  if(on&&s.y<.46&&!s.axis)bridge=Math.max(0,bridge-dt*2.07)
  else bridge=Math.min(1,bridge+dt*1.8)
  if(!bridge){
   bridgeDrops++;lose('Puente de luz · Sigue en movimiento','fall')
  }
 }
 function currentRoom(dt:number){
  fadingBridge(dt)
  if(!message)return
  if(s.x>3.01&&s.x<7.51){
   s.x=clamp(s.x+dt*.63,.2,9.8)
   if(s.axis)s.pace=s.axis>0?1.19:.72
  }
  if(s.x>5.12&&s.x<5.57&&s.y<.32){
   currHits++;lose('Roca · Salta antes de la corriente','hit')
  }
  if(s.x>6.28&&message)currentCross=true
  say('Corriente · Avanza y salta la roca.')
  relayStamp(currentCross)
 }
 function shadowRoom(){
  if(s.action&&(near(2.13,.59)||near(7.05,.56))){
   lit=!lit
   if(lit&&s.x>6){lamp=true;note('Enciende · Farol preparado');emit('callout','Enciende')}
   else{note(lit?'Enciende':'Apaga · Pasa a oscuras');emit('callout',lit?'Enciende':'Apaga')}
  }
  if(near(4.87,1.03)&&lit&&s.y<1.84){
   guardHits++;lose('Guardia · Apaga el farol y pasa en sombra','hit')
   return
  }
  if(s.x>5.83&&!lit)stealth=true
  view.actionLabel=lit?'Apaga':'Enciende'
  say(s.x<6?lit?'Apaga el farol en el interruptor.':'Cruza por la sombra.':lit?'Sella con el farol encendido.':'Enciende el farol al salir.')
  relayStamp(lamp&&lit&&stealth)
 }
 function windRoom(dt:number){
  const phase=s.a%5.32
  const warning=phase>2.03&&phase<4.24
  if(warning&&!warned){windCalls++;note('¡Viento! · Refúgiate tras una columna');emit('callout','¡Viento!')}
  warned=warning
  gust=phase>=2.91&&phase<=4.24?Math.sin((phase-2.91)*Math.PI/1.33)*1.56:0
  sheltered=near(3.78,.52)||near(7.18,.57)
  if(gust>.39&&s.x>1.6&&s.x<8.59){
   if(sheltered)safeGust+=dt
   else if(message&&gust>.75){windLoss++;lose('Viento · El mensaje cayó en la galería');return}
  }
  if(s.action&&near(2.24,.51)){
   lies++;lose('Seguro era una trampa · Sigue las huellas');return
  }
  fadingBridge(dt)
  if(s.x>5.38&&message)trail=true
  say(warned?'¡Viento! · Busca la columna.':'Sigue las huellas. Ignora el cofre.')
  relayStamp(trail)
 }
 function failLift(reason:string){
  liftDrops++;switching=false;ride=0;lose(reason,'fall')
  s.room=4;s.a=0;stamps=4;checkpoint=4;trail=false
  rival=1.12;rivalLap=0;raceResult=0
 }
 g.jump=()=>{
  if(s.room===5&&ride===1){
   ride=0
   if(cabWindow){switching=true;switchAge=0;s.v=6.7;s.y+=.04;note('Cambia · Salta al otro elevador');emit('callout','Cambia')}
   else{s.y=Math.min(s.y,1.23);failLift('Elevador · Saltaste fuera de fase')}
   return
  }
  if(s.room===6&&!message)return
  if(s.room===6&&airBell<0&&restStone<3&&near(bellLedges40[restStone],.83)){
   s.v=4.65;s.y=Math.max(.54,s.y)+.025;airBell=restStone;bellAttempts++;emit('jump')
   return
  }
  jump()
 }
 function lifts(dt:number){
  leftCab=2.04+Math.sin(s.a*2.14)*1.08
  rightCab=2.04-Math.sin(s.a*2.14)*1.08
  cabWindow=Math.abs(leftCab-rightCab)<.65
  if(!switching&&!ride&&near(3.04,.72)&&s.y<leftCab+.16&&leftCab<1.34){
   ride=1;note('Elevador izquierdo · Cambia al cruzarse')
  }
  if(ride===1){
   if(!near(3.04,.81)){failLift('Elevador · Espera la cabina');return}
   else{s.y=leftCab;s.v=0}
  }
  if(switching){
   switchAge+=dt
   if(near(6.07,.82)&&s.v<0&&s.y<=rightCab+.17&&s.y>=rightCab-.24){
    switching=false;ride=2;transfers++;note('Cambia · Elevador derecho');emit('wood')
   }else if(s.y<.51&&switchAge>.26){
    failLift('Elevador · Perdiste el cruce');return
   }
  }
  if(ride===2){
   s.y=rightCab;s.v=0
   if(s.x>7.37&&rightCab>2.54){ride=0;gain(3);goto(1.30);note('Escucha · La galería de las campanas');return}
   if(s.x>7.37)s.x=7.37
   if(s.x<5.22)s.x=5.22
  }else if(!switching&&s.x>4.01)s.x=4.01
  say(ride===1?cabWindow?'Cambia · Salta hacia la derecha.':'Espera a que se crucen las cabinas.':ride===2?'Sube en el elevador derecho.':'Espera la cabina izquierda.')
 }
 function choir(){
  ring=Math.floor(s.a/.94)%3
  if(ring!==lastRing){lastRing=ring;tones++;emit('pitch',ring+1)}
  if(s.action&&near(1.26,.44)&&bellFlight===0){
   if(shortcut){
    shortcutUsed=true;bellFlight=1;restStone=1;s.x=3.66;s.y=.53;note('Rápido · Atajo abierto');emit('callout','Rápido')
   }else{shortcutDenied++;note('Atajo cerrado · El mensajero llegó primero');emit('wood')}
  }
  if(airBell>=0){
   const x=bellPositions40[airBell]
   if(near(x,.59)&&s.v<=0&&s.y<=.66&&previousY>=.46){
    if(ring===airBell){
     bellFlight++;restStone=bellFlight;bellHeight=.57;gain(1);note('Suena · Campana '+bellFlight);emit('bell')
     s.y=bellHeight;s.v=0;s.x=Math.min(8.73,x+.27);airBell=-1
    }else{
     bellFall++;airBell=-1;lose('Campana muda · Caíste bajo la galería','fall');bellFlight=0;restStone=0
    }
   }else if(s.y<.13){
    bellFall++;airBell=-1;lose('Campana · Vuelve al último sello','fall');bellFlight=0;restStone=0
   }
  }
  if(airBell<0&&message){
   const target=bellLedges40[restStone]
   if(Math.abs(s.x-target)<.66||(bellFlight>0&&ring===bellFlight-1&&near(bellPositions40[bellFlight-1],.65))){
    s.y=.54;s.v=0
   }else if(bellFlight>0&&s.x>=bellPositions40[bellFlight-1]+.58&&s.x<=target+.64){
    s.y=.54;s.v=0
   }else if(bellFlight>0&&near(bellPositions40[bellFlight-1],.58)){
    bellFall++;lose('Campana muda · Caíste bajo la galería','fall');bellFlight=0;restStone=0
   }else{
    const edge=target+.57
    if(s.x>edge)s.x=edge
   }
  }
  if(s.x>8.56&&bellFlight===3){goto(1.23);return}
  view.actionLabel=near(1.26,.46)&&!bellFlight?'Atajo':''
  say('Escucha · '+(ring===Math.min(2,restStone)?'Campana '+(ring+1)+' · Ahora.':'Espera tu campana.'))
 }
 function gate(dt:number){
  doorWait=Math.max(0,doorWait-dt)
  if(s.action){
   if(near(2.13,.54)){keyStand=key;key=!key;note(key?'Llave cuadrada recuperada':'Llave cuadrada · En el soporte');emit('wood')}
   else if(near(4.03,.55)){lit=!lit;note(lit?'Farol encendido':'Farol apagado');emit('callout',lit?'Enciende':'Apaga')}
   else if(near(5.75,.55)){mailStand=message;message=!message;note(message?'Mensaje en mano':'Mensaje · En el atril');emit('wood')}
  }
  if(s.x>=8.56){
   missing=!key?'llave cuadrada':!lamp||!lit?'farol encendido':!message?'mensaje':stamps<5?'sellos':''
   if(missing){
    s.x=8.55
    if(!doorWait){denied++;doorWait=1.12;note('Falta '+missing);emit('callout','Falta '+missing)}
   }else if(!opened){
    opened=true;gain(3);note('Puerta dorada · El camino se abre');emit('shatter','Puerta dorada')
   }
   if(opened&&s.x>9.31){goto(5);s.back=true;s.front=false;note('Escalera de luz · Lleva el mensaje');return}
  }
  view.actionLabel=near(2.13,.55)?'Llave':near(4.03,.56)?'Farol':near(5.75,.57)?'Mensaje':''
  say('Puerta dorada · Trae la llave, el farol y el mensaje.')
 }
 function staircase(dt:number){
  s.pace=1.25
  s.back=true;s.front=false
  if(finalRetreat>0){
   finalRetreat=Math.max(0,finalRetreat-dt);finalDistance-=dt*3.0
   return
  }
  finalDistance+=dt*3.56
  if(finalIndex>=finalGates40.length){
   say('Entrega el mensaje.')
   if(finalDistance>26.15&&near(7.33,1.28)){
    delivered=true;gain(10);if(!loss)main.shield++;if(shortcut)main.hints++
    note('Mensaje entregado · Llegaste a la Ciudad Celestial');emit('bell');win()
   }else if(finalDistance>26.15)finalDistance=26.14
   return
  }
  const z=finalGates40[finalIndex]
  const dir=finalDirections40[finalIndex]
  if(finalDistance>z-3.48&&finalCue!==finalIndex){
   finalCue=finalIndex;emit('callout',dir+' · '+finalWords40[finalIndex])
  }
  say(finalCue===finalIndex?dir+' · '+finalWords40[finalIndex]:'Sigue por la escalera de luz.')
  if(finalDistance>=z){
   if(near(finalLanes40[finalIndex],1.18)){
    finalIndex++;gain(2);emit('light');note('Camino abierto · '+finalWords40[finalIndex-1])
   }else{
    if(g.reject(finalWords40[finalIndex]))return
    finalMisses++;loss++;finalRetreat=.53
    note('Desvío cerrado · '+dir);emit('impact','Desvío cerrado')
   }
  }
 }
 g.logic=dt=>{
  view.actionLabel=''
  if(s.room<7&&!recall(dt)){
   if(s.room<5)setRival(dt)
  }else if(s.room<5){
   crowd(dt)
   if(!s.room)hotKey(dt)
   else if(s.room===1)bounceRoom()
   else if(s.room===2)currentRoom(dt)
   else if(s.room===3)shadowRoom()
   else windRoom(dt)
  }else if(s.room===5)lifts(dt)
  else if(s.room===6)choir()
  else if(s.room===7)gate(dt)
  else staircase(dt)
  s.art=message?'mail':''
  s.score='Sellos '+stamps+'/5'+(key?' · llave':'')+(lamp&&lit?' · luz':'')
  previousY=s.y
 }
 g.paint=({c,w,h,u,X,Y,label,icon,rect,oval,line,poly,box})=>{
  if(s.room<5){
   for(let i=0;i<5;i++)rect(.83+i*2,0,.31,3.95,'#bc9d96')
   for(let i=0;i<4;i++)icon('runner',4.76+flow*((s.a*2.25+i)%4.36-2.18),-.47,'',.54)
   label(4.84,3.44,flow>0?'con la gente →':'← con la gente','#635276')
   icon('stamp',8.86,.13,'sello '+(s.room+1),.84)
   icon('guard',rival,.22,'',.62)
   if(rival>=8.40)label(rival,1.49,'mensajero','#67556f')
   if(!s.room){
    if(!key)icon('squareKey',2.68,.11,'cuadrada',.67)
    icon('water',5.09,.23,'enfría',.73)
    if(key){rect(.62,3.01,1.48,.13,'#85515f');rect(.62,3.01,heat*1.48,.13,'#d07258')}
   }else if(s.room===1){
    for(const [i,x] of [2.38,5.70].entries()){
     rect(x-.59,0,1.18,.32,i===bounceCombo&&bounceWindow?'#e2bf80':'#8f77aa')
     icon('stool',x,.25,i===bounceCombo&&bounceWindow?'¡ahora!':'rebota',.60)
    }
   }else if(s.room===2){
    rect(3.03,-.43,4.54,.42,'#559aa9');rect(3.25,.03,1.38*bridge,.1,'#e8cf87')
    for(let i=0;i<8;i++){
     const x=3.2+(i*.69+s.t*1.37)%4.32
     line('#b1d6cd',2,X(x),Y(-.19+i%2*.11),X(x+.32),Y(-.19+i%2*.11))
    }
    icon('rock',5.34,.05,'roca',.75)
   }else if(s.room===3){
    rect(3.65,0,2.43,2.45,'#4739535e')
    icon('switch',2.13,.10,'apaga',.61);icon('lamp',7.05,.20,'enciende',.62)
    icon('guard',4.88,.53,'',.76)
    if(lit)poly('#ead58a68',X(4.97),Y(1.09),X(3.79),Y(.06),X(6.02),Y(.08))
   }else{
    icon('chest',2.24,.03,'seguro',.7)
    for(const x of [3.78,7.18])rect(x-.35,0,.7,2.87,sheltered&&near(x,.61)?'#fff0ba':'#dabc91')
    for(let i=0;i<10;i++)oval(X(3.01+i*.53),Y(.15+i%2*.15),u*.083,u*.103,'#675878')
    rect(5.15,.05,1.22*bridge,.10,'#dec080')
    if(warned)icon('flag',6.50,3.14,'viento',.75)
   }
  }else if(s.room===5){
   for(const [x,y] of [[3.04,leftCab],[6.07,rightCab]]){
    line('#6d5b82',u*.046,X(x-.72),Y(.17),X(x-.72),Y(4.64))
    rect(x-.75,y-.18,1.50,.19,'#8a73aa')
    line('#d3badd',u*.042,X(x-.68),Y(y-.06),X(x+.68),Y(y-.06))
   }
   rect(7.35,2.49,2.23,.20,'#c4a285')
   label(4.52,4.09,cabWindow?'cambia':'espera','#625180')
  }else if(s.room===6){
   rect(.24,-.56,9.55,.50,'#665676')
   for(const x of bellLedges40)rect(x-.53,.42,1.06,.11,'#a18baa')
   for(const [i,x] of bellPositions40.entries()){
    if(ring===i)rect(x-.57,.43,1.14,.12,'#ffe193')
    icon('bell',x,.59,ring===i?'suena':'',.63)
   }
   icon('gate',1.20,.02,shortcut?'atajo':'cerrado',.54)
  }else if(s.room===7){
   icon('squareKey',2.13,.10,keyStand?'llave aquí':'soporte',.63)
   icon('lamp',4.03,.14,lit?'encendido':'apagado',.71)
   icon('stamp',5.75,.10,mailStand?'mensaje aquí':'atril',.62)
   icon('gate',9.02,opened?1.40:.12,opened?'abierta':'dorada',1.08)
  }else{
   const van=w*.5,top=h*.22,bottom=Y(0)+u*.39
   const perspective=(distance:number,offset:number)=>{
    const depth=clamp(1-distance/18,0,1)
    return [van+offset*(.10+depth*.90)*w*.089,top+(bottom-top)*depth**1.55]
   }
   const edges=[perspective(0,-5.27),perspective(0,5.27),perspective(18,5.27),perspective(18,-5.27)]
   poly('#e3ba86',...edges.flat())
   for(let i=15;i>=0;i--){
    const d=i*1.14-(finalDistance%1.14)
    if(d<0)continue
    const a=perspective(d,-5.27),b=perspective(d,5.27),e=perspective(d+.8,5.27),f=perspective(d+.8,-5.27)
    poly(i%2?'#d8b393':'#f0d1a0',...a,...b,...e,...f)
    line('#96758a',1+2*(1-d/18),...a,...b)
   }
   for(const x of [-3.75,-1.12,1.12,3.75]){
    const p=perspective(0,x),q=perspective(18,x)
    line('#a6909a',1.3,...p,...q)
   }
   if(finalIndex<5){
    const d=Math.max(.14,finalGates40[finalIndex]-finalDistance)
    for(const x of [2.69,5,7.31]){
     const [p,q]=perspective(d,x-5)
     const width=16+Math.max(0,1-d/12)*25
     box(p-width/2,q-28,width,24,x===finalLanes40[finalIndex]?'#658a7e':'#765b79',4)
     c.save();c.fillStyle='#fff6d2';c.font='600 11px sans-serif';c.textAlign='center'
     c.fillText(x===finalLanes40[finalIndex]?finalWords40[finalIndex]:x<5?'←':x>5?'→':'↑',p,q-13);c.restore()
    }
   }else{
    const [p,q]=perspective(Math.max(.35,26.15-finalDistance),2.31)
    line('#dba576',5,p-22,q,p-22,q-54,p+22,q-54,p+22,q)
    label(7.44,2.89,'entrega','#495c69')
   }
  }
  if(!message&&s.room<7)icon('mail',mailFly?1.08+(mailX-1.08)*mailFly/.52:1.08,mailFly?1.06+mailFly:0,'mensaje',.61)
 }
 g.measure=()=>stamps+finalIndex
 const relayState=()=>({stamps,message,checkpoint,mailFly,mailX,dropped,recovered,loss,lastReason,key,heat,heatLoss,cooled,heatProof,
  bounceCombo,bounceMiss,bounceTop,lastBounce,bounceWindow,flow,paceEffect,bridge,bridgeDrops,currHits,currentCross,lamp,lit,guardHits,stealth,trail,lies,
  rival,rivalLap,raceResult,shortcut,shortcutUsed,shortcutDenied,rivals:rivals.slice(),gust,warned,windCalls,sheltered,safeGust,windLoss,ride,leftCab,rightCab,
  cabWindow,switching,switchAge,transfers,liftDrops,ring,tones,bellFlight,bellFall,bellAttempts,restStone,airBell,bellHeight,denied,missing,opened,keyStand,mailStand,
  finalDistance,finalIndex,finalCue,finalMisses,finalRetreat,delivered,gallery:galleryNames40[s.room]})
 return Object.assign(g,{relayState})
}
