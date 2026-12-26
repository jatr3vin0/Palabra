import {scene} from './scene.ts'
import {clamp} from './route.ts'
export function slumberAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,near,say,next,gain,note,win}=g
 let noise=0,block=0,key=0,grip=3,swing=0,hook=false,drift=0,caught=false,quiet=true,acorn=0,bounced=0
 let throwX=-1,anchor=5,angular=0,washDown=0,wasSnoring=false
 const gust=()=>Math.sin(s.t*4)>.78
 const inhale=(n:number)=>Math.sin(s.t*2+n)
 s.sky='#585875'
 g.logic=dt=>{
  s.score='Ruido '+Math.floor(noise*100)+'%'
  if(!s.room){
   say(block>0?'Espera en la hierba':key>=1?'Salta a la llave →':near(8)?'Quédate sobre la caja':'Mantén Acción y camina en silencio')
   if(block>0){block-=dt;s.x=Math.min(s.x,4);s.score='Despierto '+Math.ceil(block)}
   if(s.tap&&s.v>0&&s.y<.15&&block<=0)noise+=.23
   noise=clamp(noise+dt*(s.x<3||s.held?-.45:s.axis&&(!s.y||near(8))?.38:-.1),0,1)
   if(noise>=1&&block<=0){block=10;noise=0;quiet=false;note('Se despertó · vuelve a la hierba');g.emit('bad')}
   for(let j=0;j<3;j++)if(near(2+j*2,.6)&&s.v<0&&s.y>.25&&s.y<.65){
    noise+=.14;s.v=inhale(j)>0?10:6
    if(s.v>8&&!(bounced&1<<j)){gain(2);bounced|=1<<j}
   }
   if(near(8)&&s.v<=0&&(s.y<=1.1)){if(key<1&&key+dt>=1)noise+=.24;key=Math.min(1,key+dt);s.y=1-key;s.v=0}
   if(block>0)s.x=Math.min(s.x,4)
   if(near(9.4)&&key>=1&&s.y>.85){gain(2);next()}
  }else if(s.room===1){
   say(caught?'Entrega la bellota a la derecha · Acción':'Mantén Acción · toca al caer la bellota')
   if(s.x<7&&!(s.held&&[2,4,6].some(x=>near(x,.91))))s.x=Math.max(.5,s.x-dt*2)
   acorn=4-s.a*2%5
   if(!caught&&near(5)&&acorn<1.2&&acorn>.3){
    if(s.strike>0){caught=true;s.art='acorn';gain(3);note('¡Bellota! +3')}
    else{
     const result=g.damage(true)
     if(result==='ended')return
     if(result!=='shield'){s.x=3;washDown=.82;note('¡Bellota! Caíste al cauce')}
     if(result==='heart')g.emit('bad')
    }
   }
   if(washDown>0){washDown-=dt;s.y=-.63*Math.min(1,Math.max(0,washDown)/.24);s.v=0}
   if(caught&&s.action&&s.x>6&&throwX<0){throwX=s.x;s.art='';caught=false}
   if(throwX>=0){throwX+=dt*9;if(throwX>=8){g.emit('shatter','¡Bellota!');gain(2);next(2);s.free=true}}
   else if(s.x>9){s.art='';caught=false;next(2);s.free=true}
  }else{
   const snoring=gust()
   if(snoring&&!wasSnoring)g.emit('hiss')
   wasSnoring=snoring
   say(hook?(s.x>5?'Toca para soltarte':'Espera el balanceo'):drift?'Ve a la bandera →':s.y>1.5?'Toca para colgarte':'Mantén Acción para subir')
   s.score='Fuerza '+grip.toFixed(1)
   if(!hook){
    if(s.held&&s.y<3&&s.x<3&&!drift){s.y+=dt*1.8;grip-=dt}
    else if(s.y<=.1){grip=3}else if(!s.held&&Math.abs(s.y-1.2)<.2)grip=Math.min(3,grip+dt*2);else if(s.x<3)grip-=dt*.32
    if(s.tap&&s.y>1.5&&s.x<3){hook=true;swing=-1.05;angular=0;anchor=snoring?4:5;if(snoring)note('Ronca · ancla corta')}
    if(!hook&&(s.x>=3||drift)){s.v-=dt*12;s.y+=s.v*dt;s.x+=(drift+s.axis*2-(snoring?1.45:0))*dt}
    else if(!hook&&snoring&&!s.held&&s.y>1.1)s.x=Math.max(1.32,s.x-dt*1.45)
    if(s.y<0||grip<0){
     const result=g.damage(true)
     if(result==='ended')return
     note(grip<0?'Sin fuerza · vuelve a subir':'Caída · suelta más tarde')
     if(result==='heart')g.emit('bad')
     s.x=2;s.y=s.v=drift=0;grip=3
    }
    if(s.x>8&&s.y>.6){if(quiet)main.hints=(main.hints||0)+1;if(grip>1)main.shield++;gain(4);win()}
   }else{
    angular-=dt*9*Math.sin(swing);swing+=angular*dt;grip-=dt*.55
    s.x=anchor+3.4*Math.sin(swing);s.y=5.2-3.4*Math.cos(swing)
    if(s.tap||grip<=0){if(s.x<=3)note('Muy pronto · toca para volver');hook=false;s.v=4;drift=angular*1.85*Math.cos(swing);if(s.x<=3){drift=0;s.x=2;s.y=1.7}}
   }
  }
 }
 g.paint=({rect,icon,line,label,X,Y,at,draw,c,u,oval})=>{
  if(!s.room){
   rect(0,0,3,.25,'#478450');label(1,1.9,'silencio');for(let j=3;j<8;j++)icon('rock',j,0,'',.25)
   if(block>0){rect(4,0,2,1.25,'#aa705c');label(5,2,'¡Despierto!')}
   for(let j=0;j<3;j++){
    if(j===1&&block>0)at(X(4.9),Y(.29),u*.015,()=>{c.rotate(-1.08);draw('neighbor',s.t)})
    else icon('neighbor',2+j*2,.14*inhale(j),inhale(j)>0?'respira':'',.77)
   }
   line('#bf9664',3,X(8),Y(1-key),X(8),Y(3),X(9.4),Y(3),X(9.4),Y(key*1.4))
   icon('crate',8,.28-key,key>=1?'lista':'baja');icon('crate',9.4,key*1.4-.75,'sube',.7);icon('key',9.4,key*1.4)
  }else if(s.room===1){
   rect(0,0,10,.6,'#317ea8')
   rect(2.14,-.94,2.17,.22,'#204553')
   for(const x of [2,4,6]){
    line('#825237',5,X(x-.32),Y(2.1),X(x+.12),Y(1.1),X(x),Y(.18))
    line('#a2784f',3,X(x+.05),Y(.74),X(x+.37),Y(.41),X(x+.4),Y(.04))
    label(x,1.36,'raíz')
   }
   oval(X(5),Y(.07),u*(.22+Math.max(0,1.6-acorn)*.17),u*.08,'#182438')
   if(throwX>=0)icon('acorn',throwX,1)
   else if(!caught&&acorn>0)icon('acorn',5,acorn)
   if(washDown>0)icon('dust',3,.15,'',.66)
   icon(caught?'basket':'arch',8,0,caught?'entrega':'salida')
  }
  else{icon('chain',2,1,'sube',2);rect(1,1,.95,.2,'#98653b');rect(1,4,grip,.16,'#85efa4')
   icon('flag',5,4,gust()?'← viento':'viento →');icon('chain',4,3.8);icon('chain',5.3,3.8)
   if(gust())label(7,3,'ronca') ;label(5,5,hook&&s.x>5?'suelta':Math.sin(s.t*4)>.7?'ronca':'arriba');if(hook)line('#935133',4,X(anchor),Y(5.2),X(s.x),Y(s.y+1))}
 }
 g.measure=()=>s.room===2?Math.ceil(s.y):0
 return Object.assign(g,{sleeperState:()=>({noise,block,key,grip,hook,anchor,snoring:gust()})})
}
