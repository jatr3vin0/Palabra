import {scene} from './scene.ts'
export function twinsAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,gain,hit,next,main,note,win}=g
 let lock=0,other=false,box=4,patience=0,heat=0,hp=3,tilt=.55,picture=1,hook=false,perfect=true
 s.scale=.62
 let broken=false,lintelBroken=false,remote=1.6,fall=0,hungFor=0
 const mice=()=>[3.4+.66*Math.sin(s.t*3),5.92+.85*Math.sin(s.t*2.6+1)]
 g.logic=dt=>{
  fall=Math.max(0,fall-dt);lock-=dt;s.score=lock>0?'Puerta '+Math.ceil(lock)+' s':s.scale>1?'Grande':'Pequeño'
  if(s.room===0){
   const underLintel=!lintelBroken&&s.scale>1&&s.x>=7.1&&s.x<8.35
   say(underLintel?'Solo pequeño por debajo · Salta':other?'Cruza la puerta →':s.scale>1?'Rompe la caja →':near(1)?'Crece · Acción':broken?'Pisa la placa · otro cuarto':'Empuja la caja a la placa')
   if(s.action&&near(1)&&lock<=0){s.scale=s.scale>1?.62:1.6;lock=10}
   if(s.scale>1&&near(box,.65)&&!other&&!broken){s.v=4;g.emit('shatter','¡Caja rota!');note('Bloque roto');broken=true;gain(2)}
   if(s.scale>1&&near(6)&&!other){other=true;gain(3);note('¡Otro cuarto!')}
   if(!broken&&s.scale<=1&&s.x>box-.55&&s.x<box&&!s.y)box=Math.min(6,s.x+.55)
   if(box>=5.8&&!other){other=true;note('Peso suficiente')}
   if(other&&remote>1){remote=.62;note('Otro cuarto · pequeño');g.emit('callout','Otro cuarto · pequeño')}
   if(!other&&s.x>6.5)s.x=6.5
   if(underLintel&&s.x>7.15){
    if(s.y>.86){
     lintelBroken=true;g.emit('shatter','¡Piedra rota!');note('Piedra rota');gain()
    }else s.x=s.x<7.75?7.15:8.35
   }
   if(other&&s.x>9){next();s.scale=remote}
  }else if(s.room===1){
   say(s.x<7.15?'Salta sobre el ratón →':near(8)?'Quédate quieto cinco segundos':'← Vuelve a la lámpara')
   if(s.scale>1&&s.x>1.8){s.x=1.8;note('Solo pequeños')}
   if(s.x>4.4&&s.x<4.8&&s.y>.68){s.y=.68;s.v=Math.min(0,s.v)}
   if(s.x>2&&s.x<7&&s.y<.85&&s.v<=0&&((s.x>2.6&&s.x<3.6)||(s.x>5.6&&s.x<6.6))&&s.y>.5){s.y=.8;s.v=0}
   if(mice().some(x=>near(x,.4))&&s.y<.5&&s.inv<=0){hit(2);note('Salta sobre el ratón');perfect=false}
   if(near(8)&&!s.axis&&!s.y)patience+=dt;else patience=0
   s.score='Paciencia '+patience.toFixed(1)+' / 5'
   if(patience>=5){next();s.scale=1.5}
  }else if(s.room===2){
   say(hp?'Pisa al gigante · Faltan '+hp:'Sal por la derecha →')
   heat=Math.max(0,heat+dt*(Math.abs(s.axis)>.1&&s.x>.21&&s.x<7||s.y?-1:1))
   if(!hp)heat=0
   if(heat>1.75){note('¡Calor! Sigue en movimiento');hit(1);heat=0;perfect=false}
   if(hp&&near(6,1)&&s.y>.45&&s.y<1.05&&s.v<0){
    hp--;s.v=8;gain();const str=['tres','dos','uno'][hp];note(str);g.emit('speak',str)
   }
   if(hp&&s.x>7)s.x=7
   if(!hp&&s.x>9){next();s.scale=1}
  }else{
   if(hungFor>0){
    hungFor+=dt;s.x=8;s.score='Cuadro recto'
    if(hungFor>=.9)win()
    return
   }
   say(hook?(Math.abs(tilt)<.1?'¡Recto! · Acción':tilt>0?'Inclina a la izquierda ←':'Inclina a la derecha →'):s.art?near(8)?'Cuelga · Acción':'Suelta para mirar · Acción':'Recoge el cuadro · Acción')
   if(hook){
    s.x=8;tilt=Math.max(-1,Math.min(1,tilt+s.axis*dt))
    if(s.action){
     if(Math.abs(tilt)<.1){
      if(perfect)main.shield++
      if(patience>=5&&other)main.hints=(main.hints||0)+1
      hungFor=dt;hook=false;s.art='';gain(5);say('Cuadro recto');note('Cuadro recto · +5')
     }
     else{if(g.reject('recto'))return;hp=1;hook=false;fall=.85;s.a=0;s.room=2;s.x=3;s.y=s.v=heat=0;s.scale=1.5;s.art='';picture=1;perfect=false;note('Torcido · vuelve el gigante');g.emit('bad')}
    }
   }else if(s.action){
    if(s.art&&near(8)){hook=true}
    else if(s.art){picture=s.x;s.art='';note('Cuadro en el suelo')}
    else if(near(picture))s.art='picture'
   }
  }
 }
 g.paint=({rect,icon,label,oval,X,Y,u})=>{
  if(s.room===0){
   icon('door',1,0,s.scale>1?'pequeño':'grande')
   if(!broken)icon('crate',box)
   icon('switch',6,0,'otro cuarto')
   rect(7.05,0,.16,1.31,'#877f80');rect(8.29,0,.16,1.31,'#877f80')
   if(!lintelBroken){rect(7.12,.91,1.22,.39,'#b7aa9b');label(7.75,1.68,'pequeño')}
   icon('gate',9,0,other?'abierto':'cerrado')
  }
  if(s.room===1){
   rect(2,2.5,5,.32,'#6f544a')
   for(const x of [2.6,5.6])rect(x,.64,1,.16,'#b38763')
   rect(4.4,.73,.4,1.93,'#926859')
   for(const x of [3.4,5.92]){
    oval(X(x),Y(.29),u*.31,u*.39,'#48332e')
    oval(X(x),Y(.24),u*.22,u*.31,'#272339')
    label(x,1.32,'cuidado')
   }
   for(const x of mice())icon('mouse',x,0,'',.6)
   icon('lamp',8,0,'paciencia')
  }
  if(s.room===2){icon('gate',9,0,hp?'cerrado':'abierto');rect(0,0,heat*5,2,'#de5629');for(let j=0;j<heat*5;j++)icon('fire',j,0);if(hp)icon('guard',6,0,'×'+hp,hp*.52)}
  if(s.room===3){
   if(hungFor)icon('picture',8,1.15,'cuadro',1.25)
   else{
    if(!s.art)icon('picture',picture,0,'cuadro')
    icon('nail',8,0,'clavo')
   }
  }
 }
 g.over=({c,box,X,Y,u,draw,line})=>{
  
  if(s.room===3&&s.art&&!hook){
   const x=X(s.x<5?6.9:3.1)
   box(x-2.7*u,Y(4.4),5.4*u,4.4*u,'#b27542')
   box(x-2.56*u,Y(4.26),5.12*u,4.12*u,'#422b28')
   box(x-2.38*u,Y(4.1),4.76*u,3.79*u,'#715044')
   for(let i=0;i<5;i++)line('#5a3d36',1.5,x-2.37*u,Y(.45+.74*i),x+2.37*u,Y(.45+.74*i))
   line('#bc8c63',u*.16,x-2.1*u,Y(.52),x+2.1*u,Y(3.95))
   line('#bc8c63',u*.16,x+2.1*u,Y(.52),x-2.1*u,Y(3.95))
  }
  if(hook||fall>0){
   c.save();c.translate(X(5),Y(hook?2:fall*4));c.rotate(hook?tilt:2-fall*2)
   box(-2*u,-1.5*u,4*u,3*u,'#ffbd53');box(-1.8*u,-1.3*u,3.6*u,2.6*u,'#5491a4')
   c.scale(u*.019,u*.019);draw('picture',s.t);c.restore()
  }
 }
 g.measure=()=>patience
 return g
}
