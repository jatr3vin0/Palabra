import {scene} from './scene.ts'
export function dustAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,hit,note,gain,next,win,main}=g
 s.sky='#907565'
 let arc=0,beam=false,shot=-1,root=false,spin=0,splash=0,splashX=0,fall=0,fallX=0
 const height=(i:number)=>2.6+.32*Math.sin(i*Math.PI/4)
 let dust=0,barrel=3,vel=0,swept=false,enemy=8,clear=0,hold=0,letters=0,smoke=15,wick=false,clean=true,heavy=false
 g.logic=dt=>{
  s.score='Polvo '+Math.floor(dust*100)+'%'
  if(s.room===0){
   say(s.x>8&&(!swept||barrel<6)?(!swept?'Vuelve al polvo · Acción':'Vuelve y empuja el barril'):s.art==='jug'?'Lanza agua · Acción':!swept?'Barre el polvo · Acción':barrel<6?'Empuja el barril':'Sal por la derecha')
   clear-=dt;spin-=dt;splash-=dt
   if(shot>=0){
    shot+=dt*9
    if(shot>=enemy-.4){splashX=enemy;splash=.65;shot=-1;clear=5;enemy=9;g.emit('effect');note('¡Agua!')}
   }
   if(near(2,.42)&&!s.art)say('Mantén Acción · tira del agua')
   if(near(.6,.3)&&!root)say('Mantén Acción · saca la raíz')
   if(near(1)||near(5)&&swept)dust=0
   else if(clear<=0&&barrel<6)dust+=dt*.19
   if(dust>=1){
    const result=g.damage()
    if(result==='ended')return
    dust=.15
    if(result==='heart'){s.x=Math.max(.3,s.x-2.4);clean=false;g.emit('bad');note('¡Achís!')}
   }
   if(near(.6,.32)&&!root&&s.held){hold+=dt;if(hold>.45){root=true;dust=0;gain(2);note('Raíz · +2');hold=0}}
   else if(near(2,.55)&&s.held){hold+=dt;if(hold>.45&&s.art!=='jug'){s.art='jug';note('Agua')}}
   else hold=0
   if(s.action){
    if(near(5)&&!swept){spin=.55;swept=true;gain();note('Aire')}
    else if(s.art){if(s.art==='jug'){shot=s.x;hold=-1} s.art=''}
    else if(near(2))note('Mantén Acción para sacar agua')
    else if(near(barrel))heavy=!heavy
   }
   if(s.x>=barrel-.57&&s.x<barrel&&s.axis>0&&!s.y&&barrel<6){vel=heavy?2:5;s.x=Math.min(s.x,barrel-.45)}
   vel=Math.max(0,vel-dt*3)
   const openVent=barrel<6
   barrel=Math.min(6.3,barrel+vel*dt)
   if(openVent&&barrel>=6){g.emit('wood');note('Rejilla tapada')}
   if(clear<=0){
    enemy+=Math.sign(s.x-enemy)*dt*1.15*main.stats.enemySlow
    if(Math.abs(enemy-barrel)<.55&&vel>0){clear=4;gain(3);g.emit('shatter');note('¡Barril! +3')}
    if(clear<=0&&near(enemy,.45)&&!s.y&&s.inv<=0){note('¡Polvo! Usa agua');hit(2)}
   }
   if((near(barrel,.58)||clear<=0&&near(enemy,.5))&&s.y>.35&&s.y<.9&&s.v<0){s.v=11;g.emit('jump')}
   beam=s.x>=3&&s.x<=8&&s.y>=2.04&&s.y<=2.46&&s.v<=0
   if(beam){s.y=2.4;s.v=0;say('Recoge SUBE →')}
   if(s.y>=2.3&&arc<4&&near(3.5+arc*1.3,.57)){arc++;gain(2);note('SUBE'.slice(0,arc));if(arc===4)main.shield++}
   if(s.x>8.8&&swept&&barrel>=6){next();s.art='';s.pace=1}
  }else{
   s.pace=s.held?.54:1
   s.scale=s.held?.7:1;const wind=1.5*Math.sin(s.t*3)
   fall-=dt
   if(s.x>2&&s.x<8&&!s.held){
    s.x+=dt*wind
    if(Math.abs(wind)>1.46&&!s.y){
     const result=g.damage(true)
     if(result==='ended')return
     if(result==='heart'){
      fall=.55;fallX=s.x;s.x=s.room===1?1:8.5;clean=false
      g.emit('bad');note('¡Agáchate! El viento te tiró')
     }
    }
   }
   if(s.room===1){
    say(wick?'Mantén Acción y camina →':s.x>1.85?'Vuelve al fuego ←':'Enciende la vela · Acción')
    if(near(1)&&s.action&&!wick){wick=true;s.art='candle';g.emit('good');note('Vela encendida')}
    if(wick&&!s.held&&s.axis&&!s.action){wick=false;s.art='';note('Se apagó la vela · Vuelve al fuego')}
    if(wick&&near(9)){next(9);s.art='';gain(3)}
   }else{
    say(letters===3?'Sal por la izquierda':(s.x<7-2*letters?'→':'←')+' Salta a la '+ 'SAL'[letters]+' · Mantén Acción')
    s.score='SAL'.slice(0,letters)+'   '+Math.ceil(smoke)+' s'
    smoke-=dt
    if(near(7-2*letters,.55)&&s.y>.8&&letters<3){letters++;gain()}
    if(smoke<=0){if(g.damage()==='ended')return;smoke=15;s.x=9;s.y=s.v=0;clean=false;s.coins-=letters;letters=0;note('¡Humo! Intenta SAL otra vez');g.emit('bad')}
    if(s.x<1&&letters===3){if(clean)main.hints=(main.hints||0)+1;main.shield++;win()}
   }
  }
 }
 g.paint=({icon,rect,label,X,Y,u,oval})=>{
  if(!s.room){
   rect(3,2.2,5,.2,'#ce8f54')
   for(let i=arc;i<4;i++)icon('coin',3.5+i*1.3,height(i),'SUBE'[i],.65)
   if(!root){icon('dust',.55);icon('carrot',.55,.2,'',.65);rect(.28,.8,.5,.09,'#ff9b32')}
   icon('fan',1.22,0,'aire',.6);icon('dust',2);icon('sprout',2,0,'tira');rect(1.7,.8,.6,.1,'#42ddff')
   if(shot>=0)icon('jug',shot,1)
   if(splash>0)for(let i=0;i<7;i++){
    const spread=1.25-splash
    oval(X(splashX+spread*Math.cos(i*2.4)),Y(.35+spread*Math.abs(Math.sin(i*2.4))),u*.08,u*.16,'#67ddff')
   }
   if(spin>0)for(let i=0;i<6;i++)icon('dust',5+Math.cos(i+spin*12),.6+Math.sin(i+spin*12)*.4,'',.45)
   icon(barrel<6?'fan':'switch',6.3,0,barrel<6?'':'tapada',.7)
   icon('barrel',barrel,0,heavy?'lleno':'vacío')
   icon(swept?'switch':'dust',5,0,swept?'aire':'barre')
   if(clear<=0){
    for(let i=0;i<3;i++){
     const wobble=Math.cos(i+s.t*12)*.16
     const width=.19+i*.115
     icon('dust',enemy+wobble,.19+.35*i,'',.45+i*.25)
     oval(X(enemy+wobble),Y(.32+.35*i),u*width,u*.055,i%2?'#8b6249':'#cfab80')
    }
    for(const side of [-1,1])oval(X(enemy+side*.1),Y(.93),u*.04,u*.065,'#ffdb68')
   }
   icon('door',9)
  }else{
   rect(2,-2,6,2,'#372939');rect(2,-.2,6,.2,'#bc7854')
   for(let i=0;i<4;i++){icon('fan',2.7+i*1.5,-1.25);icon('dust',2.7+i*1.5+.26*Math.sin(s.t*3),-.55,'',.6)}
   if(fall>0)icon('dust',fallX,fall-.85,'',1+(.55-fall))
   label(2.55,-.8,'agáchate')
   if(s.room===2)for(let i=0;i<9-smoke*.55;i++)icon('fire',9.7-i,-.25)
   if(s.room===1){icon('fire',1);icon('candle',9)}else icon('door',1,0,letters===3?'salida':'SAL')
   if(s.room===2)for(let i=letters;i<3;i++)icon('coin',7-2*i,1,'SAL'[i])
  }
 }
 g.over=({box,w,h,label})=>{
  if(!s.room&&barrel<6){
   // the dust drifts in and out like a breath; it hides, it never blinds
   const gust=Math.max(0,Math.min(1,(Math.sin(s.t*2)-.1)/.8)),veil=gust*gust*(3-2*gust)*.62
   if(veil>.02)box(0,0,w,h,'#ffefdf'+Math.round(veil*255).toString(16).padStart(2,'0'))
  }
  if(s.room===2)box(w*smoke/15,0,w,h,'#4c364659')
 }
 g.measure=()=>letters
 return g
}
