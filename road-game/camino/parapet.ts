import {scene} from './scene.ts'
import {clamp} from './route.ts'
export function parapetAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,main,near,gain,hit,win,emit}=g
 let ledge=0,chute=0,broken=0,chase=0,escaped=false
 let edge=0,redirect=false,charge=0,swing=0,lean=0,count=0,rubble=0,fall=0,safe=false,shoved=0,bumped=0
 s.x=5;s.sky='#759cbd'
 const lanes=[2,8,5],names=['izquierda','derecha','centro'],words=['uno','dos','tres']
 const rollerX=()=>1.2+3.3*chase
 const barrels=[2,4.2,6.4]
 g.logic=dt=>{
  chute-=dt;ledge-=dt;s.score='Muralla '+Math.min(100,Math.floor(s.a*4))+'%'
  if(s.a<7){
   const n=Math.floor(s.a/2)%3
   say(s.a<6?(redirect?'Rodillos desviados · ve a la derecha':s.a%2>=.6?'Rodillo · '+names[n]+' · Salta y pulsa Acción':'Prepárate para el rodillo'):'Refugio a la derecha')
   edge=s.x<1.5||s.x>8.5?edge+dt:0
   if(edge>.9){broken=s.x<2?1:2;emit('shatter','¡Cuidado!');g.note('¡Borde! Vuelve al centro');hit(5,'fall');edge=0}
   if(s.a<6&&near(5)&&s.y>.55&&s.action&&!redirect){redirect=true;chute=.9;gain(3);g.note('¡Desvío! +3')}
   if(s.a<6&&!redirect&&near(lanes[n])&&s.a%2>1.6&&!s.y&&s.inv<=0){
    hit(5);g.note('¡Rodillo! '+names[n])
   }
   if(s.a>6&&near(8)&&!safe){
    if(s.a<6.8){safe=true;gain(3);g.note('Seguro · +3')}
    else g.note('Refugio cerrado · Sigue')
   }
   if(s.a>6&&near(2)&&s.inv<=0){g.note('Peligro · ve a la derecha');hit(5)}
  }else if(s.a<14){
   say(s.a<9.6?'Cerca. Salta cuando llegue la grieta.':'Lejos. Carga con Acción o toma la cuerda a la izquierda.')
   s.x=clamp(s.x+(s.held?.1:1)*Math.sin(s.a*4)*dt*2,1,9)
   s.scale=s.held?.7:1
   if(s.a>9.55&&!escaped){
    chase+=dt
    if(shoved<barrels.length&&rollerX()>=barrels[shoved]){shoved++;emit('wood')}
    if(chase>=2.1){if(!s.y&&swing<=0){hit(5);g.note('¡Barriles! Salta o toma la cuerda')}escaped=true}
   }
   if(s.held)charge+=dt;else if(!s.tap)charge=0
   if(s.tap){if(charge>.5)s.v=12;charge=0}
   if(s.a>10&&s.a<11.7&&near(2)&&s.action&&swing<=0){swing=2.7;escaped=true;gain(2)}
   if(swing>0){swing-=dt;s.y=.28+2*Math.sin(Math.max(0,swing)*Math.PI/2.7);s.v=0;s.x=5+3*Math.cos(swing*Math.PI/2.7)}
   if((s.a>=9&&s.a<9.32||s.a>=11.7&&s.a<12.63)&&!s.y){s.a-=1.5;g.note('Grieta · salta antes');hit(5,'fall')}
  }else if(s.a<18){
   s.scale=1;swing=0;say('Equilibrio. Corrige la inclinación sin salir del centro.')
   if(ledge>0){
    s.x=clamp(s.x,4.1,5.9)
    s.y=-.74*Math.min(1,ledge/.22);s.v=0
   }else{
    lean+=dt*(s.axis*2+Math.sin(s.a*4))
    if(Math.abs(lean)>1){
     const result=g.damage(true)
     if(result==='ended')return
     if(result==='heart'||result==='immune'){ledge=.64;fall++;s.y=-.74}
     lean=0;s.a=Math.max(14,s.a-.65);s.x=5
     g.note('¡Al saliente! Equilibra el tablón');emit('bad')
    }
   }
  }else if(s.a<24){
   const n=Math.floor((s.a-18)/2)
   if(n>=count){emit('bell');say(words[n]+'. Pasa por '+names[n]+'.');count=n+1}
   if(s.a%2>1.95&&!near(lanes[n],1.5)){if(g.reject(words[n]))return;s.a-=1.4;g.note('Ve al arco '+words[n]);hit(5,'retry')}
  }else{
   say('¡Corre a la derecha! La muralla se derrumba.')
   bumped-=dt
   if(rubble<s.x+.78)rubble+=dt*2.4
   if(s.x<rubble&&bumped<=0){
    const result=g.damage()
    if(result==='ended')return
    bumped=.98
    if(result!=='heart')return
    s.x=Math.max(1,s.x-1);fall++;g.note('¡Derrumbe! Corre a la derecha');emit('bad')
   }
   if(s.x<rubble&&!s.y)s.y=-.24
   if(s.x>9){if(!fall)main.hints=(main.hints||0)+1;if(safe&&redirect)main.shield++;gain(4);win()}
  }
 }
 g.paint=({icon,rect,line,X,Y,label})=>{
  for(let i=0;i<8;i++)if(i*1.4>=Math.floor(rubble/1.4)*1.4&&!(s.a<7&&(broken===1&&!i||broken===2&&i===6)))rect(i*1.4,-1,1.35,1.1,'#656575')
  if(edge>.05&&s.a<7){label(s.x,1.4,'¡Cuidado!');line('#271421',4,X(s.x-.4),Y(0),X(s.x+.4),Y(-edge))}
  if(chute>0){icon('boulder',5,chute*3-1);label(5,3,'abajo ↓')}
  if(s.a<6){
   const n=Math.floor(s.a/2)%3
   if(!redirect){
    if(s.a%2>=.6)label(lanes[n],4,names[n])
    icon('boulder',lanes[n],3-Math.max(0,s.a%2-1)*3);icon('lever',5,0,'salta')
   }
  }
  else if(s.a<7){
   icon('door',2,0,'peligro');icon('door',8,0,s.a>=6.8?'cerrado':'seguro')
   for(const x of [2,8])rect(x-.5,Math.max(0,1-(s.a-6)*1.25),1,.2,'#dfa755')
  }
  else if(s.a<14){
   if(!escaped&&s.a>9.55){
    for(const x of barrels){
     const elapsed=Math.max(0,chase-(x-1.2)/3.3)
     icon('barrel',x+elapsed*2.6,Math.max(0,.26*Math.sin(elapsed*12)))
    }
    icon('boulder',rollerX(),.14)
   }
   if(swing>0)line('#edbb78',4,X(5),Y(5),X(s.x),Y(s.y+.9))
   line('#ff7848',8,X(6),Y(3),X(6+Math.sin(s.a*4)),Y(3.2))
   const d=s.a<9.6?9:11.7
   rect(0,d-s.a,10,d===9?.32:.93,'#221f33')
   if(s.a>10&&s.a<11.7)icon('chain',2,1,'cuerda')
   label(5,3,charge>.5?'¡Salta!':'viento');label(7.6,2.15,d===9?'cerca':'lejos')
  }
  else if(s.a<18){
   line('#633828',10,X(2),Y(lean),X(8),Y(-lean));label(5+lean,3+lean*.4,'equilibrio')
   if(ledge>0)rect(4,-.94,2,.2,'#b8a27b')
  }
  else if(s.a<24){for(let i=0;i<3;i++)icon('gate',lanes[i],Math.floor((s.a-18)/2)===i?Math.min(1.6,(2-s.a%2)*3):0,words[i])}
  else{
   rect(0,-2,Math.floor(rubble/1.4)*1.4,3,'#281d32')
   if(rubble>1.4)rect(0,-.51,Math.floor(rubble/1.4)*1.4,.19,'#62545b')
   label(6,2,'¡Corre!');icon('gate',9)
  }
 }
 g.measure=()=>count
 return g
}
