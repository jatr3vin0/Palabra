import {scene} from './scene.ts'
import {clamp} from './route.ts'
export function graceAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,say,near,next,gain,note,win}=g
 const hill=(x:number)=>clamp((x-3)*.24,0,.95)
 let secretX=4,open=0,claimed=false
 let burden=true,hold=0,momentum=0,mob=5,hidden=false,heart=false,hearts=3,roll=0,lines=0,caught=-1,rock=10,payout=0
 s.pace=0;s.art='sack';s.sky='#778caa'
 const onLedge=()=>!s.room&&!burden&&s.x>=1.12&&s.x<=2.9
 const ordinaryJump=g.jump
 g.jump=()=>{
  if(onLedge()&&s.y===2){s.tap=true;s.v=11;g.emit('jump')}
  else ordinaryJump()
 }
 g.logic=dt=>{
  if(!s.room){
   s.score=burden?'Pesado · '+hold.toFixed(1):'Libre · '+hearts+' corazones'
   momentum+=(s.axis*(burden?3.1:5)-momentum)*dt*(burden?4:15)
   s.x=clamp(s.x+(momentum-(burden&&s.x>3&&s.x<7?.75:0))*dt,.25,9.8)
   if(burden&&s.x>8.8){s.x=8.8;momentum=0;note('Pesado · espera en la luz')}
   Object.assign(s,{rise:hill(s.x)})
   open-=dt
   if(hidden&&!claimed&&open<=0&&near(secretX,.8)&&s.action){claimed=true;gain(4);main.hints=(main.hints||0)+1;note('Gruta · pista y oro')}
   if(s.tap&&s.y<.16&&s.v>0)s.v=burden?5.6:11
   if(onLedge()&&s.v<=0&&s.y<=2&&s.y>1.78){s.y=2;s.v=0}
   mob=clamp(mob+Math.sign(s.x-mob)*dt*(burden?.75:-1.2),1,6)
   if(near(mob,.35)&&!s.y&&burden&&s.inv<=0){
    const result=g.damage()
    if(result==='ended')return
    if(result==='heart'){hearts=Math.max(0,hearts-1);momentum=-2;note('¡Salta!')}
   }
   if(near(mob,.7)&&s.v<0&&s.y>.25&&s.y<.66){
    if(burden&&!hidden){hidden=true;open=.32;secretX=s.x;g.emit('shatter','¡Suelo roto!');gain(5);note('Gruta · Acción para entrar')}
    if(!burden){g.emit('jump');note(hidden?'¡Rebote!':'Ligero · el suelo aguanta')}
    s.v=burden?6:12;mob=5
   }
   if(burden){
    say(near(8,1.35)?'Espera en la luz · Mantén Acción':'Sube a la luz de la Cruz →')
    rock-=dt*3;if(rock<4)rock=10
    if(near(8,1.35)){
     s.x+=Math.sin(s.t*4)*dt*(s.held?.1:2)
     if(near(rock,.32)&&!s.held&&!s.y){s.x-=dt*5;if(s.ttl<=0)note('Resiste · Mantén Acción')}
     hold=s.held&&!s.axis&&!s.y&&Math.abs(momentum)<.3?hold+dt:0
    }else hold=0
    if(hold>=3){burden=false;roll=9.8;s.art='';s.sky='#8ccacf';note('¡Libre!');g.emit('bell')}
   }else{
    say(roll>0?'Salta la carga':heart?'Salta a la salida →':'← Gracia opcional · Salida →')
    if(roll>0){roll-=dt*3.3;if(near(roll,.65)&&!s.y&&s.inv<=0){const result=g.damage()
     if(result==='ended')return
     if(result==='heart'){hearts=Math.max(0,hearts-1);note('¡Cuidado! La carga');g.emit('bad')}}}
    if(near(2)&&s.y>2&&!heart){heart=true;g.emit('shatter','Gracia');hearts++;gain(3);note('Gracia +1')}
    if(roll<=0&&s.x>9&&s.y>1.9){Object.assign(s,{rise:0});next(5);s.vx=0}
   }
  }else{
   if(payout>0){
    payout+=dt;s.score='Corazones · +'+hearts*2
    if(payout>=.85)win()
    return
   }
   const i=Math.floor(s.a/1.3)
   s.vx+=(s.axis*7.8-s.vx)*Math.min(1,dt*9)
   s.x=clamp(s.x+s.vx*dt,.25,9.8)
   Object.assign(s,{rise:-Math.min(1.65,s.a*.28)})
   s.score='Luz '+Math.ceil(10-s.a)
   say(i>=5?'Entra en la luz del centro.':i%2?'Derecha':'Izquierda')
   if(i<5&&near(i%2?8:2)&&i!==caught){caught=i;gain(2);lines++}
   if(s.a>6.5&&near(5,(10-s.a)*.6)){
    if(lines===5)main.shield++
    if(hearts===4)main.hints=(main.hints||0)+1
    payout=dt;note('Corazones · +'+hearts*2);gain(hearts*2)
   }else if(s.a>10){s.a=6.51;hearts=Math.max(0,hearts-1);note('Entra en el centro');g.emit('bad')}
  }
 }
 g.paint=({rect,icon,oval,X,Y,u,label,poly,line})=>{
  if(!s.room){
   const dy=(x:number)=>hill(x)-hill(s.x)
   const top=Array.from({length:81},(_,i)=>[X(i*.2-3),Y(dy(i*.2-3))]).flat();poly('#815441',...top,X(13),Y(-8),X(-3),Y(-8));line('#3f7d2a',u*.2,...top);line('#8ccb4a',u*.09,...top)
   rect(1.1,2+dy(2),1.8,.22,'#c09358');rect(8.9,1.9+dy(9),1.1,.22,'#c09358')
   label(9,3+dy(9),burden?'pesado':'libre')
   oval(X(8),Y(1+dy(8)),u*1.45,u*3,'#fff7b888')
   rect(7.86,dy(8),.28,4,'#753e2d');rect(6.9,2.65+dy(8),2.2,.28,'#753e2d')
   icon('mask',mob,dy(mob));if(!heart){icon('stone',2,2.23+dy(2),'gracia');if(!burden)icon('heart',2,2.8+dy(2),'',.6)}
   if(hidden&&!claimed)icon(open>0?'dust':'well',secretX,dy(secretX),'gruta');else if(!hidden)rect(3,dy(3),1,.08,'#f8b671')
   if(burden)icon('rock',rock,dy(rock))
   else if(roll>0){icon('sack',roll,dy(roll),'carga');icon('dust',roll+.57,dy(roll+.57),'',.56)}
   if(!burden&&!heart)label(3,3.7,'← libre · 20 m');label(8,4.2+dy(8),burden?Math.floor(hold/3*100)+' %':'libre');if(!burden)icon('gate',9.5,2)
  }else{
   poly('#7e797c',X(0),Y(0),X(2),Y(4.2),X(8),Y(4.2),X(10),Y(0))
   poly('#a49b98',X(1),Y(0),X(2.65),Y(4.2),X(7.35),Y(4.2),X(9),Y(0))
   for(let i=0;i<7;i++){
    const y=(i*.64-s.a*2.6%4.48+4.48)%4.48
    line('#d5c7ac',2,X(1.1+y*.36),Y(y),X(8.9-y*.36),Y(y))
   }
   for(let j=Math.floor(s.a/1.3);j<5;j++)if(j!==caught)for(let k=0;k<2;k++)icon('coin',j%2?8:2,(j+1)*1.3-s.a+k*.48,'',.65)
   const lane=Math.floor(s.a/1.3)
   if(lane<5)label(lane%2?8:2,2.4,lane%2?'derecha':'izquierda')
   const width=(10-s.a)*1.2;rect(5-width/2,0,width,4,'#fff6bd99')
  }
 }
 g.measure=()=>lines
 return Object.assign(g,{crossState:()=>({burden,hold,hearts,mob,hidden,roll,momentum})})
}
