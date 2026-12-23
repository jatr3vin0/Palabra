import {scene} from './scene.ts'
import {clamp} from './route.ts'

const finalBeds38=[2.14,3.94,5.75,7.56]
const crossing38=[7.83,8.24,8.65]

export function bloomAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,gain,main,note,next,win,hit,emit}=g
 const view=Object.assign(s,{actionLabel:''})
 main.shield??=0;main.hints??=0
 s.sky='#78a99a';s.ground='#466e52'
 let water=false,refills=0,sprouts=[false,false],growth=[0,0],climb=0,vineDone=false,leafDone=false
 let light=0,opened=true,changes=0,budBounces=0,flatLandings=0,onFlower=false,flowerHeight=0
 let wilt=0,wilted=false,wiltFalls=0,channelFalls=0
 let calm=.19,inside=false,beeX=4.77,beeSpeed=0,beeSeen=0,beeHits=0,nectar=false,openByBee=false,pollinate=0
 let angle=0,rotation=0,lastSwitch=0,leftTurns=0,rightTurns=0,bridgeDenied=0
 let shears=false,thornOpen=0,thornCuts=0,regrowths=0,thornBlocks=0,thornGuard=0
 let lamp=0,ignitions=0,expired=0,gateGreen=false,gateBlocks=0,lastGate=0,lampPassed=false
 let flowers=0,best=0,beatTime=0,activeBloom=false,lower=false,falls=0,backClimbs=0,beatWindow=false
 let oldX=s.x,oldY=s.y
 const jump=g.jump
 g.jump=()=>{
  if(s.room===0&&onFlower){
   onFlower=false;s.v=7.4;s.y+=.045;s.tap=true;emit('jump')
  }else if(s.room===3&&!lower&&activeBloom&&s.y>.1){
   s.v=6.2;s.tap=true;s.y+=.035;emit('jump')
  }else jump()
 }

 function changeRoom(x=1){
  next(x);view.actionLabel='';s.rise=0;oldY=s.y=0
 }
 function plant(dt:number){
  for(const i of [0,1])if(sprouts[i])growth[i]=Math.min(1,growth[i]+dt*1.12)
  const now=light>0||(light===0&&s.a%2.8<1.38)
  if(now!==opened){
   opened=now;changes++
   if(near(4.71,1.35))emit('callout',opened?'Se abre':'Se cierra')
  }
  flowerHeight=opened?.52:.65
  if(s.action){
   if(near(1.15,.49)||near(5.94,.43)){
    if(!water){water=true;refills++;note('Agua · Llena la jarra');emit('callout','Agua')}
   }else if(near(3.52,.32)){
    light=light===0?1:light===1?-1:0
    note(light>0?'Sol · La flor queda abierta':light<0?'Sombra · La flor se cierra':'Sol y sombra · La flor vuelve a oscilar')
    emit('callout',light>0?'Sol':light<0?'Sombra':'Se abre y se cierra')
   }else{
    const spot=near(2.71,.43)?0:near(7.09,.49)?1:-1
    if(spot>=0&&water&&(spot===1&&wilted||!sprouts[spot])){
     water=false;sprouts[spot]=true;growth[spot]=0;gain(2)
     if(spot===1){wilt=0;wilted=false}
     note(spot===0?'Riega · Crece la enredadera':'Riega · Crece el puente de hojas')
     emit('grow')
    }
   }
  }
  if(sprouts[0]&&growth[0]>.68&&near(2.71,.48)&&s.held){
   climb=Math.min(3.16,climb+dt*2.09);s.y=climb;s.v=0
  }else if(climb>0&&s.x<4.06&&s.y>2.48&&s.axis>0){
   s.y=Math.max(s.y,2.6);s.v=0
  }else if(s.y<.17)climb=0
  if(s.x>=4.06&&s.y>=2.6&&climb>=2.59){
   vineDone=true;gain(2);note('Enredadera · Terraza alta');changeRoom();return
  }

  if(onFlower&&(!opened||!near(4.73,.69)||s.v>0))onFlower=false
  if(onFlower){s.y=flowerHeight;s.v=0}
  else if(near(4.73,opened?.69:.36)&&s.v<=0&&oldY>=flowerHeight-.045&&s.y<=flowerHeight+.025){
   if(opened){
    onFlower=true;flatLandings++;s.y=flowerHeight;s.v=0
    note('Se abre · Pétalos firmes');emit('wood')
   }else{
    budBounces++;s.y=flowerHeight+.04;s.v=9.9
    note('Se cierra · Rebota en el capullo');emit('jump')
   }
  }
  if(s.x>4.04&&s.x<5.45&&s.y<.10){
   channelFalls++;hit(3.86,'fall');s.x=3.86
   note('Agua · Salta a la flor');emit('splash')
  }
  if(sprouts[1]&&growth[1]>.76&&!wilted&&s.x>=7.53&&s.x<8.99&&s.y<.68&&s.v<=0){
   wilt+=dt;s.y=.44;s.v=0
   if(wilt>=1.50){
    wilted=true;s.y=.37;s.v=0;note('Se marchita · Vuelve a regar');emit('callout','Se marchita')
   }
  }
  if((wilted||growth[1]<.76)&&s.x>7.53&&s.x<8.96&&s.y<.1){
   if(s.inv<=0){wiltFalls++;hit(7.16,'fall');note('Hojas hundidas · Riega otra vez');emit('splash')}
   else{s.x=7.51;s.y=0}
  }
  if(s.x>=9.03&&sprouts[1]&&!wilted){
   leafDone=true;gain(2);note('Puente de hojas · Terraza baja');changeRoom();return
  }
  if(s.x>8.96&&(!sprouts[1]||wilted)){s.x=8.96;if(s.ttl<=0)note('Riega el brote para cruzar')}
  s.art=water?'water':''
  view.actionLabel=near(3.52,.32)?'Gira':water?(near(2.71,.47)&&sprouts[0]?'Sube':'Riega'):'Agua'
  if(near(3.52,.32))say('Gira el parasol · Sol o sombra.')
  else if(sprouts[0]&&near(2.71,.56))say('Mantén Sube y da un paso a la derecha.')
  else if(s.x<5.51&&s.x>3.69)say(opened?'Se abre · Aterriza en los pétalos.':'Se cierra · Rebota en el capullo.')
  else if(s.x>=6.49&&sprouts[1])say(wilted?'Se marchita · Riega de nuevo.':'Cruza sin parar · Las hojas se marchitan.')
  else say(water?'Riega un brote.':'Recoge agua junto a la fuente.')
 }
 function bees(dt:number){
  inside=s.x>=2.65&&s.x<=3.82&&s.y<.87
  calm=clamp(calm+dt*(inside?.64:-.088),0,1)
  if(s.action&&near(1.18,.46)&&!nectar&&!openByBee){nectar=true;note('Néctar · Guía una abeja');emit('callout','Néctar')}
  const prey=nectar?s.x:3.14+Math.sin(s.a*1.78)*1.95
  const slow=inside||beeX>=2.54&&beeX<=3.80
  const base=(slow?.48:2.34)*(main.stats?.enemySlow??1)
  beeSpeed=clamp((prey-beeX)*3,-base,base)
  beeX+=beeSpeed*dt
  if(nectar&&Math.abs(beeX-s.x)<.77)beeSeen++
  if(!nectar&&!openByBee&&!inside&&near(beeX,.29)&&s.y<.38&&s.inv<=0){
   beeHits++;hit(Math.max(1.15,s.x-.75));note('Abeja · Busca polen');emit('impact','Abeja')
  }
  if(nectar&&Math.abs(beeX-5.89)<.46&&near(5.89,.76))pollinate+=dt
  else pollinate=Math.max(0,pollinate-dt*2)
  if(nectar&&pollinate>.34){
   openByBee=true;nectar=false;gain(3);note('Polinizada · La flor queda abierta');emit('callout','Se abre')
  }
  const plate=near(6.75,.25)?-1:near(7.58,.25)?1:0
  if(s.y<.43&&plate&&plate!==lastSwitch){
   rotation=plate
   if(plate<0){leftTurns++;note('Gira a la izquierda · Puente desviado');emit('callout','Gira a la izquierda')}
   else{rightTurns++;note('Gira a la derecha · Puente alineado');emit('callout','Gira a la derecha')}
  }
  lastSwitch=s.y<.43?plate:0
  angle+=(rotation-angle)*Math.min(1,dt*3.45)
  if(s.x>8.08&&(angle<.73||!openByBee)){
   s.x=8.08
   if(s.ttl<=0){bridgeDenied++;note(openByBee?'Puente desviado · Pisa derecha':'Flor cerrada · Guía una abeja');emit('wood')}
  }
  if(s.x>9.18){s.art='';changeRoom();return}
  s.art=nectar?'honey':''
  view.actionLabel=near(1.18,.55)?'Néctar':''
  say(!openByBee?nectar?'Lleva la abeja hacia la flor cerrada.':'Recoge néctar o descansa en el polen.':'Pisa derecha hasta alinear el puente.')
 }
 function pruning(dt:number){
  const before=thornOpen
  thornOpen=Math.max(0,thornOpen-dt);thornGuard=Math.max(0,thornGuard-dt)
  if(before>0&&thornOpen<=0){
   regrowths++;note('Espinas · Volvieron a crecer');emit('callout','Espinas')
  }
  if(s.action){
   if(!shears&&near(1.16,.52)){shears=true;note('Tijeras · Poda las espinas');emit('callout','Tijeras')}
   else if(shears&&near(4.01,1.01)){
    thornOpen=1.36;thornCuts++;note('Tijeras · Espinas podadas');emit('shatter','Espinas')
   }else if(near(6.12,.61)){lamp=1.9;ignitions++;note('Farol verde · Cruza antes de que se apague');emit('callout','Verde')}
  }
  if(!thornOpen&&Math.abs(s.x-4.01)<.35){
   s.x=oldX<4.01?3.66:4.36
   if(!thornGuard){thornBlocks++;thornGuard=.64;note('Espinas · Poda con las tijeras');emit('impact','Espinas')}
  }
  if(lamp>0){
   lamp=Math.max(0,lamp-dt)
   if(lamp===0){expired++;note('Sin luz · Vuelve al farol');emit('callout','Rojo')}
  }
  gateGreen=lamp>0&&near(8.84,1.45)
  if(s.x>8.74&&!gateGreen){
   s.x=8.74
   if(!lastGate){gateBlocks++;lastGate=1.2;note('Rojo · Trae el farol verde');emit('wood')}
  }
  lastGate=Math.max(0,lastGate-dt)
  if(s.x>9.08&&gateGreen){lampPassed=true;gain(3);s.art='';changeRoom(1.05);return}
  s.art=lamp>0?'lamp':shears?'shears':''
  view.actionLabel=near(6.12,.62)?'Enciende':shears?'Poda':'Tijeras'
  say(s.x>5.22?lamp>0?'Verde · Corre a la puerta.':'Enciende el farol y cruza mientras brille.':shears?'Poda las espinas con las tijeras.':'Recoge las tijeras.')
 }
 function finale(dt:number){
  if(lower){
   s.y=0;s.v=0;s.rise=-.38
   say('Terraza baja · Vuelve a la escalera de la izquierda.')
   if(s.x<=1.45){
    lower=false;backClimbs++;s.y=.49;note('Sube · Prueba otra vez');emit('wood')
   }
   return
  }
  if(!activeBloom&&s.x<1.9&&s.v<=0){s.y=.49;s.v=0}
  if(!activeBloom&&s.x>=1.9){activeBloom=true;beatTime=0}
  if(!activeBloom)return
  beatTime+=dt;beatWindow=flowers===0?beatTime<.48:beatTime>.29&&beatTime<.68
  const x=finalBeds38[flowers]
  if((!beatWindow&&s.x>=x+.14)||beatTime>.74){
   if(g.damage(true)==='ended')return
   falls++;activeBloom=false;lower=true;flowers=0;beatTime=0;s.y=.07;s.v=0;s.rise=-.38
   note('Flor perdida · Caíste a la terraza baja');emit('impact','Terraza baja')
   return
  }
  if(near(x,.24)&&beatWindow&&s.v<=.31){
   flowers++;beatTime=0
   s.y=.52+flowers*.19;s.v=0
   if(flowers>best){best=flowers;gain(1)}
   note('Florece · '+flowers+'/4');emit('callout',flowers===1?'Uno':flowers===2?'Dos':flowers===3?'Tres':'Cuatro')
   if(flowers===4){
    gain(3);if(!falls)main.shield++;if(calm>.70)main.hints++
    note('Floración · Cuatro flores');emit('bell');win()
   }
  }
  if(!s.v)s.y=.52+flowers*.19
  s.rise=flowers*.17
  say('Corre al ritmo de las cuatro flores.')
 }

 g.logic=dt=>{
  view.actionLabel=''
  if(s.room===0)plant(dt)
  else if(s.room===1)bees(dt)
  else if(s.room===2)pruning(dt)
  else finale(dt)
  if(s.room===0)s.score=water?'Agua · Jarra llena':wilt>0&&!wilted?'Hojas · '+(1.5-wilt).toFixed(1)+' s':'Agua · Jarra vacía'
  else if(s.room===1)s.score='Sosiego '+Math.round(calm*100)+'%'
  else if(s.room===2)s.score=lamp>0?'Luz verde · '+lamp.toFixed(1)+' s':'Farol apagado'
  else s.score='Flores '+flowers+'/4'
  oldX=s.x;oldY=s.y
 }
 g.paint=({icon,rect,label,line,oval,X,Y,u,poly})=>{
  if(s.room===0){
   rect(4.04,-.63,1.41,.69,'#518b9c');rect(7.53,-.63,1.43,.69,'#518b9c')
   icon('jug',1.15,0,'agua',.68);icon('jug',5.94,0,'',.64)
   label(5.94,.97,'recarga','#395b62')
   if(sprouts[0]){
    for(let i=1;i<=7;i++)if(growth[0]*7>=i)icon('lily',2.71,i*.39,'',.75)
   }else icon('lily',2.71,0,'brote',.6)
   icon('gear',3.52,.57,light>0?'sol':light<0?'sombra':'gira',.55)
   poly(light<0?'#595a77':'#d7b073',X(3.06),Y(1.79),X(3.56),Y(2.26),X(4.01),Y(1.79))
   if(light)oval(X(4.75),Y(.13),u*.56,u*.09,light>0?'#ffe367ad':'#394265a7')
   if(opened){
    rect(4.04,.42,1.38,.1,'#78a36a');icon('sunflower',4.73,.49,'se abre',.65)
   }else{
    oval(X(4.73),Y(.49),u*.30,u*.20,'#a65485')
    label(4.73,1.65,'se cierra','#674a72')
   }
   if(!sprouts[1])icon('lily',7.09,0,'brote',.61)
   if(sprouts[1])for(const [i,x] of crossing38.entries())if(growth[1]*3>=i)
    rect(x-.23,wilted?-.37:.31,.47,.13,wilted?'#9c765d':wilt>1?'#b39b61':'#70a964')
   if(wilted)label(8.24,1.37,'se marchita','#77545d')
  }else if(s.room===1){
   icon('honey',1.18,0,'néctar',.71);icon('dust',3.2,.11,'polen',.82);icon('bee',beeX,.41,'',.62)
   icon(openByBee?'sunflower':'lily',5.89,.19,openByBee?'abierta':'cerrada',.73)
   const baseX=X(8.15),baseY=Y(.11),tipX=X(8.15+1.18*Math.max(.18,angle)),tipY=Y(.14+Math.max(0,1-angle)*.77)
   line('#875b4e',u*.17,baseX,baseY,tipX,tipY)
   line('#c7a875',u*.052,baseX,baseY-u*.04,tipX,tipY-u*.04)
   rect(6.52,.02,.46,.12,'#927fba');rect(7.35,.02,.46,.12,'#d3ab66')
   label(6.53,1.03,'izquierda');label(7.86,1.60,'derecha')
  }else if(s.room===2){
   if(!shears)icon('shears',1.16,.04,'tijeras',.76)
   if(!thornOpen)for(let i=0;i<4;i++)icon('thorn',4.01,i*.42,i===2?'espinas':'',.74-i*.04)
   else for(let i=0;i<4;i++)line('#7e694a',u*.046,X(3.72+i*.19),Y(.04),X(3.83+i*.12),Y(.18))
   icon('lamp',6.12,.24,'farol',.79)
   rect(8.66,.6,.9,.19,gateGreen?'#50df89':'#c94d58')
   icon('gate',9,gateGreen?1.38:0,gateGreen?'verde':'rojo',.88)
   if(lamp>0)oval(X(s.x+.23),Y(.73),u*.35,u*.39,'#73d88655')
  }else{
   rect(.22,-.18,9.59,.19,'#69875a')
   icon('chain',1.30,.1,lower?'sube':'',.59)
   for(const [i,x] of finalBeds38.entries()){
    const y=.46+(i+1)*.19
    const flare=activeBloom&&i===flowers&&beatWindow
    icon(i<flowers||flare?'sunflower':'lily',x,y-.03,flare?'ahora':'',.76)
    if(i<flowers||flare)rect(x-.47,y-.09,.94,.1,flare?'#e0c77b':'#7aad70')
   }
  }
 }
 g.measure=()=>flowers||Number(openByBee)+Number(vineDone||leafDone)+Number(lampPassed)
 const bloomState=()=>({water,refills,sprouts:sprouts.slice(),growth:growth.slice(),climb,vineDone,leafDone,light,opened,changes,budBounces,flatLandings,onFlower,
  flowerHeight,wilt,wilted,wiltFalls,channelFalls,calm,inside,beeX,beeSpeed,beeSeen,beeHits,nectar,openByBee,pollinate,angle,rotation,leftTurns,rightTurns,
  bridgeDenied,shears,thornOpen,thornCuts,regrowths,thornBlocks,lamp,ignitions,expired,gateGreen,gateBlocks,lampPassed,flowers,best,beatTime,activeBloom,lower,falls,backClimbs,beatWindow})
 return Object.assign(g,{bloomState})
}
