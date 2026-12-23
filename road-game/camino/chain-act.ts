import {scene} from './scene.ts'
export function chainAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,gain,main,near,next,note,hit,win}=g
 let bait=0,dust=0,tangled=false,traveler=1,chase=-3,gate=8,food=true,jam=false,tangle=0
 let snap=0,roar=false,toss=0,meatFrom=0,meatTo=1,closed=0
 const safe=()=>near(3,.95)||near(7.7,.95)
 const lions=[{x:4,t:0,dir:-1,position:4},{x:7,t:0,dir:1,position:7}]
 s.sky='#8a6046'
 g.logic=dt=>{
  snap-=dt;dust-=dt;bait-=dt;tangle-=dt
  s.score=s.room?'Puerta '+Math.ceil(gate)+' s':tangle>0?'Enredo':bait>0?'Carne '+Math.ceil(bait):'Leones'
  if(!s.room){
   say(tangle>0?'¡Cruza ahora!':bait>0?'Corre antes de que vuelvan':s.art?'Lanza la carne · Acción':s.t%4>3?'Rugido · Mantén Acción':'Toma carne · Acción o enreda las cadenas')
   if(s.action&&s.art){s.art='';meatFrom=s.x;meatTo=s.x<5?1.3:8.8;toss=.36}
   else if(s.action&&near(1)&&food){s.art='meat';food=false;g.emit('shatter','Carne');note('Carne')}
   if(toss>0){toss-=dt;if(toss<=0){bait=5;note('Carne · 5 s')}}
   s.pace=s.art?.64:1
   for(const [i,l] of lions.entries()){
    l.t-=dt
    if(l.t<=0&&near(l.x,2.2)&&bait<=0&&tangle<=0){
     l.t=2.8;l.dir=s.x<l.x?-1:1;g.emit('callout','¡Ataca! '+(i===0?'Izquierda':'Derecha'))
    }
    const aim=l.x+(l.t>2&&l.t<2.32?l.dir*Math.sin((l.t-2)*4):0)
    const target=bait>0?meatTo+i*.58:tangle>0?6-i:aim
    l.position+=Math.sign(target-l.position)*Math.min(Math.abs(target-l.position),dt*(bait>0?11:18))
    if(l.t>2&&l.t<2.32&&near(l.position,.7)&&!s.y&&bait<=0&&tangle<=0&&s.inv<=0){hit(1);note('¡Salta el zarpazo!')}
   }
   if(tangle<=0&&bait<=0&&lions.every(l=>l.t>0)){
    tangle=4.2
    if(!tangled){tangled=true;gain(5)}
    note('¡Enredo!')
   }
   if(s.t%4<3)roar=false;else if(!roar&&tangle<=0&&bait<=0){roar=true;g.emit('callout','¡Rugido!')}
   if(s.t%4>3.6&&!s.held&&tangle<=0&&bait<=0)s.x=Math.max(.2,s.x-5*dt)
   s.scale=s.held?.72:1
   if(s.x>(tangle>0?6:9)){snap=1.2;g.emit('shatter','¡Corre!');next();s.art='';s.pace=s.scale=1}
  }else{
   if(closed>0){
    closed-=dt
    if(closed<=0){gate=8;chase=-3;s.x=1;s.v=s.y=dust=0;traveler=1;jam=false}
    return
   }
   say(!s.art?(s.x>traveler?'← Viajero · Acción':'Viajero · Acción'):s.x<4.85?'Polvo · Acción en la marca':s.x<6.5?'Salta la roca':'¡A la puerta!')
   if(s.action){
    if(near(traveler)&&!s.art)s.art='neighbor'
    else if(near(4)){dust=2;note('Polvo · 2 s')}
    else if(s.art&&safe()){traveler=s.x;s.art='';note('Seguro · repele con Acción')}
    else if(s.art)note('Baja en seguro')
    else if(near(chase,1.5)){chase-=2;g.emit('shatter','¡Atrás!')}
    else note('Busca al viajero')
   }
   s.pace=s.art?.73:1;if(s.tap&&s.art&&s.y<=8*dt&&s.v>0)s.v=6
   if(dust<=0)chase+=dt*2.25*main.stats.enemySlow
   if(near(6,.42)&&!s.y&&s.inv<=0){hit(4);note('¡Salta la roca!')}
   if(chase>s.x&&dust<=0){hit(2);chase=-3;note('¡León! Usa el polvo')}
   gate-=dt
   if(!jam&&chase>8.02&&s.x>8.1){gate+=4;jam=true;note('¡Puerta trabada!');g.emit('wood')}
   if(gate<=0){gate=0;closed=.55;note('Se cerró la puerta · Reintenta');g.emit('bad');return}
   if(s.x>9&&s.art){if(tangled)main.shield=(main.shield||0)+1;if(jam)main.hints=(main.hints||0)+1;main.lives++;gain(5);win()}
  }
 }
 g.paint=({icon,oval,line,X,Y,u,label,rect,c})=>{
  if(!s.room){
   if(food){icon('crate',1);icon('meat',1,.7,'carne')}
   if(near(1,.72)||near(9.6,.35))label(s.x,2.2,'lejos')
   if(roar&&tangle<=0&&bait<=0)for(let j=1;j<4;j++)oval(X(5),Y(.7),u*j*(s.t%4-3),u*.2*j,'#ffa66866')
   if(toss>0){const p=1-toss/.36;icon('meat',meatFrom+(meatTo-meatFrom)*p,.65+Math.sin(p*Math.PI))}
   for(let j=0;j<2;j++){
    const l=lions[j],x=l.position
    oval(X(l.x),Y(0),2.2*u,.22*u,'#d9875777')
    c.save();c.strokeStyle='#a26e54';c.lineWidth=2;c.setLineDash([6,5])
    c.beginPath();c.ellipse(X(l.x),Y(0),2.2*u,.22*u,0,0,Math.PI*2);c.stroke();c.restore()
    line('#503a3b',4,X(j?9:2),Y(1),X(x),Y(.5))
    if(l.t>2&&tangle<=0){label(l.x,2.1,j?'derecha':'izquierda');oval(X(x),Y(.58),u*.73,u*.35,'#ff904676')}
    icon('lion',x,0,bait>0?'comiendo':tangle>0?'enredo':s.t%4>3?'rugido':l.t>2?j?'derecha':'izquierda':l.t>0?'enredado':'cerca')
   }
  }else{if(snap>0){icon('chain',1,snap);label(3,2,'¡Corre!')}
   for(const x of [3,7.7]){rect(x-.85,0,1.7,.12,'#58cead');if(near(x,.75))label(x,1.5,'seguro')}
   if(!s.art)icon('injured',traveler,0,'pie');icon('lion',chase);icon('dust',4,0,'polvo');if(dust<=0)icon('rock',6,0,'¡Salta!');else for(let i=0;i<5;i++)icon('dust',4+i*.7,0);icon('gate',9,Math.min(2,gate*.25));rect(8.2,Math.min(2,gate*.25),1.6,.3,'#473239')}
 }
 g.over=({box,w,h})=>{if(dust>0)box(0,h*.72,w,h*.11,'#e3bf933d')}
 g.measure=()=>tangled||s.room?2:lions.filter(l=>s.x>l.x).length
 return Object.assign(g,{chainState:()=>({lions,bait,tangle,chase,gate,closed,jam,dust,traveler})})
}
