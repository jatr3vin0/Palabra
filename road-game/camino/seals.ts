import {scene} from './scene.ts'
import {clamp} from './route.ts'
export function sealsAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,main,gain,near,hit,win,next,emit}=g
 const seal=['fuego','hielo','viento'],broken=new Set<number>()
 const paid=new Set<number>()
 let active=-1,heal=0,time=0,drift=0,minion=false,health=3,streak=0,slide=0,stuns=0
 let shot=-1,blocked=false,curePause=0,intercept=0
 const dart=()=>10-Math.max(0,time%2-.36)*6.25
 const mob=()=>5+3*Math.cos(s.t*3)
 s.sky='#4a395b'
 g.logic=dt=>{
  curePause-=dt;intercept-=dt
  s.pace=s.room?0:heal<2&&s.axis<0?.52:1
  s.score=broken.size+'/3 sellos · Cura '+Math.floor(heal*50)+'% · '+health+' de premio'
  if(s.room){
   s.vx+=(s.axis*(heal<2&&s.axis<0?4.95:7.7)-s.vx)*Math.min(1,dt*10)
   s.x=clamp(s.x+s.vx*dt,.2,9.8)
   say(slide%2?'Derecha → Moneda':'← Izquierda · Moneda')
   if(s.a>1.15){if(near(slide%2?8:2,1.5)){gain(2);streak++;g.note('Moneda +2')}else g.note('Moneda perdida');slide++;s.a=0}
   if(slide===5){if(streak===5)main.shield=(main.shield||0)+1;if(!stuns)main.hints=(main.hints||0)+1;gain(health);win()}
   return
  }
  if(active>=0&&near(5)&&!s.axis&&!s.y&&curePause<=0)heal=Math.min(2,heal+dt)
  if(active<0){
   say(heal<2?'Elige un sello · Cura en el centro':'Elige un sello · Acción')
   if(s.action)for(let i=0;i<3;i++)if(!broken.has(i)&&near(2+3*i)){active=i;shot=-1;minion=!paid.has(i);drift=time=0;emit('wood')}
   return
  }
  const rage=broken.size===2,duration=rage?5:4
  time+=dt*(rage?1.35:1)*main.stats.enemySlow
  if(time>duration+2){time=0;shot=-1;minion=!paid.has(active);g.note('Se cerró el sello · Reintenta')}
  const target=2+active*3
  say(time>duration?'¡Ahora! Pulsa Acción sobre '+seal[active]+'.':(rage?'Furia · ':'')+seal[active]+(time%2<.65?' ¡Dardo!':' Salta o usa el escudo.'))
  if(time<duration){
   if(shot!==Math.floor(time/2)){
    shot=Math.floor(time/2);blocked=false;emit('hiss')
    emit('callout',(rage&&shot===0?'¡Furia! ':'')+(shot===0?seal[active]+'. ':'')+'¡Dardo!')
   }
   if(!blocked&&minion&&Math.abs(mob()-dart())<.29){blocked=true;intercept=.4;emit('wood')}
   if(active===1){drift=drift*Math.pow(.984,dt*120)+dt*s.axis*4;s.x+=dt*drift}
   if(active===2&&!s.held)s.x+=dt*Math.sin(s.t*3)*2.5
   s.x=clamp(s.x,.2,9.8)
   const dartContact=!blocked&&time%2>.36&&near(dart(),.42)
   if((dartContact||active===0&&near(3,.38))&&s.y<.7&&s.inv<=0){
    const guarded=main.shield>0
    hit(5)
    if(s.done)return
    s.inv=Math.max(s.inv,1.85)
    if(guarded)g.note('Escudo · Protegido')
    else{curePause=.45;health=Math.max(0,health-1);stuns++;g.note(dartContact?'¡Dardo! · −1 vida':'Fuego · −1 vida')}
   }
   if(s.action&&near(target)&&time>0&&s.inv<=0){if(!main.shield)stuns++;if(g.reject('Espera la señal'))return;hit(5,'retry');g.note('Espera la señal')}
   if(minion&&near(mob())&&s.y>.35&&s.v<0){minion=false;paid.add(active);health=Math.min(3,health+1);gain(2);g.note('Ayuda · Corazón')}
  }else if(near(target)&&s.action){
   broken.add(active);active=-1;gain(4);emit('bell')
   if(broken.size===3){next(5);s.vx=0}
  }
 }
 g.paint=({icon,rect,label,poly,X,Y,line})=>{
  if(s.room){
   poly('#614651',X(.8),Y(0),X(3),Y(4.2),X(7),Y(4.2),X(9.2),Y(0))
   for(let j=0;j<7;j++){
    const y=(j*.63+4.41-s.t*3.25%4.41)%4.41
    line('#a77371',2,X(1+y*.43),Y(y),X(9-y*.43),Y(y))
   }
   icon('coin',slide%2?8:2,4-s.a*3);label(5,4,'victoria');return
  }
  rect(4,0,2,3,'#eefac566')
  const kneel=active>=0&&time>=(broken.size===2?5:4);icon('apollyon',5,kneel?1.35:2.3,'Apolión',kneel?1.22:1.65)
  for(let j=0;j<3;j++)if(!broken.has(j))icon(['fire','ice','gust'][j],2+3*j,0,seal[j])
  if(kneel)label(2+active*3,2.8,'¡Ahora! · Acción')
  if(active>=0&&time<(broken.size===2?5:4)){
   if(minion){icon('sackMob',mob(),0,'ayuda');icon('heart',mob(),.8,'',.48)}
   if(intercept>0)icon('dust',mob(),.38,'',.7)
   if(time%2<.36){icon('star',9.65,.54,'',.7);label(8.3,2.85,'¡Dardo!')}
   else if(!blocked)icon(['fire','ice','gust'][active],dart(),.35,'',.51)
   if(active===2)for(let j=0;j<3;j++)icon('gust',3+j*2+Math.sin(s.t*3),.3,'',.6)
   if(active===0){rect(2.6,-.13,.8,.21,'#d05b34');icon('fire',3)}
   if(active===1)rect(0,-.2,10,.24,'#96efff')
  }
 }
 g.measure=()=>broken.size
 return Object.assign(g,{sealsState:()=>({active,heal,time,drift,minion,health,slide,streak,shot,blocked,mob:mob(),dart:dart()})})
}
