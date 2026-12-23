import {scene} from './scene.ts'
export function timberAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,main,say,note,hit,next,gain,win}=g
 const planks=Array(10).fill(-1)
 let announced=false,reach=8,launch=4
 let low=false,depth=0,arc=0,star=0,bench=false,running=0,flight=false,vine=0,stone=0,sink=0,rain=0,slip=0
 const gull=()=>s.t%5
 s.sky='#638c9c';s.ground='#37677f'
 g.logic=dt=>{
  s.score=s.room===1?'Piedra '+(stone+1):s.room===2?'Salto final':low?'Abajo':'Arriba'
  if(!s.room){
   star-=dt
   say('Cruza por arriba de un salto o baja con Acción a los tablones caídos.')
   if(s.action&&s.x<2&&!low){low=true;note("Abajo · Salta la máscara")}
   if(!low){
    const i=Math.floor(s.x)
    if(i>=2&&!s.y&&planks[i]<0)planks[i]=s.t+(i%2?.34:.56)
    if(planks[i]>=0&&s.t>=planks[i]&&!s.y){low=true;note("¡Cedió! Salta la máscara")}
    if(s.x>3&&s.x<8&&s.y>.5&&near(3.7+arc*.65,.38)&&arc<3){gain();if(++arc===3){star=s.inv=5;note('Estrella');g.emit('effect')}}
   }else{
    depth=Math.min(.85,depth+dt*3.8)
    if(near(5+Math.sin(s.t),.6)&&!s.y){
     if(star>0){if(s.msg!=='Estrella te protege'){note('Estrella te protege');g.emit('effect')}}
     else hit(2)
    }
    s.pace=.62
   }
   Object.assign(s,{rise:-depth});if(s.x>9){Object.assign(s,{rise:0});next();s.pace=1}
  }else if(s.room===1){
   say('Mantén un ritmo rápido. Agáchate bajo la lluvia. Acción agarra la liana.')
   rain=s.a%6
   if(rain>3&&!s.held){
    slip+=(s.axis*1.2-slip)*dt*8
    s.x+=dt*slip
   }else slip=0
   if(gull()<3)announced=false;else if(!announced){announced=true;g.emit('callout','¡Viento!')}
   if(gull()>4&&s.y)s.x-=dt*1.7
   if(s.action&&near(4)&&vine<=0){launch=s.x;reach=7.55+.55*Math.cos(3*s.t);vine=1;note("¡Agárrate!")}
   if(vine>0){vine=Math.max(0,vine-dt);s.v=0;s.x=launch+(reach-launch)*(.5+.5*Math.cos(vine*Math.PI));s.y=1+Math.sin(vine*Math.PI)}
   const n=Math.floor(s.x/2)
   if(n!==stone){stone=n;sink=0}
   if(!s.y&&stone>0)sink+=dt
   if(!s.y&&sink>.95-.1*stone){s.x=Math.max(1,s.x-2);sink=0;note('¡Se hunde!')}
   if(s.x>9)next()
  }else{
   say('Descansa con Acción o sigue adelante. ¡Corre y salta al borde!')
   if(near(2)&&s.action&&!bench){bench=true;s.inv=Math.max(s.inv,1);main.lives++;note('Vida +1')}
   if(bench&&near(3+.6*Math.sin(s.t),.4)&&!s.y&&s.inv<=0){hit(1);note('¡Salta la máscara!')}
   running=s.axis>0?running+dt:0
   if(!s.y)flight=false
   if(s.tap&&s.v>=8-20*dt-.001&&s.y<=8*dt&&s.x>4&&s.x<5.6&&running>.45){s.v=12;flight=true}
   if(s.x>5.5&&s.x<8.5&&(!s.y||!flight)){if(g.damage(true)==='ended')return;s.x=1;s.y=s.v=0;flight=false;running=0;note("Corre y salta en la franja dorada");g.emit("bad")}
   if(s.x>9){if(!low)main.hints=(main.hints||0)+1;if(arc===3)main.shield++;gain(4);win()}
  }
 }
 g.paint=({icon,rect,label,line,oval,X,Y,u})=>{
  if(!s.room){
   for(let i=0;i<10;i++){
    const fell=planks[i]>=0&&planks[i]<=s.t
    rect(i,low||fell?.04*Math.sin(i+s.t*3)-.2:-.2,.95,.2,planks[i]>=0&&!fell?'#df8142':'#965032')
    if(low&&!fell)rect(i,.69,.95,.15,'#563725')
    if(fell&&!low)rect(i,-.18,.95,.19,'#37677f')
    if(fell&&!low){
     const falling=Math.min(1,(s.t-planks[i])/.28)
     rect(i,-.2-.86*falling+Math.sin(s.t*3+i)*.04*falling,.95,.2,'#965032')
    }
   }
   if(!low){label(3,3,'primero');label(6,3,'segundo');label(1,.85,'↓ abajo')}
   if(!low)for(let i=arc;i<3;i++)icon('coin',3.7+i*.65,1.1+.35*Math.sin(i*1.57))
   if(star>0)for(let i=0;i<4;i++){
    const angle=s.t*5+i*Math.PI*.5
    const x=s.x+.58*Math.cos(angle),y=s.y+.65+.54*Math.sin(angle)
    oval(X(x),Y(y),u*.065,u*.065,'#ffe680')
   }
   label(2,2,low?'Abajo':'Corre');label(7,2,low?'Salta':'Arriba');if(low)icon('mask',5+Math.sin(s.t))
  }else if(s.room===1){
   for(let i=0;i<5;i++)icon('rock',1+2*i,i===stone?-.72*Math.min(1,sink/(.95-.1*i)):0,i===stone&&i>0?'hunde':'')
   icon('dove',gull()*2,3,gull()>3?'¡viento!':'');const vx=vine>0?s.x:4+.45*Math.cos(s.t*3);line('#87c462',5,X(5),Y(4),X(vx),Y(vine>0?s.y+.7:1));icon('chain',vx,vine?s.y:1,'balancea')
   if(rain>2)icon('cloud',7,3,'lluvia')
   if(rain>3)for(let i=0;i<12;i++)rect(i*.81,3-(s.t*4+i*.87)%3,.04,.32,'#91dbfa')
   if(sink>.2)for(let i=0;i<3;i++)rect(stone*2+.4+i*.27,(s.t+i*.3)%1,.11,.11,'#c5f5ff')
  }else{rect(0,-.4,5.5,.4,'#694337');rect(8.5,-.4,2,.4,'#694337');rect(4,-.12,1.5,.12,'#ffd144');icon('stool',2,0,bench?'Vida +1':'descansa');if(bench)icon('mask',3+.6*Math.sin(s.t));label(5,2,running>.45?'¡Salta!':'¡Corre y salta!');icon('flag',9)}
 }
 g.measure=()=>s.room+Number(flight)
 return Object.assign(g,{timberState:()=>({stone,sink,limit:.95-.1*stone,rain,slip,reach,vine,low,depth,arc,star,bench})})
}
