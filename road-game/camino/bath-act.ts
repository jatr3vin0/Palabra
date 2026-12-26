import {scene} from './scene.ts'
import {clamp} from './route.ts'
export function bathAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,main,hit,win,gain,next,note}=g
 s.sky='#5dafc5';s.free=true
 let shore=false,bank=false,low=false
 let air=9,rain=0,laps=0,suit=false,drop=6,deep=false,high=false,flipped=false,full=true,stroke=-1,burst=0,delay=0
 let fishWarning=0,fishPhase=0,fishDash=0,fishRest=0,dashDir=0,fishOffset=0,rainAge=0,rainX=4.8,rainCaught=false,shellRoll=0
 const fishSpeed=()=> (1.5+laps*.2)*main.stats.enemySlow
 const fish=()=>clamp(5+4*Math.sin(fishPhase)+fishOffset,.4,9.6)
 const cloud=()=>4.8+Math.sin(s.a)*2
 const water=()=>high?4:3
 const rainHeight=()=>4.93-rainAge*1.55
 g.logic=dt=>{
  const level=water()
  s.score='Aire '+Math.ceil(air)+' · Lluvia '+rain+'/3'
  if(s.action&&(near(1)||bank)){suit=!suit;note(suit?'Rana':'Peregrino')}
  if(s.tap&&bank&&s.y<=level){s.v=suit?2.8:5.4}
  if(s.tap&&!bank){burst=s.t-stroke<.7?.3:0;s.v=suit?5:4.3;stroke=s.t}
  burst-=dt;delay-=dt
  const current=s.x>3&&s.x<6?-1:0
  s.x=clamp(s.x+(s.axis*((suit?3.9:3)+(burst>0?1:0))+current)*dt,.2,9.8)
  s.v=Math.max(-3,s.v-dt*(s.held?17:s.art?12:8))
  bank=!s.room&&s.x<.66
  s.y=clamp(s.y+dt*s.v,bank?level:0,bank?level+2:level)
  if(bank&&s.y===level)s.v=0
  if(bank)air=9;else if(s.y<level-.2)air-=dt*(s.axis>0&&current?1.6:1);else air=9
  if(near(3,.5)&&s.y<1.2)air=9
  if(air<0){hit(3);s.x=3;s.y=level;s.v=0;air=9;full=false;note('Sin aire · respira arriba')}
  const exposed=!bank&&s.y>level-.4&&!near(4)&&(!flipped||laps>0)
  // Signal a lunge before moving into the swimmer's lane. Diving or
  // reaching the lily during the warning avoids the attack.
  fishRest-=dt;fishDash-=dt
  if(fishWarning>0){
   fishWarning=Math.max(0,fishWarning-dt)
   if(!fishWarning&&exposed){fishDash=.36;fishRest=1.4;dashDir=Math.sign(s.x-fish())}
  }else if(fishDash<=0){
   fishPhase+=dt*fishSpeed()
   fishOffset*=Math.pow(.012,dt)
   if(exposed&&near(fish(),1.65)&&fishRest<=0&&s.a>1.5){
    fishWarning=1.2;g.emit('hiss');note('¡Pez! Baja')
   }
  }else{
   fishOffset+=dashDir*dt*5
   if(exposed&&near(fish(),.52)&&s.inv<=0){hit(3);full=false;note('¡Pez! Usa el nenúfar')}
  }
  if(!s.room){
   say(!s.art?(near(1)?'Rana · Acción. Nada con saltos':(drop>s.x?'→':'←')+' Baja por la gota'):!high?near(7.6)?'Sube el agua · Acción':'Palanca → · Acción suelta la gota':'Nada arriba a la derecha →')
   if(!high&&near(8.8,.45)&&s.y<.7&&!low){low=true;gain(5);note('Paso bajo · +5')}
   if(bank&&!shore&&s.y>level+1){shore=true;gain(3);note('Salto de tierra · +3')}
   if(near(5)&&s.y<.6&&!deep){deep=true;gain(4)}
   if(near(7.6)&&s.action){high=!high;note(high?'Sube el agua':'Baja el agua')}
   else if(s.action&&s.art&&!near(1)&&!bank){drop=s.x;s.art='';delay=.8;note('Gota al fondo · respira')}
   if(!s.art&&near(drop,.65)&&s.y<.7&&delay<=0){s.art='droplet';note('¡Gota recogida!')}
   if(high&&s.x>8.8&&s.y>3.4&&s.art){fishWarning=fishDash=0;next(2);s.y=4;s.art=''}
   else if(s.x>9&&s.y>2.65){s.x=9}
  }else{
   say(rain<3?'Llueve · Nada bajo la nube':!flipped?'Tortuga · Acción o cruza en verde':'Nada arriba y cruza en verde')
   shellRoll-=dt
   if(s.action&&near(7)&&s.y<2&&!flipped){flipped=true;shellRoll=.8;s.v=9;gain(2);g.emit('jump');note('¡Tortuga! Rebota')}
   if(rain<3){
    if(rainAge===0){rainX=cloud();rainCaught=false}
    rainAge+=dt
    if(!rainCaught&&s.y>3.6&&near(rainX,.9)&&Math.abs(rainHeight()-s.y-.7)<.19){
     rain++;rainCaught=true;gain();note('Gotas '+rain+'/3')
    }
    if(rainAge>=.74)rainAge=0
   }
   if(rain===3&&s.x>9&&s.y>3.5){
    if(Math.sin(s.t*2)>0){if(full)main.shield++;if(!laps)main.hints=(main.hints||0)+1;win()}
    else{if(g.reject('rojo'))return;s.x=2;s.inv=Math.max(s.inv,2.1);laps++;note('Rojo · vuelta '+(laps+1)+' · pez más rápido');g.emit('bad')}
   }
  }
 }
 g.paint=({icon,rect,oval,X,Y,u,label,at,draw,c})=>{
  rect(0,-1,10,water()+1,'#166b89');rect(0,water()-.15,10,.15,'#79ded2')
  for(let i=0;i<9;i++)oval(X(3+.2*Math.sin(i)),Y((s.t+i*.36)%3),.07*u,.07*u,'#a9f7ed')
  icon('lily',4,water())
  if(!flipped||laps>0){
   icon('fish',fish(),water()-.6+.3*Math.sin(s.t*6),fishWarning?'¡Baja!':'',1.5)
   if(fishDash>0)for(let i=0;i<4;i++)oval(X(fish()-dashDir*(.42+i*.19)),Y(water()+.1-i*.1),.1*u,.036*u,'#c6f9f1')
  }
  icon('lily',1,0);icon('frog',1,.18,'rana');label(5,1.4,'← corriente');if(near(3,.5))label(2,2,'burbujas');if(near(4,.48))label(4,water()+.6,'debajo')
  for(const x of [3,6]){rect(x,1.85,.16,.64,'#7fcacc');rect(x,.05,.16,.3,'#7fcacc')}
  if(!s.room){rect(0,-.3,.66,water()+.3,'#ac8252');if(!shore)icon('coin',.4,water()+1.3);if(!low&&!high)icon('chest',8.8);if(high)rect(8.5,0,.8,1,'#445977')
   if(near(1))label(1,1.3,'nada');if(!s.art)icon('droplet',drop);if(!deep)icon('chest',5);icon('lever',7.6,0,high?'baja el agua':'sube el agua');icon('gate',9,3.4,high?(s.art?'abierta':'gota'):'cerrada')}
  else{const open=Math.sin(s.t*2)>0
   rect(9,3.55,open?1:.16,open?.16:1.2,open?'#4ee796':'#fa6948')
   if(rain<3){rect(s.x-.33,s.y+.4,.66,.38,'#b57443');rect(s.x-.37,s.y+.7,.74,.12,'#ffda82')}
   icon('cloud',cloud(),5,'nube')
   if(rain<3&&!rainCaught)oval(X(rainX),Y(rainHeight()),u*.075,u*.125,'#8fe8ff')
   if(!flipped)icon('turtle',7,1,'gira')
   if(shellRoll>0)at(X(7),Y(1.42),u*.011,()=>{c.rotate((.8-shellRoll)*5.4);draw('turtle',s.t)})
   label(9,4,open?'verde':'espera',open?'#126744':'#9e1c33')
  }
  if(suit)oval(X(s.x),Y(s.y+.95),u*.4,u*.4,'#9bcc69')
 }
 g.measure=()=>rain
 return Object.assign(g,{
  predator:()=>({x:fish(),speed:fishSpeed(),lunging:fishDash>0,laps}),
  breath:()=>air
 })
}
