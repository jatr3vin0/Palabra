import {awardHeartPrize} from './heart-prizes.ts'
import {scene} from './scene.ts'
export function clinicAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,main,win,gain,note,next,emit}=g
 let birdSafeUntil=0,paid=false,armor=false,heart=1,loose=0,stop=0,lift=0,key=false,bell=false,loss=0,indoor=false
 let liftTime=0,paused=0,warning=false,delivery=0,reward=0
 const floor=()=>lift>2.55?'tercero':lift>1.3?'segundo':'primero'
 const platform=()=>5+.72*Math.sin(s.a*3)
 const guard=()=>5+2*Math.sin(s.a*2)
 const guardDirection=()=>Math.cos(s.a*2)>=0?1:-1
 const bird=()=>5+4*Math.sin(s.a*3)
 const drop=()=>{if(s.inv>0)return;if(armor){armor=false;s.inv=1;note('¡Escudo roto!');emit('guarded');return}if(s.art&&s.inv<=0){const result=g.damage();if(result!=='heart')return;heart=Math.max(.5,s.x-1);loose=2;s.art='';loss++;note('← Recupera el corazón');emit('bad')}}
 s.art='heart';s.sky='#7063a4'
 g.logic=dt=>{
  const dawn=Math.max(0,Math.min(1,(s.t-14)/6))
  s.sky='rgb('+[112+117*dawn,99+66*dawn,164-70*dawn].map(Math.round).join(',')+')'
  s.score=s.t<20?'Amanecer '+Math.ceil(20-s.t)+' s · +2 vidas':'Día · +1 vida'
  if(loose>0){loose-=dt;if(loose<1.6)heart-=dt*2.8;if(near(heart)&&loose<1.8){s.art='heart';loose=0;s.inv=1;note('¡Recuperado!')}else if(loose<=0||heart<0){s.art='heart';s.x=1;s.y=s.v=0;note('Corazón perdido · Reintenta')}}
  s.pace=armor?.65:1
  if(!s.room){
   if(paused>0)paused-=dt;else liftTime+=dt
   say(near(4)?lift>2.55?'Piso tercero · Acción':paused>0?'Acción · dentro o espera':'Piso '+floor()+' · Acción':near(8)?'Entra por la puerta · Acción':'Escudo o cabina · Acción')
   if(near(1)&&s.action){armor=!armor;note(armor?'Protección activa':'Paso rápido')}
   lift=1.5+1.5*Math.sin(liftTime*1.7)
   if(near(6,.45)&&Math.abs(s.y-(3-lift))<.55)drop()
   if(near(4)){s.y=lift;if(s.action&&lift<=2.55){if(paused>0){indoor=true;next();return}paused=1.5;note(floor()+' · dentro o espera')}if(s.action&&lift>2.55){stop=3;if(!paid){gain(3);paid=true}next()}}
   if(near(8)&&s.action){indoor=true;next()}
  }else if(s.room===1){
   say(indoor?'Sube por dentro. Cuidado con la lámpara.':'Cruza por fuera de un salto. ¡Viento!')
   if(!indoor&&stop<0&&s.x<3){s.room=0;s.x=4;s.a=s.y=s.v=0;note('Se fue la cabina · Vuelve a subir');return}
   if(indoor){s.pace=.46;if(s.x>2&&s.x<6&&s.v<=0){s.y=.25*Math.floor(s.x-2);s.v=0}}
   else{stop-=dt;if(s.y)s.x+=dt*Math.sin(s.t*4);if(near(platform(),.5)&&s.v<0&&s.y>.2&&s.y<.55){s.v=8;note('¡Cruza!')}if(near(5,1)&&!s.y){s.x=3.8;note('¡Salta antes del borde!')}}
   if(s.a%3<1.8)warning=false
   else if(!warning){warning=true;emit('wood');if(near(7,1.8))note('¡Cae la lámpara!')}
   if(near(7)&&s.a%3>2.6&&!s.y)drop()
   if(s.x>9&&s.art){awardHeartPrize(main,'challenge',0,'Cruza con el corazón',emit);next()}
  }else{
   if(delivery>0){
    delivery+=dt;s.score=(reward===2?'Amanecer':'Día')+' · +'+reward+(reward===2?' vidas':' vida')
    if(delivery>=.9)win()
    return
   }
   say(loose>0?'Recupera el corazón':!key?'Toma la llave junto al guardia · Acción':!bell?'Mantén Acción contra el ave':'Entra bajo la campana')
   if(!key&&s.action&&near(guard(),1.55)){
    if((guard()-s.x)*guardDirection()>.35){key=true;birdSafeUntil=s.t+2;gain(2);note('Llave · Mantén Acción');awardHeartPrize(main,'challenge',1,'Llave del guardia',emit)}
    else note('Te vio · Rodea al guardia')
   }
   if(!bell&&s.a>5){bell=true;emit('bell')}
   if(!bell&&bird()>7&&s.x>6&&s.ttl<=0){note('¡Cuidado!');emit('callout','¡Cuidado!')}
   if(s.t>=birdSafeUntil&&!bell&&near(bird(),.48)&&s.y<.5&&!s.held&&s.x>6)drop()
   if(bell&&s.art&&key&&near(9)){
    reward=s.t<20?2:1;main.lives+=reward
    if(!loss)main.shield=(main.shield||0)+1
    if(!indoor)main.hints=(main.hints||0)+1
    delivery=dt;note(reward===2?'Corazón entregado · +2 vidas':'Corazón entregado · +1 vida');emit('good')
   }
  }
 }
 g.paint=({icon,rect,label,at,X,Y,u,c,draw})=>{
  icon('sunrise',8.7,Math.min(5,s.t*.25),'',.65)
  if(loose>0)icon('heart',heart,Math.abs(Math.sin(loose*6)))
  if(!s.room){
   rect(.17,0,1.63,.23,'#9b6747');rect(.17,1.65,1.63,.23,'#986c3d')
   rect(.17,.19,.14,1.46,'#694b58');rect(1.66,.19,.14,1.46,'#694b58')
   icon('shield',1,0,armor?'velocidad':'protección')
   rect(3.1,lift,1.8,.18,'#56352f');icon('lever',4,lift,lift>2.55?'Acción':'espera')
   rect(5.3,3-lift,1.4,.18,'#734530');icon('mask',6,3-lift);label(6,4,paused>0?'alto':Math.cos(liftTime*1.7)>0?'baja':'sube')
   label(3.8,4.8,floor()+' · '+(Math.cos(liftTime*1.7)>0?'sube':'baja'))
   icon('door',8,0,'dentro')
  }else if(s.room===1){
   if(!indoor){rect(4,-1,2,1,'#24233a');icon('flag',5,2,'cruza');rect(platform()-.5,.26,1,.13,'#f2bd65')}else for(let i=0;i<4;i++)rect(2+i,0,1,.25*i,'#ceb58e')
   rect(6.4,0,1.2,.12,'#24162b')
   icon('lamp',7,4-1.3*(s.a%3),'¡cae!')
  }else{
   at(X(guard()),Y(0),u*.011,()=>{c.scale(guardDirection(),1);draw('guard',s.t)})
   label(guard(),1.43,guardDirection()>0?'patrulla →':'← patrulla')
   if(!key)icon('key',guard()-.48*guardDirection(),.35)
   icon('dove',bird(),.6)
   icon('gate',9,bell&&key?1.42:0)
   icon('bell',9,1,!key?'falta llave':bell?'abierto':'espera')
  }
 }
 g.measure=()=>+key+Number(bell)
 return Object.assign(g,{clinicState:()=>({armor,heart,loose,lift,counterLift:3-lift,paused,indoor,guard:guard(),direction:guardDirection(),bird:bird(),key,bell,reward})})
}
