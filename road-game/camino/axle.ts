import {scene} from './scene.ts'
export function axleAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,near,hit,say,note,win,gain,next,emit}=g
 let washed=false,pause=0,statue=3,steam=0,tilt=0,heavy=false,fast=false,repair=false,turn=0,count=0,beat=0,slick=0
 let closing=0,slam=0,phase=0,gearClock=0,steamBurst=0,openFor=0
 const words=['','uno','dos','tres']
 s.sky='#544454'
 g.logic=dt=>{
  slam-=dt;steamBurst-=dt
  if(pause<=0){gearClock+=dt;phase+=dt*(fast?3:1.5)}
  const b=Math.floor(phase)%4
  if(b!==beat&&b===2)emit('wood')
  beat=b;s.score=pause>0?'Pausa '+Math.ceil(pause):b===3?'¡Ahora!':'Diente '+(b+1)
  if(pause>0){if(Math.ceil(pause)!==Math.ceil(pause-dt)&&pause>1)emit('speak',words[Math.ceil(pause-dt)]);pause-=dt}
  if(s.room===0){
   say(!washed?'Lava el eje · Acción':statue<4.45?'Empuja la estatua →':pause>0?'Cruza ahora →':'Pausa las púas · Acción en la cadena')
   if(near(1)&&s.action&&!washed){washed=true;gain(2)}
   slick=washed?0:slick*Math.exp(-dt*1.2)+(s.x<3?s.axis:0)*1.44*dt;s.x+=slick*dt
   if(s.x>statue-.6&&s.x<statue&&!s.y)statue=Math.min(5,s.x+.6)
   if(near(6)&&s.action){pause=3;emit('speak','tres')}
   if(!s.y&&b!==3&&pause<=0&&s.inv<=0&&((near(4,.5)&&statue<4.45)||near(8,.5))){
    hit(2);note('¡Rastrillo! Espera ¡ahora!')
   }
   if(s.x>9){if(!washed||statue<4.45){s.x=9;note(!washed?'Falta lavar el eje':'Falta la estatua')}else{pause=0;next()}}
  }else if(s.room===1){
   say(steam>=1?(s.held?'¡Suelta Acción!':'Cruza hacia la derecha'):'Mantén Acción en la válvula')
   tilt=(s.x-5+(6.5-5))*.11
   if(Math.abs(tilt)>.4&&!s.y)s.x-=dt*Math.sign(tilt)
   if(near(3.5)&&s.held)steam+=dt
   if(steam>2){steam=0;steamBurst=.7;note('¡Vapor! Suelta al llegar a mucho');hit(1)}
   s.score=steam<1?'Poco · '+Math.floor(steam*100)+' %':'Mucho · suelta'
   if(s.x>5&&steam<1)s.x=5
   if(s.x>=4.1&&s.x<=5&&s.v<=0&&s.y<=Math.min(steam,.95)){s.y=Math.min(steam,.95);s.v=0}
   if(near(6)&&!s.y)heavy=true
   if(near(8))heavy=false
   if(s.tap&&heavy)s.v*=.6;if(heavy)s.pace=.64;else s.pace=1
   if(s.x>9){s.pace=1;next()}
  }else{
   if(openFor>0){
    openFor+=dt;s.score='Salida abierta'
    if(openFor>=.85)win()
    return
   }
   say(near(8)?'Mantén Acción · tres vueltas':repair?'Ve al engranaje →':'Atrapa la llave o gira sin ella')
   if(near(1)&&s.action){fast=true;note('Rápido')}
   else if(near(2.6,.75)&&s.action){fast=false;note('Lento')}
   const height=4-s.a*3%5
   if(!repair&&height<1.2&&height>.3&&near(4)){repair=true;gain(3);note('Palanca reparada')}
   if(!fast&&near(6)&&height<.4&&!s.y&&height>0&&s.inv<=0){hit(3);note('¡Chatarra! Salta')}
   if(fast&&s.x>5.86&&s.x<6.5&&s.axis>0){s.x=7.55;note('Atajo rápido')}
   if(fast&&near(5)&&b!==3&&!s.y)hit(3)
   if(near(8))closing+=dt;else closing=0
   if(closing>3.95){hit(6.95);closing=turn=count=0;note('¡Dientes! Vuelve a girar')}
   if(near(8)&&s.held){
    s.score='Vueltas '+count+'/3'
    turn+=dt*(repair?2:1)
    if(Math.floor(turn)>count)emit('speak',words[++count])
    if(turn>=3){
     if(washed)main.hints=(main.hints||0)+1
     if(fast&&repair)main.shield++
     closing=0;openFor=dt;gain(4);say('Salida abierta');note('Salida abierta · +4')
    }
   }else{if(turn){slam=.6;closing=0;emit('wood');note('Mantén sin soltar')};turn=0;count=0}
  }
 }
 g.paint=({icon,rect,label,line,X,Y,at,draw,u})=>{
  for(let j=0;j<5;j++)at(X(j*2),Y(3),u*.019,()=>draw('gear',gearClock))
  const rake=(x:number,retracted:boolean)=>{
   const axle=x+.25*Math.sin(phase*Math.PI*.5)
   const head=retracted?1.8:.4
   line('#66545b',7,X(x),Y(2.75),X(axle),Y(head))
   line('#81737b',9,X(axle-.42),Y(head),X(axle+.42),Y(head))
   for(const offset of [-.37,-.12,.12,.37])line('#d8c8b4',4,X(axle+offset),Y(head),X(axle+offset-.04),Y(head-.34))
  }
  if(!s.room){if(!washed){rect(.4,0,2.5,.12,'#211524');rect(1,1-s.t%1,.1,.15,'#43222f')}
   if(beat===3||pause>0)label(8,1.5,'¡Ahora!')
   rect(4.45,0,.6,.12,'#98e3be');if(statue>=4.45)rect(3.35,0,1.1,.13,'#528b80')
   rake(8,beat===3||pause>0);rake(4,beat===3||pause>0||statue>=4.45)
   icon('gear',1,0,washed?'limpio':'sucio');icon('statue',statue,0,'detrás');icon('chain',6)
  }
  if(s.room===1){
   label(5,2.8,tilt>0?'derecha':'izquierda');rect(4.1,0,.9,Math.min(steam,.95),'#97cac9');rect(4.1,Math.min(steam,.95),.9,.14,'#e5a13f')
   line('#67422e',11,X(0),Y(tilt),X(9),Y(-tilt));icon('crate',6.5);icon('valve',3.5,0,steam>=1?'suelta':'válvula');rect(3,2,steam,.2,'orange')
   if(steamBurst>0)for(let i=0;i<5;i++)icon('dust',3.5+(.8-steamBurst)*Math.cos(i*2.4),1.2+(i%3)*(.9-steamBurst),'',.82)
   icon('mud',6,0,'pesado');icon('pool',8,0,'ligero')
  }
  if(s.room===2){icon('gear',1,0,'rápido');icon('gear',2.6,0,'lento');if(!repair){const y=4-s.a*3%5;rect(3.6,0,.8,.12,'#24172c');line('#b4c8df',5,X(4),Y(y),X(4),Y(y+.52));for(const d of [-1,1])line('#d8e7fa',4,X(4),Y(y+.45),X(4+.16*d),Y(y+.65))}
   else icon('lever',8.8)
   if(!fast)rect(5.6,0,.8,.12,'#24172c')
   if(closing)icon('thorn',8,3.6-.82*closing)
   rect(9.18,slam>0?0:turn*.6,.95,.24,'#db895c')
   if(fast)rake(5,beat===3);else icon('rock',6,4-s.a*3%5)
   icon('gear',8,0,words[count])
   if(!openFor)icon('gate',9.7,0,'salida');else label(9.5,1.55,'abierta','#246452')
  }
 }
 g.measure=()=>turn
 return g
}
