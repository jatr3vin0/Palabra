import {scene} from './scene.ts'
import {clamp} from './route.ts'

const lampSpots34:Record<number,number[]>={0:[2.27,7.02],1:[2.15,6.23],4:[2.12],5:[2.18]}
const beams34=[[1.27,2.72],[5.42,.21],[8.19,1.05],[5.75,3.25]]
type TombGuard={room:number;x:number;mode:string;awake:boolean;go:number;height:number}

export function mirrorsAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,gain,hit,win,main,note,emit}=g
 main.shield??=0;main.hints??=0
 const guardians:TombGuard[]=[{room:0,x:9.13,mode:'ronda',awake:false,go:-1,height:0},
  {room:1,x:8.72,mode:'ronda',awake:false,go:-1,height:0},
  {room:4,x:8.48,mode:'ronda',awake:false,go:-1,height:0},
  {room:5,x:8.87,mode:'ronda',awake:false,go:-1,height:0}]
 let oil=12.4,lit=true,oilRate=0,jar=false,cache=false,visits=0,passages=0,lastPipe='',blockedPipes=0
 let angle=0,beamHeat=0,seal=false,block=3.17,plate1=6.11,weightFirst=0,stoneLatch=false
 let echo=0,echoNoise=0,echoCount=0,awoken=0
 let freed=false,partner=3.29,partnerLamp=false,partnerMode='espera',partnerGoal=0,partnerWeight=0,secondLatch=false,slotOpen=false
 let collapse=0,rubble=0,backtracks=0,greed=false,guardHits=0,trapHits=0
 let rise=0,dawn=0,flashes=0,ready=false,early=0,late=0,flashBloom=0,finished=false,dawnHold=0
 let liftSpeed=.55,climbers=[.24,.64]
 let lastX=s.x
 s.sky='#3d4d69';s.ground='#665b71'

 const lightRadius=()=>lit?Math.min(5.44,1.71+oil*.27):.61
 const wave=()=>echo>0?(1.21-echo)*5.22:0
 const partnerClose=(x:number,r=.55)=>freed&&Math.abs(partner-x)<r
 function pipe(room:number,x:number,name:string){
  s.room=room;s.x=x;s.a=s.y=s.v=s.vx=s.rise=0;s.pace=1;s.inv=Math.max(s.inv,.5);lastX=x
  echo=0;echoNoise=0
  passages++;lastPipe=name;emit('wood');note(name)
  if(freed){partner=Math.max(.65,x-.51);partnerMode='sigue'}
 }
 function toggle(){
  if(lit){lit=false;note('Apaga · La sombra te oculta');emit('wood')}
  else if(oil>.08){lit=true;note('Enciende · Vuelve la luz');emit('wood')}
  else note('Falta aceite · Busca una vasija')
 }
 function clap(){
  echo=1.21;echoCount++;echoNoise+=1.07
  note('¡Escucha! · Eco');emit('callout','¡Escucha!')
  if(echoNoise>=2.73){
   const current=guardians.filter(m=>m.room===s.room&&!m.awake)
   if(current.length){
    current.forEach(m=>m.awake=true);awoken+=current.length;note('Eco · Despertaste al guardián');emit('impact','Guardián despertó')
   }
  }
 }
 function guardStep(dt:number){
  for(const m of guardians){
   if(m.room!==s.room)continue
   const sees=lit&&Math.abs(m.x-s.x)<(m.awake?8.7:3.12)
   const second=freed&&partnerLamp&&s.room===1&&Math.abs(m.x-partner)<4.75
   const speed=(main.stats?.enemySlow||1)*(greed?2.79:m.awake?2.14:1.62)
   if(sees||second){
    const goal=sees?s.x:partner
    m.mode=sees?'lámpara':'segunda luz'
    m.x+=clamp((goal-m.x)*2.92,-speed,speed)*dt
    if(sees&&near(m.x,.47)&&s.y<.32&&s.inv<=0){
     guardHits++;hit(s.room===1?Math.max(rubble+.23,s.x-.83):Math.max(.69,s.x-.73))
     note('Guardián · Vio la lámpara');emit('impact','Guardián')
    }
   }else{
    m.mode=lit?'ronda':'sin luz'
    if(m.x>9.31)m.go=-1
    if(m.x<6.75)m.go=1
    m.x+=m.go*dt*(m.awake?.82:.49)
   }
  }
 }
 function tombBacktrack(x:number){
  if(s.x>=x||s.y>.63)return
  s.x=x+.12
  if(s.inv<=0){
   backtracks++;s.inv=.79;note('Derrumbe · Atrás no hay suelo');emit('impact','Derrumbe')
  }
 }
 function dawnFinish(){
  finished=true;dawnHold=.85;s.sky='#b29376'
  if(!echoCount)main.hints++
  if(!greed)main.shield++
  gain(4)
  note('Amanecer · Los dos a salvo');emit('bell');emit('callout','¡Amanecer!')
 }

 g.logic=dt=>{
  echo=Math.max(0,echo-dt);echoNoise=Math.max(0,echoNoise-dt*.27);flashBloom=Math.max(0,flashBloom-dt)
  s.pace=s.held?.55:1
  if(s.room!==2&&lit){
   oilRate=s.axis&&!s.held?1.3:s.axis?.43:.34
   oil=Math.max(0,oil-oilRate*dt)
   if(oil===0){lit=false;note('Sin aceite · Se apagó la lámpara');emit('wood')}
  }else oilRate=0
  s.score='Aceite '+oil.toFixed(1)+(lit?' · Luz':' · Apagada')

  if(s.room===2){
   s.pace=.85;s.x=clamp(s.x,2.21,8.51)
   if(finished){dawnHold-=dt;if(dawnHold<=0)win();return}
   rise=Math.min(3.38,rise+dt*liftSpeed);s.rise=rise
   dawn+=dt
   const when=greed?1.11:1.43
   const limit=greed?1.69:2.12
   climbers=climbers.map((h,i)=>h+dt*(greed?1.18:.83)*(1+i*.12))
   if(!ready&&dawn>=when){ready=true;emit('callout','¡Ahora!');note('¡Ahora! · Destello')}
   say(ready?'¡Ahora! Pulsa Acción.':'Suben los guardianes. Espera la señal.')
   s.score='Amanecer · '+flashes+'/3 · Altura '+rise.toFixed(1)
   if(s.action){
    if(ready&&dawn<=limit&&lit){
     flashBloom=.65;dawn=0;ready=false;flashes++;gain(2);climbers=[.19,-.06];emit('wood');note('Destello · Los guardianes caen')
    }else if(!ready){
     early++;oil=Math.max(0,oil-.71);note('Pronto · Espera la señal');emit('wood')
    }
   }
   if(dawn>limit){
    late++;ready=false;dawn=0;climbers=[.15,-.13]
    s.x=clamp(s.x-1.12,2.22,8.33);rise=Math.max(0,rise-.46)
    note('Tarde · Retrocedió la plataforma');emit('impact','Subió un guardián')
   }
   if(freed)partner+=(s.x-.78-partner)*dt*2.71
   if(flashes>=3&&rise>2.3)dawnFinish()
   return
  }
  if(lampSpots34[s.room]?.some(x=>near(x,.27))&&s.action){
   toggle();s.action=false
  }
  if(s.room===0){
   say(!lit?'Escucha para encontrar el camino.':!seal?'Gira el espejo para abrir el sello.':!stoneLatch?'Empuja la piedra a la placa de peso.':near(block,.91)?'Salta sobre la piedra.':'Tumba · Usa la entrada.')
   if(s.action&&near(1.53,.49)&&s.y>.58&&!jar){
    jar=true;oil=15;lit=true;note('Aceite · Vasija recogida');emit('bell')
   }else if(s.action&&near(.82,.47)&&!lit&&oil<1.48){
    oil=6.2;lit=true;note('Aceite · Lámpara de entrada');emit('wood')
   }else if(s.action&&near(4.17,.43)){
    angle=(angle+1)%4;note(angle===2?'Gira · Haz alineado':'Gira · El haz no toca el sello');emit('wood')
   }else if(s.action&&near(9.55,.31)){
    visits++;pipe(4,1.12,'Tesoro · Cámara oculta');return
   }else if(s.action&&near(8.25,.48)){
    if(seal&&stoneLatch){pipe(1,1.17,'Tumba · Galería de las celdas');gain(2);return}
    blockedPipes++;note(!seal?'Sello oscuro · Gira el espejo':'Peso · Faltan dos cargas');emit('wood')
   }else if(s.action&&!lit)clap()
   if(lit&&angle===2&&!seal){
    beamHeat+=dt
    if(beamHeat>.71){seal=true;note('Haz · Sello disuelto');emit('shatter','Sello')}
   }else if(!seal)beamHeat=Math.max(0,beamHeat-dt*.53)
   if(s.y<.51&&lastX<block&&s.x>block-.39){
    if(s.axis>0&&s.y<.15&&block<plate1)block=Math.min(plate1,block+dt*(s.held?1.64:3.47))
    s.x=Math.min(s.x,block-.39)
   }else if(s.y<.51&&lastX>block&&s.x<block+.36)s.x=block+.36
   weightFirst=+(Math.abs(block-plate1)<.38)+ +(near(plate1,.53)&&s.y<.16)
   if(weightFirst===2&&!stoneLatch){stoneLatch=true;note('Peso · Piedra y peregrino');emit('bell')}
   if(!lit&&near(6.45,.21)&&s.y<.18&&s.inv<=0&&s.axis){
    trapHits++;hit(5.72);note('Trampa · Usa el eco');emit('impact','Trampa')
   }
  }else if(s.room===4){
   say('Entrada y tumba. Busca la vasija oculta.')
   if(s.action&&near(6.87,.57)&&!cache){cache=true;oil=15;lit=true;gain(3);note('Tesoro · Aceite y tres monedas');emit('bell')}
   else if(s.action&&near(1.12,.46)){pipe(0,2.86,'Entrada · Galería del espejo');return}
   else if(s.action&&near(9.16,.43)){pipe(0,7.57,'Tumba · Galería del espejo');return}
   else if(s.action&&!lit)clap()
  }else if(s.room===5){
   say('Oro · Abrir el cofre despierta a los guardianes.')
   if(s.action&&near(5.21,.6)&&!greed){
    greed=true;awoken+=guardians.filter(m=>!m.awake).length;guardians.forEach(m=>m.awake=true)
    gain(9);note('Oro · ¡Todos los guardianes despiertan!');emit('callout','¡Guardianes!');emit('bell')
   }else if(s.action&&near(1.13,.46)){pipe(1,8.21,'Tumba · Regreso de la cámara de oro');return}
   else if(s.action&&!lit)clap()
  }else{
   say(!freed?'Libertad · Abre la celda.':!secondLatch?'Peso · Pide a tu compañero ayuda.':!slotOpen?'Pasa · Envíalo por la abertura.':'Salida · Busca la plataforma.')
   if(s.action&&near(1.08,.34)){
    blockedPipes++;note('Entrada tapiada · Usa otra salida');emit('wood')
   }else if(s.action&&near(3.32,.51)&&!freed){
    freed=true;partner=3.32;partnerMode='sigue';note('Libertad · Te acompaña');emit('bell')
   }else if(s.action&&near(4.18,.39)&&freed){
    partnerLamp=!partnerLamp;note(partnerLamp?'Segunda luz · La lleva tu compañero':'Apaga · Apagó su lámpara');emit('wood')
   }else if(s.action&&near(5.27,.61)&&freed&&!secondLatch){
    partnerMode='peso';partnerGoal=5.29;note('Peso · Tu compañero va a la placa');emit('wood')
   }else if(s.action&&near(6.92,.37)&&freed&&secondLatch&&!slotOpen){
    partnerMode='pasa';partnerGoal=7.74;note('Pasa · Entra por la abertura');emit('wood')
   }else if(s.action&&near(8.22,.37)){
    pipe(5,1.12,'Oro · Cámara del tesoro');return
   }else if(s.action&&near(9.39,.39)){
    if(freed&&slotOpen){pipe(2,5.37,'Salida · Plataforma del amanecer');oil=Math.max(oil,4.7);lit=true;rise=0;dawn=0;ready=false;return}
    blockedPipes++;note('Salida · Falta tu compañero');emit('wood')
   }else if(s.action&&!lit)clap()
   if(freed){
    const target=partnerMode==='sigue'?Math.max(.7,s.x-.73):partnerGoal
    const speed=partnerMode==='pasa'?1.66:2.58
    partner=clamp(partner+clamp((target-partner)*3.4,-speed,speed)*dt,.69,9.63)
    if(partnerMode==='pasa'&&partner>7.63){
     slotOpen=true;partnerMode='sigue';note('Pasa · Abrió el pestillo desde el otro lado');emit('wood')
    }
   }
   partnerWeight=+near(5.29,.59)+ +(partnerMode==='peso'&&partnerClose(5.29,.38))
   if(partnerWeight===2&&!secondLatch){secondLatch=true;note('Peso · Dos cuerpos en la placa');emit('bell')}
   if(!secondLatch&&s.x>6.19){s.x=6.19;if(!freed&&s.axis>0&&s.ttl<=0)note('Libera al prisionero')}
   if(!slotOpen&&s.x>7.11){s.x=7.11;if(s.axis>0&&s.ttl<=0)note('Abertura · Envía a tu compañero')}
   const nextRubble=s.x>8.04?5.68:s.x>6.43?3.21:s.x>4.79?1.79:0
   if(nextRubble>rubble){collapse++;rubble=nextRubble;note('Derrumbe · El regreso se hunde');emit('shatter','Derrumbe')}
   tombBacktrack(rubble)
  }
  guardStep(dt)
  lastX=s.x
 }

 g.paint=({icon,rect,line,X,Y,label,u,oval,poly})=>{
  if(s.room===2){
   rect(1.88,-.2,6.91,.29,'#a08a72')
   for(let i=0;i<8;i++)line('#dac8a4',u*.043,X(1.91+i*.87),Y(-.18),X(2.09+i*.87),Y(.09))
   for(let dir=0;dir<2;dir++){
    const x=dir===0?1.67:8.92
    line('#bfa497',u*.11,X(x),Y(-2.6),X(x),Y(4.94))
    icon('mask',x,climbers[dir]-rise*.65-.53,'',.95)
   }
   icon('neighbor',partner,0,'',.8);icon('lamp',partner+.28,.54,'',.56)
   if(ready)label(5.14,2.62,'¡ahora!','#776346')
   if(flashBloom>0)oval(X(s.x),Y(1.52),u*(1.6+(1-flashBloom)*4.2),u*(.7+(1-flashBloom)*3),'#ffdf81'+Math.round(150*Math.min(1,flashBloom*flashBloom*1.3)).toString(16).padStart(2,'0'))
   if(finished){icon('sunrise',5.15,2.79,'amanecer',1.11)}
   return
  }
  if(s.room===0){
   icon('oil',1.52,1.08,jar?'':'aceite',.82)
   rect(1.12,.7,.92,.16,'#8f7769')
   icon('lamp',.82,0,'',.61)
   icon('mirror',4.17,1.56,'gira',.89)
   icon('crate',block,0)
   icon('switch',plate1,0,stoneLatch?'peso ✓':'peso',.73)
   icon('tombdoor',8.25,0,'tumba',.92)
   icon('tombdoor',9.56,0,visits?'entrada':'tesoro',.8)
   if(!seal)icon('stamp',8.19,.79,'sello',.69)
   if(lit){
    const destination=beams34[angle]
    line('#e3af6599',u*.2,X(s.x),Y(.93),X(4.17),Y(1.82),X(destination[0]),Y(destination[1]))
    line('#fff1aa',u*.047,X(s.x),Y(.93),X(4.17),Y(1.82),X(destination[0]),Y(destination[1]))
    if(angle===2)oval(X(8.19),Y(1.04),u*.3,u*.29,seal?'#ecda9655':'#efbb7766')
   }
  }else if(s.room===1){
   icon('tombdoor',1.08,0,'entrada',.75)
   icon(freed?'arch':'gate',3.32,0,freed?'libertad':'celda',.93)
   icon('neighbor',partner,0,freed?'':'prisionero',.81)
   if(freed)icon(partnerLamp?'lamp':'darkLamp',partner+.31,.51,'',.59)
   icon('lamp',4.18,.72,'segunda luz',.67)
   icon('switch',5.29,0,secondLatch?'peso ✓':'peso',.72)
   if(!secondLatch)icon('gate',6.19,0,'',.91)
   if(!slotOpen){rect(7.04,.54,.59,1.73,'#a7a09a');label(7.1,2.55,'pasa','#514e63')}
   icon('tombdoor',8.22,0,'oro',.79);icon('tombdoor',9.35,0,'salida',.89)
   if(rubble>0){
    rect(-.2,-.49,rubble+.2,.49,'#343249')
    for(let i=0;i<Math.floor(rubble)+1;i++)icon('stone',i+.4,-.36-(s.t%1)*.19,'',.6)
    label(rubble*.57,.98,'derrumbe','#4b4a68')
   }
  }else if(s.room===4){
   icon('tombdoor',1.12,0,'entrada',.83);icon('tombdoor',9.16,0,'tumba',.83)
   if(!cache){icon('chest',6.89,0,'tesoro',.93);icon('oil',7.25,.59,'aceite',.68)}
  }else{
   icon('tombdoor',1.12,0,'tumba',.82)
   if(!greed)icon('chest',5.21,.09,'oro',1.05)
  }
  for(const x of lampSpots34[s.room]||[])icon(lit?'lamp':'darkLamp',x,0,lit?'apaga':'enciende',.76)
  for(const m of guardians.filter(m=>m.room===s.room)){
   icon('guard',m.x,.12,m.awake?'guardián':'',.91)
   if(m.awake)oval(X(m.x),Y(.57),u*.14,u*.09,'#ffd49f79')
  }
  if(echo>0){
   for(const x of s.room===0?[3.15,6.45,8.22]:[3.4,6.2,7.26]){
    if(Math.abs(s.x-x)<wave()){
     line('#b6e9e2',u*.041,X(x-.18),Y(0),X(x-.18),Y(1.7),X(x+.19),Y(1.7),X(x+.19),Y(0))
     poly('#f2ce91',X(x-.38),Y(.06),X(x-.27),Y(.37),X(x-.15),Y(.06))
    }
   }
  }
 }
 g.over=({c,X,Y,u,w,h,oval})=>{
  if(s.room===2)return
  const gradient=c.createRadialGradient(X(s.x),Y(.91),u*.2,X(s.x),Y(.91),u*lightRadius())
  gradient.addColorStop(0,'#18182d00')
  gradient.addColorStop(.66,lit?'#15142932':'#151429ac')
  gradient.addColorStop(1,lit?'#17142b91':'#101025e4')
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  if(freed&&partnerLamp&&s.room===1)oval(X(partner),Y(1),u*.73,u*.71,'#f9dca744')
  if(echo>0){
   const r=wave()
   c.beginPath();c.ellipse(X(s.x),Y(.76),u*Math.max(.02,r),u*Math.max(.02,r*.52),0,0,Math.PI*2)
   c.strokeStyle='#c2eee9bf';c.lineWidth=Math.max(1,u*.051);c.stroke()
   for(const x of s.room===0?[3.15,6.45,8.22]:[3.4,6.2,7.26]){
    if(Math.abs(s.x-x)<r)oval(X(x),Y(.64),u*.23,u*.54,'#e6dd9f58')
   }
  }
 }
 g.measure=()=>flashes
 const tombState=()=>({oil,lit,oilRate,radius:lightRadius(),jar,cache,visits,passages,lastPipe,blockedPipes,angle,beamHeat,seal,block,
  weightFirst,stoneLatch,echo,wave:wave(),echoNoise,echoCount,awoken,freed,partner,partnerLamp,partnerMode,partnerGoal,partnerWeight,secondLatch,
  slotOpen,collapse,rubble,backtracks,greed,guardHits,trapHits,guardians:guardians.map(m=>({...m})),rise,dawn,flashes,ready,early,late,flashBloom,finished,climbers:climbers.slice()})
 return Object.assign(g,{tombState})
}
