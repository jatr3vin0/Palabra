import {scene} from './scene.ts'
export function maulAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,gain,emit,near,hit,main,next,win}=g
 let lavaPaid=false,airJump=true,arm=0,burn=0,maulX=5,ringCenter=5,fall=0,pisa=false
 const leap=g.jump
 g.jump=()=>{if(s.y>0&&!s.art&&airJump){airJump=false;s.v=8;emit('jump')}else leap()}
 let pulls=0,bells=0,stun=0,focus=5,cycle=0,cracks=0,key=1,chase=-3,wake=2,drops=0,combo=0
 s.sky='#673946'
 g.logic=dt=>{
  if(!s.y)airJump=true
   burn-=dt;s.score='Pestillo '+pulls+'/3'
  if(!s.room){
   const trench=s.held&&near(3)&&!s.y
   say(stun>0?'Centro · Acción':bells?'Derecha · Acción':'Izquierda · Acción')
   stun-=dt
   if(s.action){
    if(near(1)&&stun<=0){g.note('Ahora la derecha →');focus=1;bells=1;emit('pitch',1)}
    if(near(9)&&stun<=0){g.note(bells?'¡Al centro!':'Primero la izquierda');focus=9;emit('pitch',3);if(bells){stun=4;if(combo<=pulls){combo++;gain(2)}}bells=0}
    if(near(5)&&stun<=0)g.note('Primero las dos campanas')
    if(near(5)&&stun>0){
     pulls++;stun=0;cycle=0;pisa=false;emit('speak',['','uno','dos','tres'][pulls]);focus=5;s.inv=Math.max(.65,s.inv);gain(2)
     if(pulls===3){next();return}
    }
   }
   maulX+=Math.sign(focus-maulX)*Math.min(Math.abs(focus-maulX),dt*8)
   if(stun<=0){
    if(focus===9&&bells===0&&stun>=-dt)g.note('Se despertó · Repite las campanas')
    cycle+=dt*(1+pulls*.25)*main.stats.enemySlow
    if(cycle>5){
     cycle=0;pisa=false
     if(cracks<2){
      cracks++;emit('wood')
      if(cracks===2){focus=6;emit('shatter','¡Lava!');g.note('El suelo se abrió')}
     }
    }
    if(cracks>=2&&Math.abs(maulX-6)<.38&&!lavaPaid){
     burn=1.45;gain(1);lavaPaid=true;g.note('El gigante cayó en la lava')
    }
    if(burn>0)cycle=0
    if(cycle<.42){
     ringCenter=maulX
     if(!pisa&&burn<=0){emit('callout','¡Pisa!');pisa=true}
    }
    if(cycle>.42&&cycle<1.8&&Math.abs(Math.abs(s.x-ringCenter)-(cycle-.42)*4)<.25&&!s.y&&s.inv<=0){hit(2);g.note('¡Onda! Salta al ver el anillo')}
    if(cycle>1.8&&cycle<2.2&&near(7,.55)&&s.inv<=0){hit(4);g.note('¡Escombro! Espera entre caídas')}
    arm=(cycle-2.4)*12.5
    if(cycle>2.4&&cycle<3.2&&near(arm,.77)&&!trench&&s.inv<=0){
     hit(2);g.note('Abajo · agáchate en la zanja')
    }
    if(cycle>4&&!(s.held&&near(3)))s.x=Math.max(.3,s.x-dt*2)
    if(cracks>=2&&near(6,.35)&&!s.y&&fall<=0){drops++;fall=.6;hit(3);noteDrop()}
   }
   if(fall>0){fall-=dt;s.y=-.64*Math.min(1,Math.max(0,fall)/.21);s.v=0}
   s.scale=trench?.71:1
   if(trench&&near(3)&&fall<=0)s.y=-.24
  }else{
   say(s.art?'Salta la barrera y huye':'Toma la llave · Acción')
   if(s.action){if(s.art){key=s.x;s.art='';g.note('Llave en el suelo')}else if(near(key)){s.art='key';wake=2;chase=Math.min(chase,s.x-2);g.note('Llave · ¡Corre! →')}else g.note(key<s.x?'← Busca la llave':'Busca la llave →')}
   s.pace=s.art?.65:1
   if(s.art&&s.tap&&s.y<8*dt&&s.v>0)s.v=6
   if(wake>0)wake=Math.max(0,wake-dt)
   else chase+=dt*1.7*main.stats.enemySlow
   if(!s.art&&s.strike>0&&near(chase,1)){chase-=2;emit('shatter','¡Atrás!')}
   if(!wake&&chase>s.x){chase=-3;wake=2;hit(1);g.note('¡Huye del gigante!')}
   if(near(6,.5)&&!s.y&&Math.sin(s.a*3)>0){
    s.x=5.45
    if(s.msg!=='Puerta cerrada · Salta')g.note('Puerta cerrada · Salta')
   }
   if(s.x>8.8&&!s.art&&key<8){s.x=8.8;g.note('Falta la llave')}
   if(s.x>9&&s.art){if(combo===3)main.shield=(main.shield||0)+1;if(!drops)main.hints=(main.hints||0)+1;gain(5);win()}
  }
 }
 function noteDrop(){g.note('¡Frágil! Esquiva la lava')}
 g.paint=({icon,rect,label,X,Y,u,c})=>{
  if(s.room){for(let j=0;j<chase;j++)rect(j,-1,.98,1,'#271628');if(!wake)icon('maul',chase,0,'¡huye!',1.35);if(!s.art)icon('key',key,0,'pesado');icon('gate',6,Math.sin(s.a*3)>0?0:2);icon('gate',9);return}
  icon('maul',maulX,burn>0?1.12:2,burn>0?'¡lava!':stun>0?'aturdido':'Grim',1.4)
  icon('bell',1,0,'primero');icon('bell',9,0,'segundo');icon('lever',5,0,stun>0?'Acción · '+Math.ceil(stun):'cerrado');icon('pillar',3,0,'columna');rect(2.25,-.45,1.5,.4,'#39203a');label(3,2,'abajo');if(focus!==5&&focus!==6)label(focus,1.5,'escucha')
  if(stun<=0){
   if(cycle<.42&&burn<=0){label(ringCenter,3.6,'¡Pisa!');icon('dust',ringCenter)}
   if(cycle>.42&&cycle<1.8){c.save();c.strokeStyle='#ffb32d';c.lineWidth=4;c.beginPath();c.ellipse(X(ringCenter),Y(0),u*(cycle-.42)*4,u*.18,0,0,7);c.stroke();c.restore()}
   if(cycle<2.2)rect(6.5,0,1,.12,'#251328')
   if(cycle<2.2)icon('rock',7,Math.max(0,4-cycle*2),'peligro')
   if(cycle>2.4&&cycle<3.2){rect(0,.55,arm,.3,'#de8453');rect(arm-.42,.37,.8,.72,'#a95236')}
   if(cycle>4)label(5,3,'← Rugido · columna')
   if(cracks){rect(5.6,0,.8,.14,'#161022');label(6,1,'frágil');if(cracks>1)icon('fire',6)}
  }
 }
 g.measure=()=>pulls
 return Object.assign(g,{maulState:()=>({pulls,bells,stun,focus,maulX,cycle,cracks,fall,key,chase,combo})})
}
