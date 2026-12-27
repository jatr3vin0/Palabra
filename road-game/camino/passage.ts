import {tips,trails} from './trails.ts'
import {clamp} from './route.ts'
import {ink,world,headroom,painter} from './art.ts'
import {resolveHeartHit} from './armor.ts'
import {robe,stride} from './costume.ts'
export function passage(main:any,signal:(kind:string,data?:any)=>void,finish:()=>void){
 const trail=trails[main.level],index=main.trailStep||0,k=trail.steps[index];
 const has=(...keys:string[])=>keys.includes(k);
 const gap=has('slide','pipe','glide','lift','vine','hook','ice');
 const slope=(x:number)=>k==='slide'?clamp((6-x)*.8,0,3.6):k==='glide'&&x<4.5?4:0;
 const floor=(x:number)=>gap&&x>(k==='slide'?6:4.5)&&x<10.8||k==='cart'&&(Math.abs(x-6)<.83||Math.abs(x-11)<.83)?-4:slope(x);
 const s={coins:0,x:1.5,y:slope(1.5),v:0,t:0,p:0,box:4,hit:0,held:false,grab:false,jumps:0,ground:true,run:0,boost:0,shot:0,won:0,fail:0,wall:0,frost:0,ride:false,charge:0,alpha:1,body:1,slam:false,launch:0,ledge:false,push:0};
 const reset={...s},variant=.48*Math.sin(main.level*2+index);
 const swing=()=>7.5+4*Math.sin(1.86*s.t);
 const altitude=()=>2.2+.8*Math.sin(s.t*2);
 const mob=()=>s.frost||7.5+Math.sin(1.5*s.t)*.8;
 const dragon=()=>8+Math.sin(s.t*1.8)*2;
 const hop=()=>Math.max(0,Math.sin(3*s.t))*1.08;
 const rings=[[4,2],[8,4+variant],[12,2]];
 let refusedRide=false
 function miss(reason:string,fall=false){
  const result=resolveHeartHit(main,signal,fall)
  if(result==='ended')return
  if(result==='heart')signal('impact',reason+' · Vuelve al inicio')
  s.fail=.48
 }
 function get(){s.p++;signal('coin')}
 function win(){
  if(s.won)return;
  s.won=.72;signal('gem');
  const n=k==='chest'?9:k==='rescue'?6:3;
  if(has('heart','life','shop'))main.lives++;
  if(k==='shop')main.spent=(main.spent||0)+3;
  if(k==='forge'){main.edge=true;main.shield=(main.shield||0)+1}
  if(k==='boss')main.royal=true;
  if(k==='exit')main.hints++;
  if(Math.floor((main.coins+n)/30)>Math.floor(main.coins/30))main.lives++;
  main.bonusCoins=0;main.coins+=n;main.trailStep=index+1
 }
 function jump(){
  if(main.done||s.won||s.fail)return;
  if(k==='swim'){s.v=5.3;return}
  if(s.grab&&k==='pole')return;
  if(s.grab){s.grab=false;s.launch=.43;s.v=9;s.ground=false;s.jumps=1;return}
  if(k==='wall'&&s.y>0&&(s.x<5.55||s.x>8.45)){
   s.wall=s.x<7?.5:-.5;s.v=10.7;s.jumps=1;return
  }
  if(s.jumps>=(has('double','exit','lock')?2:1))return;
  s.jumps++;s.ground=false;s.slam=false;s.v=k==='charge'&&s.charge>.9?17:10.6;signal('jump')
 }
 function down(){
  if(main.done||s.fail||s.won)return;
  const near=(x:number,r=1.24)=>Math.abs(s.x-x)<r;
  switch(k){
   case 'chest':case 'shop':
    if(near(7)){
     if(k==='shop'&&main.coins-(main.spent||0)<3)signal('contact','Te faltan monedas')
     else win()
    }
    break;
   case 'forge':
    if(!s.p&&near(4))get()
    else if(near(10,2)){if(s.p)win();else signal('contact','Recoge el mineral primero')}
    break;
   case 'hidden':if(near(8))win();break;
   case 'exit':if(near(11)){if(s.y>3.1)win();else signal('contact','Salta hasta la salida alta')}break;
   case 'key':case 'lock':
    if(near(12)){
     if(s.p||k==='lock'&&main.royal){if(k==='lock')main.royal=false;win()}
     else signal('contact','Cerrado · Busca la llave')
    }
    break;
   case 'torch':case 'lever':case 'rescue':
    if(near(s.p?11:4)){get();if(s.p===2)win()}
    else if(!s.p&&near(11))signal('contact',k==='torch'?'Enciende la antorcha primero':k==='lever'?'Tira de la primera palanca':'Habla antes con el guardia')
    break;
   case 'rock':case 'bomb':
    if(near(10,2.55)){
     if(s.p){s.shot=s.x;signal('wood')}
     else signal('contact','Recoge la carga antes de lanzar')
    }
    break;
   case 'horse':case 'cart':if(near(3))s.ride=true;break;
   case 'pipe':case 'warp':if(near(3.5)){s.x=12;win()}break;
   case 'hook':if(near(3.7)){s.grab=true;s.t=Math.PI*1.5/1.86}break;
   case 'vine':if(near(swing(),1.55)&&s.x<5)s.grab=true;break;
   case 'ice':if(near(3.7)&&!s.frost){s.frost=mob();signal('good')}break;
   case 'drain':if(near(3)&&!s.p)get();break;
   case 'toss':
    if(!s.p&&near(4+Math.sin(s.t)))get()
    else if(s.p&&s.x<11)s.shot=s.x
    else if(near(11,2))signal('contact',s.p?'Lanza desde antes de la marca':'Recoge el proyectil primero')
    break;
   case 'root':case 'bean':if(near(7,1.1))signal('contact',k==='root'?'Mantén Acción para arrancar':'Mantén Acción para subir');break;
   case 'block':case 'statue':if(near(s.box))signal('contact','Camina contra el bloque para empujarlo');break;
   case 'stamp':if(s.y>.4){s.slam=true;s.v=-17}else if(near(s.p?11:4))signal('contact','Salta antes de pisar la placa');break
  }
 }
 function step(dt:number,axis:number,hold:boolean){
  if(main.done)return
  if(s.won){s.won-=dt;if(s.won<=0)finish();return}
  if(s.fail){s.fail-=dt;if(s.fail<=0)Object.assign(s,reset);return}
  s.t+=dt;s.held=hold;s.push=axis;
  let v=axis*5.6;
  const near=(x:number,r=.8)=>Math.abs(s.x-x)<r;
  const prev=s.y,old=s.x;
  if(k==='wall'&&s.wall){v=Math.sign(s.wall)*7;s.wall=Math.sign(s.wall)*Math.max(0,Math.abs(s.wall)-dt)}
  if(s.launch>0){s.launch-=dt;v=7}
  if(k==='charge')s.charge=hold?Math.min(1,s.charge+dt):0;
  if(k==='root')s.charge=hold&&near(7,1.1)?s.charge+dt:0;
  if(k==='root'&&s.charge>.72)return win();
  if(k==='bean'&&hold&&near(7,1.1)){s.y+=dt*3.8;s.v=0;if(s.y>5.5)win();return}
  if(k==='pole'&&(s.grab||near(8)&&hold&&s.y>1.4)){
   s.x=8;s.grab=true;s.v=0
   if(hold)s.y=Math.max(0,s.y-dt*3)
   if(!s.y)win()
   return
  }
  if(k==='slide'&&hold&&s.ground&&s.x<6)s.boost=1;
  if(s.boost>0){v=9;s.boost-=dt}
  if(s.ride)v=5.25;
  if(k==='glide'&&hold&&s.v<0)s.v=Math.max(-1.6,s.v);
  if(k==='cloak')s.alpha=hold?.25:1;
  if(k==='shrink')s.body=hold?.34:1;
  s.x=clamp(s.x+v*dt,.45,14.55);
  if(k==='wall'){
   s.x=clamp(s.x,5,9);if(s.y>6.2)return win()
  }
  if(s.grab){s.x=swing();s.y=2.8-Math.sqrt(20-(s.x-7.5)**2)*.5;return}
  if(k==='swim')s.v=clamp(s.v-(hold?14:4)*dt,-3.6,5.3);
  else if(k==='tail'&&hold)s.v=clamp(s.v+dt*41,-2,5.6);
  else s.v-=dt*23;
  s.y+=s.v*dt;
  if(has('tail','swim')&&s.y>=6){s.y=6;s.v=0}
  let ground=floor(s.x);
  const ledge=k==='lift'?swing():mob();
  if((k==='lift'||s.frost)&&Math.abs(s.x-ledge)<1.4&&prev>=1.299&&s.v<0){
   ground=1.3;
   if(k==='lift'&&s.ledge)s.x+=swing()-(7.5+4*Math.sin(1.86*(s.t-dt)));
   if(s.y<=1.3){s.p=1;s.ledge=true}
  }else s.ledge=false;
  if(k==='slide'&&s.ground&&s.x<=6)s.y=ground;
  s.ground=s.y<=ground&&s.v<=0;
  if(s.ground){s.v=0;s.y=ground;s.jumps=0}
  if(s.y<-.5)return miss('Caída',true);
  if(has('horse','cart')&&!s.ride){
   if(s.x>4&&!refusedRide){refusedRide=true;signal('contact','Monta con Acción para continuar')}
   if(s.x<3.4)refusedRide=false
   s.x=Math.min(4,s.x)
  }
  if(has('race','roll')&&s.x>2)s.run+=dt*main.stats.enemySlow;
  if(k==='roll'&&s.run*4.95-1>s.x)return miss('Te alcanzó la roca');
  if(k==='race'&&s.run*4.68+2>13.7)return miss('Perdiste la carrera');
  if((has('race','roll')&&near(7+variant,.51)||k==='horse'&&(near(6,.45)||near(11,.45)))&&s.y<1.1)return miss('Barrera · Salta');
  if(has('race','roll','cart','horse','cloak','shrink','giant')&&s.x>13.55)return win();
  if(k==='cloak'&&!hold&&(near(6,1.35)||near(11,1.35)))return miss('El guardia te vio · Usa el manto');
  if(k==='shrink'&&!hold&&(near(6,1.4)||near(10,1.4)))return miss('Paso estrecho · Encógete');
  if(has('slide','lift','hook','vine','glide')&&s.x>=10.8&&s.ground&&(k!=='lift'||s.p))return win();
  if(k==='ice'&&s.p&&near(10.2,1)&&s.y>3.05)return win();
  if(has('block','statue')&&old<=s.box-.79&&s.x>=s.box-.8&&s.y<1.1){
   s.box=s.x+.8;if(s.box>=11)return win()
  }
  if(k==='giant'&&s.x>3)s.body=2.15;
  if(k==='giant'&&s.p<3&&s.x>5+3*s.p){get();s.hit=s.t+.3}
  if(gap)for(let i=0;i<6;i++){
   if(!(s.coins&(1<<i))&&Math.hypot(s.x-5-i,s.y-.3-2*Math.sin(i*.61))<.84){
    s.coins|=1<<i;
    if(!((main.bonusCoins??0)&(1<<i))){
     main.bonusCoins=(main.bonusCoins??0)|(1<<i);
     main.coins++;if(main.coins%30===0)main.lives++;
     signal('coin')
    }
   }
  }
  if(has('bomb','rock','toss')&&s.shot){s.shot+=dt*12;if(s.shot>=(k==='toss'?11:10))return win()}
  if(has('bomb','rock','key','lock')&&!s.p&&near(4)&&s.y>=(k==='lock'?3.3:0))get();
  if(k==='drain'&&s.p){s.charge+=dt;if(s.charge>1.4&&near(11)&&s.ground)return win()}
  if(has('brick','question')&&near(k==='question'?7:s.p?10:5)&&s.v>0&&s.y>1.52){
   get();s.v=-3;if(k==='question'||s.p===2)return win()
  }
  if(has('double','charge','life','heart')&&near(8)&&s.y>(k==='double'?3.85:k==='charge'?5:1.45))return win();
  if(has('spell','swim','tail')){
   const [x,y]=rings[s.p];if(near(x,.97)&&Math.abs(s.y+.75-(k==='spell'?[.75,2.75,.75][s.p]:y))<1){
    get();if(s.p===3)return win()
   }
  }
  if(k==='spring'){
   if(near(6)&&prev>.85&&s.y<=.85){s.v=17;s.y=.85;s.p=1;signal('jump')}
   if(s.p&&near(9,1.1)&&s.y>4.65)return win()
  }
  if(k==='stamp'&&s.slam&&s.ground){s.slam=false;if(near(s.p?11:4,1.1)){get();if(s.p===2)return win()}}
  if(has('stomp','boss')){
   const x=k==='boss'?dragon():(s.p?9:5)+Math.sin(s.t)*.7,y=k==='boss'?hop()+1.16:.89;
   if(near(x,.89)&&s.y<=y&&s.t>s.hit){
    if(prev>=y-.07&&s.v<0){get();s.v=10;s.y=y;s.hit=s.t+.34;if(s.p===(k==='boss'?3:2))return win()}
    else return miss('Enemigo · Salta encima')
   }
  }
 }
 return {s,k,index,trail,step,down,jump,variant,mob,swing,altitude,rings,dragon,hop,tip:k==='lock'&&main.royal?'Abre el portón con la llave del dragón.':tips[k]}
}

export function drawPassage(c:CanvasRenderingContext2D,g:ReturnType<typeof passage>,main:any,W:number,H:number){
 const {k,s,variant}=g,{box,line,poly,text,oval,star,at,draw}=ink(c),t=s.t;
 const scale=H>W?W/12:Math.min(W/14,H/9.4),cream='#fff1bc',gold='#ffc352',red='#bb493d',blue='#61ddd5',inked='#23243d';
 const has=(...keys:string[])=>keys.includes(k);
 const bg=['#215c64','#503962','#34426a','#2d5448','#68414d','#8d4444','#594127','#126777'][Math.floor(main.level/5)];
 c.save();box(0,0,W,H,inked);const land=!!painter?.back(c,W,H,main.level,main.room||0,s.x*scale*.3,0);c.translate(W>16*scale?(W-16*scale)/2:Math.min(0,Math.max(W-16*scale,W*.5-s.x*scale)),Math.max(H*.82,s.y*scale+headroom(W,H,scale,.015*s.body)));c.scale(scale,scale);
 if(!land)box(0,-9.5,16,10,bg);
 const zone=Math.floor(main.level/5);
 const emblem=['house','boat','shop','rock','arch','lamp','broom','portal','fire','water','wagon','flag','cross','pine','spring','grape','maul','lion','castle','dragon','darkLamp','firefly','bread','shop','bell','house','wagon','rock','plant','sheep','lock','pine','star','lamp','net','bee','grape','apple','dove','crown'][main.level];
 const sunset=c.createLinearGradient(0,-9,0,0);sunset.addColorStop(0,bg);sunset.addColorStop(1,['#d6bb7b','#aa6542','#548daf','#32795f','#914c62','#b2803a','#7f9eb2','#68a889'][zone]);
 if(!land){
 c.fillStyle=sunset;c.fillRect(0,-10,16,12);
 c.save();c.globalAlpha=.52;
 const drift=(main.level%5)*.6-s.x*.05;
 switch(zone){
 case 0:
  oval(12,-6.3,1.15,1.15,'#fff2ba');
  for(let j=-1;j<7;j++){const x=j*3+drift;oval(x,-.55,4,2.9+Math.sin(j),j%2?'#305650':'#647b42');at(x,-2,.017,()=>draw(j%2?'pine':'house'))}
  break;
 case 1:case 4:
  for(let j=-1;j<=5;j++){
   const x=j*3.8+drift;box(x,-8.2,2.5,7,inked,1.2);box(x+.25,-7.85,2,5.4,zone===1?'#efbb56':'#997da4',1);
   for(let i=1;i<4;i++)line(inked,.13,x+.2,-i-3,x+2.25,-i-3);
   line(inked,.15,x+1.25,-8,x+1.25,-1);
   if(zone===4){poly('#822432',x+2.52,-9,x+3.76,-9,x+3.76,-4,x+3.17,-3,x+2.52,-4);star(x+3.15,-4.47,.44,gold)}
  }break;
 case 2:case 6:
  for(let j=-2;j<=4;j++){
   const x=drift+5*j,y=-5.2-1.36*Math.cos(j*9+main.level);
   poly('#363758',x-5,0,x,y,x+6,0);
   poly(zone===6?'#e5edff':'#a598aa',x-1.25,y*.75,x,y,x+1.5,y*.75,x+.25,y*.86);
   at(x,-.6,.029,()=>draw('pine'))
  }break;
 case 3:
  for(let j=0;j<7;j++){const x=3*j+drift-2,y=-3.55-2.6*(j%2);box(x,y,2.76,-y,'#364d52');
   for(let i=0;i<4;i++)box(x+i*.73,y-.6,.56,.72,'#364d52');
   box(x+1,y+.6,.68,1.23,gold,.31)
  }break;
 case 5:
  for(let j=-1;j<7;j++){const x=3*j+drift;line('#302436',.36,x,-9,x,-.5);line('#413142',.28,x,-3,x+3,-7,x,-7,x+3,-3);for(let i=0;i<3;i++)poly(i%2?'#c5eafb':'#84b6be',x+i*.5,-.6,x+i*.55,-1.7-(i%2),x+.75+i*.5,-.6)}
  break;
 case 7:
  for(let i=0;i<6;i++){const x=3*i;oval(x,-.4,2.6,2.2,'#1d5550');at(x,-.4,.034,()=>draw(main.level===39?'castle':'pine'))}
  for(let j=0;j<32;j++)star((j*4.911+t*.21)%16,-1-(j*2.341+t*.46)%7,.06+.04*Math.sin(t*3+j),cream);
  break
 }
 for(const x of [1.3,14.7])at(x,-5.35,.013,()=>draw(emblem,t));
 c.restore();
 }
 const pic=(id:string,x:number,y=0,r=1)=>at(x,-y,.016*r,()=>draw(id,t));
 const floor=(x:number,w:number,y=0)=>{if(land&&painter!.slab(c,x?x:-14,-y,(x?w:w+14)+(x+w>=16?14:0),14,1,main.level,0))return;world("platform",c,x,-y,w,.45,1,"#c78841");box(x,-y,w,y+2.1,'#764838');box(x,-y,w,.26,'#ecc178');for(let j=0;j<w-1;j++)box(x+j+.1,.32-y,.89,.42,'#a9694c',.04)};
 if(has('hook','vine','ice','pipe','glide','lift','slide')){
  if(k==='slide'){floor(0,1.5,3.6);poly('#c68950',1.5,-3.6,6,0,6,2,1.5,2);line(gold,.15,1.5,-3.6,6,0)}
  else floor(0,4.5,k==='glide'?4:0);
  floor(10.8,5.2);
  for(let i=0;i<6;i++)if(!((main.bonusCoins||0)&(1<<i)))pic('coin',5+i,1+Math.sin(i*.61)*2)
 }else if(k==='cart'){floor(0,5.17);floor(6.83,3.34);floor(11.83,4.17);for(let x of [0,6.83,11.83])line(blue,.1,x,0,x+(x?3.34:5.17),0)}
 else floor(0,16);
 switch(k){
 case 'root':pic('plant',7,s.charge);pic('rock',7,-.35);break;
 case 'toss':if(!s.p)pic('sackMob',4+Math.sin(t));else pic('sackMob',s.shot||s.x,s.shot?.6:1.82);pic('sackMob',11);break;
 case 'stamp':case 'torch':case 'lever':case 'rescue':
  for(const [i,x] of [4,11].entries()){
   if(k==='rescue'){pic('neighbor',x);if(i>=s.p)for(let j=-2;j<=2;j++)line('#9ab0bc',.095,x+j*.36,0,x+j*.36,-2.35)}
   else pic(i<s.p?(k==='torch'?'lamp':'greenTile'):k==='stamp'?'pad':k==='torch'?'darkLamp':'lever',x);
   if(i===s.p)star(x,-2.55,.2,gold);
  }
  if(k==='lever'&&s.p<2)pic('gate',14,0,1.5);break;
 case 'boss':pic('dragon',g.dragon(),g.hop(),1.4);for(let j=s.p;j<3;j++)pic('heart',g.dragon()+j*.5-.5,g.hop()+2,.36);break;
 case 'stomp':if(!s.p)pic('sackMob',5+Math.sin(t)*.7);pic('sackMob',11+Math.sin(t)*.7);break;
 case 'heart':case 'life':case 'charge':case 'double':pic(k==='life'?'mana':k==='heart'?'heart':'star',8,k==='double'?4.2:k==='charge'?5.5:1.9);break;
 case 'giant':if(s.body===1)pic('star',3);for(let i=5;i<13;i+=3)if(s.x<i)pic('castle',i);break;
 case 'cloak':pic('guard',6);pic('guard',11);break;
 case 'shrink':for(let x of [6,10])box(x-1.35,-7,2.7,6.22,'#c89974');break;
 case 'statue':case 'block':pic('pad',11);pic(k==='block'?'crate':'statue',s.box);break;
 case 'shop':case 'chest':pic(k,7,0,1.3);break;
 case 'forge':pic('shop',4);pic('shield',10);if(s.p){line(gold,.12,s.x-.4,-1,s.x+.8,-2.4);star(s.x+.8,-2.4,.3,cream)};break;
 case 'question':box(6.35,-4.24,1.3,1.3,gold,.2);text('?',7,-3.24,1,inked);break;
 case 'brick':if(!s.p)pic('brick',5,3);pic('brick',10,3);break;
 case 'key':case 'lock':if(!s.p&&!(k==='lock'&&main.royal))pic(k==='key'?'key':'bigKey',4,k==='lock'?3.5:.4);else pic('bigKey',s.x,1.78,.58);pic('lock',12,0,k==='lock'?1.6:1);break;
 case 'hidden':pic('door',8);for(let j=-3;j<=3;j++)pic('vine',8+j*.34,0,1.4);star(8,-1,.19+.11*Math.sin(t*6),gold);break;
 case 'exit':pic('gate',11);pic('window',11,3.6);break;
 case 'race':case 'roll':pic('crate',7+variant);pic('flag',13.7);pic(k==='race'?'lion':'boulder',s.run*(k==='race'?4.68:4.95)+(k==='race'?2:-1),0,1.6);break;
 case 'horse':for(const x of [6,11]){line(cream,.12,x,0,x,-1.35);line(red,.22,x-.4,-1.15,x+.4,-1.15)}
 case 'cart':pic(k==='horse'?'horse':'wagon',s.ride?s.x:3,s.y*(+s.ride),1.22);break;
 case 'wall':box(0,-7,4.55,7,'#ac6f4b');box(9.45,-7,6.55,7,'#ac6f4b');pic('star',7,6.25);break;
 case 'bean':case 'pole':{
  const x=k==='bean'?7:8;line(k==='bean'?'#91cb62':cream,.18,x,0,x,-6);
  if(k==='bean')for(let y=0;y<6;y++)pic('vine',x,y,.8);else pic('flag',8,4.6);break}
 case 'rock':case 'bomb':pic(k==='rock'?'boulder':'cracked',10,0,1.86);pic('sparkBomb',s.shot||(!s.p?4:s.x),s.shot?1:!s.p?0:1.7);break;
 case 'pipe':case 'warp':for(const x of [3.5,12])if(k==='pipe')pic('pipe',x);else for(let i=0;i<6;i++)oval(x+Math.sin(t*5+i)*.75,-1.1+Math.cos(t*5+i),.18,.18,blue);break;
 case 'hook':case 'vine':line(k==='hook'?cream:'#a9eb6c',.09,7.5,-6.1,g.swing(),-(2.8-Math.sqrt(20-(g.swing()-7.5)**2)*.5));pic('hook',g.swing(),1);if(k==='hook')line(gold,.17,2.6,0,4.5,0);break;
 case 'lift':box(g.swing()-1.4,-1.3,2.8,.42,gold,.13);break;
 case 'spring':pic('spring',6);pic('star',9,5);break;
 case 'ice':pic('sackMob',g.mob());if(s.frost)box(s.frost-1.4,-1.3,2.8,1.5,'#96efffbc',.12);pic('star',10.2,3.4);break;
 case 'drain':pic('lever',3);pic('key',11);box(0,-Math.max(0,5-s.charge*3.55),16,Math.max(0,5-s.charge*3.55),'#318ab4d5');break;
 case 'swim':box(0,-6.8,16,6.8,'#129dcc83');
 case 'tail':case 'spell':for(let i=s.p;i<3;i++){
  const [x,y]=g.rings[i],a=k==='spell'?[.75,2.75,.75][i]:y;
  oval(x,-a,.92,.92,i===s.p?gold:cream);oval(x,-a,.8,.8,bg);if(k==='spell')text('SOL'[i],x,.34-a,.94,cream)
 }break
 }
 if(s.charge&&k==='charge')box(s.x-1,-2.38-s.y,2*s.charge,.21,gold);
 if(k==='glide')poly(red,s.x,-s.y-1.1,s.x-2,-s.y-.45,s.x-2.1,-s.y-1.5);
 if(k==='tail')for(let i=0;i<8;i++)oval(s.x-.12*i,-s.y-.52-i*.09+.24*Math.sin(t*18+i*.43),.23,.23,i%2?inked:'#db8553');
 c.save();c.globalAlpha=s.alpha;
 at(s.x,-s.y-(s.ride?.85:0),.015*s.body,()=>{const go=stride(s,s.x,s.t,s.push);c.scale(go.dir,1);if(!robe(c,{...main,clock:s.t,front:false,ground:s.ground,vx:go.vx,v:s.v,pushed:has('statue','block')&&s.box>4,tugging:k==='root'&&s.charge,ladder:k==='bean'&&s.held,projectile:s.shot,echoes:[]}))draw('runner',t)});
 c.restore();
 world('flush',c,true)
 if(k==='torch'){const light=c.createRadialGradient(s.x,-1,1,s.x,-1,4.2+s.p*4);light.addColorStop(0,'#06042200');light.addColorStop(1,'#070822da');c.fillStyle=light;c.fillRect(0,-9,16,10)}
 if(k==='giant'&&s.hit>t)for(let j=0;j<9;j++)box(s.x-1+Math.sin(j*2),-1-Math.cos(j*4),.28,.22,j%2?gold:red);
 if(s.fail)box(0,-9,16,10,'#f63c3440');
 if(s.won){pic(k==='boss'?'bigKey':'star',s.x,s.y+2);text(k==='shop'?' +1 ♥':k==='rescue'?'+6':k==='chest'?'+9':'+3',8,-4,1.4,cream)}
 c.restore()
}

// App key rooms. Three pairs of treasures, then open the chest. A mask on
// the road keeps a half-finished hunt intact across exits and re-entry.
export function treasureHunt(main:any,signal:(kind:string)=>void,finish:()=>void){
 const id=main.level
 const prizes=[0,1,2].map(n=>painter?.treasure?.(id,n)??'star')
 const s={x:1.3,y:0,v:0,t:0,push:0,ground:true,held:false,won:0,buffer:0,glow:0}
 const treasure=()=>main.bonusCoins||0
 const wave=()=>[0,1,2].find(n=>(treasure()&(3<<(2*n)))!==(3<<(2*n)))??3
 const chest=5.5
 const targets=()=>{
  const n=wave()
  if(n===3)return []
  const phase=s.t*(1.5+n*.33+id*.012)*main.stats.enemySlow
  return [0,1].flatMap(i=>{
   const bit=1<<(n*2+i)
   if(treasure()&bit)return []
   const a=phase+id+i*Math.PI
   const high=n===2||i===(id+n+1)%2
   let x=(i?8.7:3.1)+(n===0?.38:.96)*Math.sin(a)
   let y=(high?2.95:1.05)+.27*Math.cos(a)
   switch((id+n)%4){
    case 1:y+=.42*Math.sin(a*2);break // flutter
    case 2:x+=.54*Math.cos(a);y+=.42*Math.sin(a);break // orbit
    case 3:y+=.56*(Math.abs(Math.sin(a))-.5);break // bounce
   }
   return [{bit,x,y,high}]
  })
 }
 function give(n:number){
  if(Math.floor((main.coins+n)/30)>Math.floor(main.coins/30))main.lives++
  main.coins+=n
 }
 function down(){
  if(s.won||main.done)return
  if(wave()===3&&Math.abs(s.x-chest)<1.25&&s.y<1.2){
   main.trailStep=6;s.won=1.6;give(12);signal('gem')
  }else s.glow=.38
 }
 function jump(){if(!s.won)s.buffer=.16}
 function step(dt:number,axis:number,held:boolean){
  s.t+=dt
  if(s.won){s.won-=dt;if(s.won<=0)finish();return}
  s.held=held;s.push=axis;s.glow=Math.max(0,s.glow-dt)
  if(s.ground&&s.buffer>0){s.v=10.6;s.buffer=0;signal('jump')}
  s.buffer=Math.max(0,s.buffer-dt)
  s.x=clamp(s.x+axis*dt*5.2,.85,10.15)
  s.v-=dt*23;s.y=Math.max(0,s.y+s.v*dt);s.ground=!s.y
  if(s.ground)s.v=0
  for(const o of targets()){
   const dx=Math.abs(o.x-s.x),dy=Math.abs(o.y-s.y-1)
   if(dx<(held||s.glow?1.55:.93)&&dy<1.12){
    main.bonusCoins=treasure()|o.bit;give(1);signal('coin')
   }
  }
  if(held&&wave()===3)down()
 }
 function guide(){
  const press:('left'|'right'|'up'|'down')[]=[]
  if(s.won)return press
  const nearest=targets().sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0]
  const dx=(nearest?.x??chest)-s.x
  if(Math.abs(dx)>(nearest?.high?.6:1))press.push(dx>0?'right':'left')
  if(nearest?.high&&Math.abs(dx)<2.6&&s.ground)press.push('up')
  if(!nearest&&Math.abs(dx)<=1&&s.ground)press.push('down')
  return press
 }
 function draw(c:CanvasRenderingContext2D,w:number,h:number){
  const tall=h>w,base=h*(tall?.754:.657),u=Math.min(w/10.6,(base-(tall?108:74))/4.65)
  const px=(x:number)=>x*w/11,py=(y:number)=>base-y*u,t=s.t
  const prize=(name:string,x:number,y:number,size:number)=>{
   c.save();c.translate(x,y+size*.49);painter!.prop(c,name,size,size,t);c.restore()
  }
  function light(x:number,y:number,r:number,colour:string){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,colour);g.addColorStop(1,'#fff3a000')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  painter!.back(c,w,h,id,main.room||0,Math.sin(t*.3)*u*.4,0)
  painter!.slab(c,-u,base,w+2*u,h-base+u,u,id,0)
  const x=px(s.x),y=py(s.y),cx=px(chest),ready=wave()===3
  // Six jewels light up over the chest, two for each sweep.
  const size=Math.min(u*.71,27),row=tall?Math.max(104,base-u*7):47
  c.save();c.beginPath();c.roundRect(cx-size*3.94,row-size*.74,size*7.88,size*1.5,size);c.fillStyle='#0a183bc9';c.fill()
  for(let i=0;i<6;i++){
   c.globalAlpha=treasure()&(1<<i)?1:.32
   prize('star',cx+size*((i-2.5)*1.09+(Math.floor(i/2)-1)*.32),row,size)
  }
  c.restore()
  if(ready)light(cx,py(1),u*(2.45+.26*Math.sin(t*6)),'#fffba5')
  prize('chest',cx,py(ready?.91:.62),u*(ready?1.95:1.31))
  if(ready&&!s.won)prize('bigKey',cx,py(2.73+.14*Math.sin(t*5)),u*1.35)
  const {at,star}=ink(c)
  for(const o of targets()){
   const tx=px(o.x),ty=py(o.y)
   light(tx,ty,u*1.24,'#fffac9')
   for(let j=0;j<5;j++){
    const a=t*1.8+j*1.257
    star(tx+Math.cos(a)*u*.92,ty+Math.sin(a)*u*.89,u*(.08+.048*Math.cos(t*6+j)),'#fff7aa')
   }
   prize(prizes[wave()],tx,ty,u*1.54)
  }
  if(s.held||s.glow)light(x,y-u,u*1.75,'#85ffffbc')
  at(x,y,u*.015,()=>{
   const go=stride(s,s.x,t,s.push)
   c.scale(go.dir,1)
   robe(c,{hero:main.hero,clock:t,front:false,ground:s.ground,vx:go.vx,v:s.v,echoes:[]})
  })
  if(s.won){
   const age=1.6-s.won
   c.save();c.globalAlpha=Math.min(1,s.won*3)
   for(let i=0;i<12;i++){
    const f=clamp((age-i*.043)/.96,0,1)
    if(f>0&&f<1)prize('coin',cx+(w*.41*f)+Math.sin(i*5)*u*4*Math.sin(f*Math.PI),py(1)*(1-f)+50*f-u*2.36*Math.sin(Math.PI*f),u*.8)
   }
   prize('crown',cx,py(2.9+.42*Math.sin(age*3)),u*1.7)
   c.restore()
  }
 }
 return {s,step,down,jump,guide,draw,targets,k:'treasure',tip:'',trail:trails[id]}
}
