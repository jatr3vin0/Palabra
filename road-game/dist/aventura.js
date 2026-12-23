import {campaign} from './campaign.js';
import {scenes,journeyUI} from './journey-copy.js';
import {heroArt,coinArt} from './art.js';
import {makeRunner} from './physics.js';
const ui=journeyUI;
const canvas=document.querySelector('canvas') ;
const ctx=canvas.getContext('2d') ;
const el=(id       )=>document.getElementById(id) ;
const floor=454, end=1610, dt=1/120;
const hero=makeRunner(80,floor);
const ground={x:0,end,y:floor,extra:false,section:0};
const report                                    =[];
const keys=new Set        ();
const routes=el('routes')                     ;
let task=0,charge=0,lift=0;
let stretch=-1,slot=0,dial=0;
const entries=campaign.groups.flat();
const sampler=[5,31,11,51,2,619,75,3,79].map(rank=>entries.find(e=>e.r===rank) );
const currentDeck=()=>stretch===-2?sampler:campaign.groups[stretch];
const entry=()=>currentDeck()?.[slot];
const row=()=>entry()?.row??scenes[index];
const answer=()=>entry()?.side??answers[index];
const targetIcon=()=>row()[1+answer()];
const family=()=>entry()?.type??'';
const total=()=>currentDeck()?.length??25;
let offset=0;
let index=0, lives=3, coins=0, correct=0, time=0, camera=0, width=960, height=600;
let picked=false, missed=false, active=false, mode='intro', solved=false;
let checkpoint=0,bank=0, aboard=false;
const aerial=new Set([0,1,4,11,13,16,18,23,25,31,40]);
const choiceY=()=>aerial.has(index)?268:index===2?422:382;
let water=false,wrong=-1;
function near(){
 for(let i=0;i<2;i++)if(Math.abs(hero.x-options[i])<68)return i;
 return -1;
}
const blocks=[632,986,1256];
const beetles=[4,6,12,13,15,17,22,24];
function bugX(){return 1110+Math.sin(age*2)*96;}
let power=0, size=1, carry='', lion=-160, stone=650, thrown=0, jumpBuffer=0, coyote=0;
let shake=0, flash=0, age=0, shield=false, cleared=false;
let audio                       ;
const items                                                =[];
                                                    
const ledges        =[];
const particles                                                      =[];
const options=[218,373];
const holes=new Set([5,6,7,8,15,16,17,21,23]);
const palettes=[
 ['#57b7c8','#ffe7ac','#629a87','#287669','#94c550','#496538'],
 ['#428ab8','#ffe3a5','#628b9c','#255b72','#66b893','#274e54'],
 ['#97526b','#ffb578','#a3645c','#673f4a','#eb9853','#713e3b'],
 ['#414c91','#c9bdec','#7477a6','#374575','#bbebfc','#476c94'],
 ['#7176b3','#ffdea3','#be8781','#884e68','#f5c767','#986343']
];
function speak(text       ){
 if(!window.speechSynthesis)return;
 speechSynthesis.cancel();
 const voice=new SpeechSynthesisUtterance(text);
 voice.lang='es';voice.rate=.92;speechSynthesis.speak(voice);
}
function tone(hz       ){
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*1.45,audio.currentTime+.12);
 gain.gain.value=.055;gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.19);
}
function burst(x       ,y       ){
 for(let n=0;n<18;n++)particles.push({x,y,vx:Math.sin(n*7)*175,vy:-50-Math.abs(Math.cos(n*4))*280,life:.55});
 tone(580);
}
function overlay(state       ,title       ,body       ,button       ){
 mode=state;active=false;keys.clear();el('cover').hidden=false;
 document.querySelector('h1') .textContent=title;
 document.querySelector('p') .textContent=body;el('start').textContent=button;
 routes.hidden=state!=='intro';
 el('menu').hidden=state==='intro';
 if(state!=='intro')speak(title);
}
function pause(){
 if(active)overlay('pause',ui.pause,bonus?bonusGuide():row()[3],ui.resume);
}
function announce(){
 if(bonus){speak(bonusGuide());return;}
 el('target').textContent='♪ '+row()[0];
 el('guide').textContent=row()[3];speak([row()[0],row()[3],...(entry()?.pair??[])].join('. '));
}
function start(){
 if(!audio&&window.AudioContext)audio=new AudioContext();
 void audio?.resume();
 if(mode==='win'||mode==='intro'){
  stretch=Number(routes.value);slot=mode==='intro'&&stretch===-1?sampleStart:0;
  bank=coins=correct=0;report.length=0;lives=3;water=false;
  index=entry()?.kind??slot;setup();
 }
 if(mode==='lost'){lives=3;setup();}
 if(mode==='intro'||mode==='win')report.push({word:row()[0],answer:null});
 active=true;mode='play';el('cover').hidden=true;announce();
}
function setup(){
 Object.assign(hero,makeRunner(74,floor));hero.floor=ground;
 dial=index===32?((entry().number+entry().range-2-entry().r%4)%entry().range)+1:1;aboard=false;coins=bank;checkpoint=camera=age=power=jumpBuffer=thrown=0;lion=-160;stone=650;
 size=1;shield=solved=picked=cleared=false;
 missed=report.some(r=>r.word===row()[0]&&r.answer===false);
 wrong=-1;flash=0;
 options[0]=index===10?788:index===4?622:index===9?411:index===12?300:226;
 options[1]=index===10?461:index===4?329:index===9?708:index===12?650:431;
 if(index===9)water=false;
 if(index===10&&stretch>=0&&!water)water=report.some(r=>r.word===campaign.groups[2][0].row[0]&&r.answer);
 task=0;charge=0;lift=0;
 carry=index===10&&water?'🪣':'';
 items.length=ledges.length=particles.length=0;
 const add=(x       ,y       ,w       ,kind='step')=>ledges.push({x,y,w,kind});
 if(holes.has(index)){add(0,floor,555,'land');add(1110,floor,650,'land');}
 else add(0,floor,1800,'land');
 switch(index){
 case 32:add(580,454,168,'lift');add(828,245,204);break;
 case 33:add(560,361,202);add(795,269,255);break;
 case 31:add(648,409,135,'drum');add(923,361,145,'drum');break;
 case 3: add(568,365,170);add(795,273,170);add(1050,186,168);break;
 case 5: add(613,411,152);add(817,347,155);add(994,403,108);break;
 case 7: add(673,408,149,'fish');add(935,311,128);break;
 case 8: add(555,403,162,'boat');break;
 case 11: add(878,194,168);add(1159,285,135);break;
 case 14: add(693,371,145);add(1032,349,141);break;
 case 16: add(430,354,180);add(774,375,222);break;
 case 17: for(let j=0;j<4;j++)add(600+j*146,402-j*58,109,'moon');break;
 case 19: add(808,174,240);add(1085,262,174);break;
 case 21: add(655,399,112,'bloom');add(922,315,110,'bloom');break;
 case 23: add(638,355,140);add(835,263,119);add(1008,190,154);break;
 default: if(index<25&&!holes.has(index)&&![0,1,2,4,10,12,13,22,24].includes(index)){
 add(561,364,144);add(790,291,136);add(1014,347,125);}
 }
 for(const p of ledges)if(p.kind==='step'||p.kind==='moon'){
   for(let j=0;j<3;j++)items.push({x:p.x+19+j*32,y:p.y-44,kind:0,taken:false});
 }
 for(let j=0;j<6;j++)items.push({x:1160+j*59,y:floor-48-95*Math.sin(j*Math.PI/5),kind:0,taken:false});
}
const answers=[0,1,1,0,0,1,0,1,0,1,0,0,1,0,1,0,1,0,1,1,0,0,1,1,0];
function choose(option       ){
 if(picked)return;
 const [word,a,b]=row();
 const right=answer();
 const match=right===option;
 report.push({word,answer:match});
 if(index<2)size=match===(index===0)?1.58:.59;
 if(!match){
  wrong=option;
  if(index===22){hurt();return;}
  if(index===10){carry='';water=false;}
  if(index===14||index===2||index===12){hero.vx=-315;hero.vy=-305;}
  if(index===17)tone(210);
  missed=true;flash=1.1;shake=.15;tone(130);el('guide').textContent=ui.tryAgain;
  speak(index===10?ui.refill:ui.tryAgain+' '+word);return;
 }
 if(!report.some(r=>r.word===word&&r.answer===true&&r!==report.at(-1))&&!missed)correct++;
 flash=0;wrong=-1;picked=true;power=age;burst(options[option],floor-76);
 el('guide').textContent=row()[3];speak(word);
 if(index===2)carry=targetIcon();
 if(index===9){water=true;solved=true;carry='🪣';}
 if(index===10){water=false;solved=true;carry='';burst(788,380);}
 if(index===22||index===4)solved=true;
 if(index===22||index===24){hero.x=520;hero.vx=0;burst(520,395);}
 if(index===13)carry=targetIcon();
 if(index===14)lion=hero.x-238;
 if(index===20)shield=true;
 if(index===15||index===6){
  solved=true;ledges.push({x:550,y:floor,w:570,kind:index===15?'ice':'bridge'});burst(545,413);
 }
 if([28,33,34,38].includes(index))carry=targetIcon();
 if(index===39)carry='🥖';
 if(index===30)carry='🧲';
}
function use(){
 if(!picked){
  if(index===10&&!water&&Math.abs(hero.x-222)<74){carry='🪣';water=true;burst(222,391);return;}
  const opt=near();
  if(index===32){
   if(opt===0){dial=dial%entry().range+1;tone(420);}
   else if(opt===1)choose(dial===entry().number?answer():1-answer());
   return;
  }
  if(opt>=0&&!aerial.has(index)&&hero.floor&&(index!==10||water))choose(opt);
  else announce();
  return;
 }
 if(index>=25){actRoom();return;}
 if(index===2&&carry){thrown=hero.x;carry='';tone(300);}

 if(!hero.floor)hero.vy=1060;
}
function hurt(){
 if(shield){shield=false;cleared=true;burst(hero.x,hero.y-50);return;}
 lives--;tone(100);shake=.25;setup();
 if(!lives)overlay('lost',ui.lost,ui.retry,ui.again);else announce();
}
function press(key       ){
 if(!active)return;
 keys.add(key);
 if(key==='jump')jumpBuffer=.115;
 if(key==='use'&&!bonus)use();
}
const bindings                      ={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump',ArrowDown:'use',KeyS:'use'};
window.onkeydown=e=>{
 if(e.repeat)return;
 if(e.code==='Escape'){if(active)pause();else start();return;}
 if(!active&&e.code==='Enter'){start();return;}
 if(bindings[e.code]&&active){e.preventDefault();press(bindings[e.code]);}
};
window.onkeyup=e=>keys.delete(bindings[e.code]);
for(const id of ['left','right','use','jump']){
 const b=el(id);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(id);};
 b.onlostpointercapture=()=>keys.delete(id);
 b.onpointerup=b.onpointercancel=()=>keys.delete(id);
}
el('start').onclick=start;el('pause').onclick=pause;el('target').onclick=announce;
window.onblur=pause;
window.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(!active)return;
 press('jump');
};
canvas.onpointerup=canvas.onpointercancel=()=>keys.delete('jump');
function update(){
 if(bonus){updateBonus();return;}
 time+=dt;age+=dt;shake=Math.max(0,shake-dt);
 if(flash>0&&(flash-=dt)<=0)el('guide').textContent=row()[3];
 const elapsed=age-power;
 let dir=Number(keys.has('right'))-Number(keys.has('left'));
 if(index===35&&picked&&!solved)dir=1;
 const ice=index===15&&hero.x>550&&hero.x<1120;
 const accel=dt*(ice?530:2050);
 hero.vx+=Math.max(-accel,Math.min(accel,dir*292-hero.vx));
 if(dir)hero.facing=dir;
 coyote=hero.floor?.1:Math.max(0,coyote-dt);
 if(jumpBuffer>0&&(coyote||hero.airJump)){
  if(!coyote)hero.airJump=false;
  hero.vy=-647;hero.cut=false;hero.floor=null;jumpBuffer=coyote=0;tone(310);
 }
 jumpBuffer-=dt;
 if(!keys.has('jump')&&!hero.cut&&hero.vy< -506){hero.vy=-506;hero.cut=true;}
 hero.x=Math.max(24,hero.x+hero.vx*dt);
 const old=hero.y;
 hero.vy+=dt*(index===16&&picked&&keys.has('jump')&&hero.vy>0?404:1510);
 if(picked&&index===11&&hero.x>606&&hero.x<804&&hero.y>163)hero.vy=-468;
 if(picked&&index===19&&Math.abs(hero.x-715)<62&&keys.has('jump')&&hero.y>122)hero.vy=-560;
 hero.y+=hero.vy*dt;
 const riding=aboard;aboard=false;hero.floor=null;
 for(const p of ledges){
  if(p.kind==='lift'){
   const before=p.y;
   if(picked&&(riding||lift>0))lift+=dt;
   p.y=floor-223*(1-Math.cos(lift*1.75))/2;
   if(riding&&hero.x>p.x-13&&hero.x<p.x+p.w+13&&hero.vy>=0){hero.y=p.y;hero.floor=ground;hero.vy=0;aboard=true;continue;}
  }
  if(p.kind==='boat'){
   const before=p.x;p.x=555+207*(1-Math.cos(Math.max(0,elapsed-1.8)*1.45));
   if(riding)hero.x+=p.x-before;
  }
  if(p.kind==='bridge'&&hero.y===floor&&hero.x>=550&&hero.x<=1120)hero.y=p.y;
  if(hero.x<p.x-13||hero.x>p.x+p.w+13||hero.vy<0||old>p.y+.1||hero.y<p.y)continue;
  hero.floor=ground;hero.y=p.y;hero.vy=0;hero.airJump=true;
  if(p.kind==='boat'||p.kind==='lift')aboard=true;
  if(p.kind==='drum'&&picked&&task===(p.x<800?0:1)){task++;burst(hero.x,hero.y);}
  if(p.kind==='fish'||p.kind==='bloom'||p.kind==='drum'){hero.floor=null;hero.vy=-870;hero.cut=true;tone(520);}
 }
 function wall(x       ){
  if(hero.x>x-25){hero.x=x-25;hero.vx=0;}
 }
 if(!picked){
  if(index===10&&!water)el('guide').textContent=ui.refill;
  wall(index===10?810:index===4||index===12||index===9?767:531);
  if(aerial.has(index)&&hero.y<385&&hero.y>229&&flash<=0){
    for(let i=0;i<2;i++)if(Math.abs(hero.x-options[i])<42){choose(i);break;}
  }
 }
 if(picked){
  if(index>=25&&!solved)tickRoom(elapsed,wall);
  if(index===1 && hero.x>=650 && hero.x<1010 && hero.y<floor-5 && hero.y>260){
   hero.y=floor-5;hero.vy=20;
  }
  if(index===3||index===11||index===19||index===23){
   const required=index===3?1050:index===11?878:index===19?808:1023;
   if(hero.x>=required-13&&hero.y<=(index===11?195:201)&&hero.floor)checkpoint=1;
   if(!checkpoint)wall(required+110);
  }
  if(index===0&&!solved&&size>1&&hero.x>714){solved=true;shake=.19;burst(750,366);coins+=4;}
  if(index===2&&!solved){
   if(thrown>0&&(thrown+=dt*635)>802){solved=true;burst(802,400);thrown=0;}
   wall(796);
  }
  if(index===13||index===24){
   const trigger=index===13?Math.abs(hero.x-730)<60&&hero.y<386:
     Math.abs(hero.x-674)<61&&hero.y<365;
   if(trigger&&!solved){
    solved=true;power=age;burst(hero.x,hero.y-70);

    if(index===13)carry='';

   }
   if(!solved||age-power<.45)wall(790);
  }
  if(index===12&&!solved)wall(978);
  if(beetles.includes(index)&&!cleared&&Math.abs(hero.x-bugX())<39&&hero.y>floor-44){
    if(hero.vy>0&&old<floor-39){cleared=true;hero.vy=-575;hero.cut=true;coins+=3;burst(hero.x,hero.y);}
    else {hurt();return;}
  }

  if(index===12&&stone<946&&hero.x>stone-48){
   stone=Math.min(946,hero.x+48);
   if(stone>=946){burst(960,402);solved=true;}
  }

  if(index===14){
   for(const obstacle of blocks)if(hero.x>obstacle-21&&hero.x<obstacle+27&&hero.y>floor-45){
    hero.x=obstacle-21;hero.vx=0;
   }
   lion+=dt*258;
   if(hero.x<1450&&lion>hero.x-48&&hero.y>floor-94){hurt();return;}
  }
  if(index===20&&!cleared&&hero.x>683&&hero.x<750&&hero.y>floor-36)hurt();
  if(index===22){
   if(!solved||age-power<1.1)wall(805);
  }
  
 }
 for(const item of items)if(!item.taken&&Math.abs(item.x-hero.x)<29&&Math.abs(item.y-hero.y+43)<52){
  item.taken=true;coins++;tone(770);
 }
 if(hero.y>floor+135){hurt();return;}
 camera=Math.max(0,Math.min(end-width+110,hero.x-width*.32));
 if(hero.x>end){
  if(stretch>=0&&(slot%5===4||slot===total()-1)&&!bonus){enterBonus();return;}
  advanceWord();
 }
}
function advanceWord(){
 if(slot===total()-1){overlay('win',stretch<0?ui.finished:campaign.names[stretch+1],'★ '+correct+' / '+total()+'   •   🪙 '+coins,ui.again);return;}
 bank=coins;slot++;index=entry()?.kind??slot;setup();report.push({word:row()[0],answer:null});announce();
}
function rect(x       ,y       ,w       ,h       ,color       ,r=0){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function oval(x       ,y       ,w       ,h       ,color       ){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
}
function icon(symbol       ,x       ,y       ,size       ){
 ctx.font=size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#fff5ca';ctx.fillText(symbol,x,y);
}
function triangle(x       ,y       ,w       ,h       ,color       ){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x,y-h);ctx.lineTo(x+w,y);ctx.fill();
}
function cat(x       ,y       ){
 for(const i of [-1,1]){rect(x-45+i*24+Math.sin(time*16)*12,y+18,18,39,'#df8a31',9);}
 oval(x-47,y+13,50,28,'#ffb532');oval(x-95,y-5,9,20,'#ae4a24');
 for(let i=0;i<10;i++)oval(x+Math.cos(i*.628)*34,y+Math.sin(i*.628)*34,22,22,'#973f24');
 oval(x,y,41,38,'#ffb63f');
 for(const i of [-1,1]){oval(x+i*17,y-6,6,9,'#352030');oval(x+i*10,y+14,14,12,'#fff2ae');}
 oval(x,y+7,9,6,'#40242d');
}
function landscape(){
 const world=stretch<0?Math.floor(index/5)%5:Math.floor(stretch/5)%5,[sky,sun,far,near]=palettes[world];
 const grad=ctx.createLinearGradient(0,0,0,440);
 grad.addColorStop(0,sky);grad.addColorStop(1,sun);ctx.fillStyle=grad;ctx.fillRect(0,-offset,width,height);
 const sx=width*.72-camera*.045;
 oval(sx,164,94,94,'#fff8d11a');oval(sx,164,72,72,'#fff8d12e');oval(sx,164,48,48,'#fff4c8');
 for(let i=0;i<9;i++){
  const x=i*244-camera*.12-98,y=123+Math.sin(i*13)*51;
  oval(x,y,88,9,'#fffaef53');oval(x+27,y-7,37,15,'#fffaef53');
 }
 for(let i=0;i<20;i++){
  const x=i*143-camera*.21-90;
  const h=215+65*Math.sin(i*5);
  triangle(x,455,200,h,far);
  if(world===3)triangle(x,455-h*.77,46,h*.23,'#ecf3ff92');
 }
 for(let i=0;i<22;i++){
  const x=i*133-camera*.38-112,y=277+Math.sin(i*6.9)*47;
  if(world===2||world===4||i%5===2){
   rect(x,y,87,225,near);
   triangle(x+43,y,55,world===4?84:43,world===4?'#edb750':'#994d4a');
   for(let j=0;j<3;j++)rect(x+12+j*24,y+19,10,24,'#ffe0a6',5);
   rect(x+39,y-88,4,54,'#705452');rect(x+43,y-87,26,14,'#e99752');
  }
  oval(x,454,156,103+34*Math.cos(i),near);
 }
 for(let i=0;i<18;i++){
  const x=i*163-camera*.67-56,y=345+Math.sin(i*16)*30;
  rect(x-9,y,18,128,'#61483f',5);
  if(world===3){
   for(let j=0;j<3;j++)triangle(x,y+56-j*36,71-j*11,85,near);
  }else{
   oval(x,y,63,52,near);oval(x-19,y-17,41,34,world===0?'#76a947':'#ffffff23');
   for(let k=0;k<6;k++)oval(x+Math.cos(k*4)*39,y+Math.sin(k*4)*26,5,6,world===0?'#ff9a51':'#ffde954f');
  }
 }
}
function draw(){
 if(bonus){drawBonus();return;}
 const world=stretch<0?Math.floor(index/5)%5:Math.floor(stretch/5)%5,colors=palettes[world];
 ctx.save();ctx.translate(0,offset);
 landscape();
 if(stretch>=0){
  const x=985-camera*.6;
  icon(motifs[stretch],x,221,103);
  if([1,9,28,38].includes(stretch))for(let i=0;i<18;i++)oval(i*102,439+5*Math.sin(i+time*3),90,35,'#68d9ea88');
  if([3,14,31,32,33].includes(stretch))for(let i=0;i<35;i++)oval((i*157+time*12)%width,(time*66+i*75)%445,3,3,'#ffffffad');
  if([8,19,20,21,26,30,35].includes(stretch))rect(0,-offset,width,height,'#1d103f70');
 }
 ctx.save();ctx.translate(-camera+shake*12*Math.sin(time*83),0);
 const elapsed=age-power;
 if(holes.has(index)){
  rect(515,478,640,400,'#227d9d');
  for(let j=0;j<19;j++){
   const x=543+j*32;
   oval(x,478+5*Math.sin(j+time*4),26,9,'#7ce4d6');
   rect(x+12*Math.cos(j+time),501+j%6*15,34,3,'#c5ffec7f');
  }
 }
 for(const p of ledges){
  if(!picked&&(p.kind==='moon'||p.kind==='fish'||p.kind==='bloom'||p.kind==='boat'||index===3&&p.kind==='step'))continue;
  if(p.kind==='land'){
   rect(p.x,p.y,p.w,height,colors[5]);
   for(let j=0;j<p.w-20;j+=53){
    for(let k=0;k<4;k++)rect(p.x+j+3,p.y+32+k*43,46,36,(j+k)%2?'#00000014':'#ffe8b214',9);
    oval(p.x+j+18,p.y+17,20,13,colors[4]);
   }
   rect(p.x,p.y,p.w,18,colors[4],6);rect(p.x,p.y,p.w,5,'#fff5bba8',3);
  }else if(p.kind==='fish'||p.kind==='bloom'){
   oval(p.x+p.w/2,p.y+16,p.w/2,15,'#1d5e64');icon(p.kind==='fish'?targetIcon():'🌺',p.x+p.w/2,p.y+4,62);
  }else{
   rect(p.x,p.y,p.w,27,'#683f38',9);rect(p.x,p.y,p.w,13,index===15?'#c7f8ff':'#f1b860',6);
   for(let j=8;j<p.w-6;j+=24)rect(p.x+j,p.y,3,19,'#6d433657');
   if(p.kind==='drum')icon('🥁',p.x+65,p.y+18,58);
   if(p.kind==='boat')icon(targetIcon(),p.x+80,p.y-34,70);
  }
 }
 if(index===3&&picked){
  rect(840,261,40,190,'#86502e',10);
  for(let i=0;i<6;i++)oval(865+Math.sin(i*5)*82,236+Math.cos(i*5)*30,61,51,'#54894b');
 }
 if(!checkpoint&&[3,11,19,23].includes(index)){
  const goal=index===3?1050:index===11?878:index===19?808:1023;
  rect(goal+130,203,40,255,'#583a4b',8);
  icon('🔒',goal+150,275,40);icon('🚩',goal+55,index===11?154:137,48);
 }
 if(index===1){
  rect(675,279,310,108,'#684333',14);rect(667,259,325,26,'#82ac49',11);
  for(let j=0;j<8;j++)oval(690+j*38,254,27,21,'#598c4a');
 }
 if(index===0&&!solved)for(let i=0;i<3;i++)for(let j=0;j<2;j++)icon('📦',749+j*56,426-i*54,59);
 if(index===2&&!solved){icon('🚧',797,413,83);if(thrown)icon(targetIcon(),thrown,400,43);}
 if(index===4||index===13||index===24){
  const open=solved?Math.min(1,elapsed*2.5):0;
  if(!solved&&index!==4){
   const x=index===13?730:674;
   rect(x-2,151,4,125,'#584339');
   icon(index===4?'🔔':index===13?'🔐':'🌟',x,288,62);
  }
  rect(733,235,142,219,'#70544b',35);rect(750,253,108,201,'#332c40',24);
  rect(752,253,104,201*(1-open),'#c38a4f',12);
  if(open<.8)icon('🔒',807,337,48);
 }
 if(index===9&&solved)icon('✨',708,407,82);
 if(beetles.includes(index)&&!cleared){
  const x=bugX();
  for(let j=-1;j<=1;j++)oval(x+20*j,450,10,5,'#422331');
  oval(x,435,33,21,'#54243d');oval(x,429,30,18,'#d64955');
  for(const side of [-1,1]){
   oval(x+side*12,427,8,11,'#fffada');oval(x+side*12-2,429,4,7,'#422331');
  }
 }
 if(index===10&&solved)icon('💨',791,395,116);
 if(index===10&&!water&&!solved){icon('💦',222,404,80);icon('✦',222,327,44);}
 if(index===11)for(let j=0;j<5;j++)icon('↑',697,409-(j*52+time*170)%250,43);
 if(index===12){rect(915,444,111,10,solved?'#a0e699':'#fb8150');if(picked)icon(targetIcon(),stone,411,88);}
 if(index===14){
  for(const x of blocks)icon('📦',x,431,50);
  if(picked){
   if(targetIcon()==='🐍'){
    for(let i=12;i>0;i--){
     const cy=430+Math.sin(i*.58-time*9)*13;
     oval(lion-11*i,cy,23-i,22-i,i%3?'#347e49':'#c6ce50');
    }
    oval(lion,415,36,27,'#528e3c');oval(lion+8,423,27,13,'#cddd63');
    oval(lion+15,402,10,12,'white');oval(lion+19,402,5,8,'#27302e');
    rect(lion+31,422,16+6*Math.sin(time*14),4,'#e95b6d');
   }else if(targetIcon()==='🦁')cat(lion,394+Math.sin(time*16)*5);
   else icon(targetIcon(),lion,399,85);
  }
  icon('🏡',1509,389,138);
 }
 if(index===18||index===20)for(let j=0;j<(index===18?9:2);j++)triangle(702+j*33,454,16,39,cleared?'#95764c':'#c73648');
 if(index===19&&picked){rect(711,77,8,373,'#f4c466');for(let j=0;j<12;j++)rect(694,116+j*27,44,6,'#a66b41');}
 if(index===22){

  const h=216*(solved?Math.max(0,1-elapsed/1.1):1);
  rect(784,454-h,91,h,'#baf5ffbc',14);
 }
 if(index===23&&picked)icon('🕊️',Math.min(1240,hero.x+164),238+Math.sin(time*4)*26,48);
 for(const item of items)if(!item.taken)coinArt(ctx,item,0,time);
 if(index>=25)paintRoom(elapsed);
 if(index===17&&!picked)rect(0,-offset,1800,height,'#10132be6');
 if(!picked){
  for(let i=0;i<2;i++){
   const x=options[i];
   const y=choiceY()+Math.sin(time*3+i)*4;
   if(index===31){
    rect(x-57,y-53,114,106,'#6f3928',14);rect(x-51,y-48,102,90,'#e79c34',12);
   }else if(index<2){
    rect(x-7,199,14,255,'#624339');oval(x,228,88,63,'#307954');
    oval(x-24,207,51,44,'#68a83b');oval(x+37,214,44,36,'#91c448');
    rect(x-2,267,4,54,'#603927');
   }else if(index===22||index===24){
    rect(x-78,228,156,226,'#744539',48);rect(x-66,241,132,213,'#37223b',42);
    rect(x-56,250,112,202,'#a95c36',38);
    for(let k=0;k<4;k++)rect(x-41+k*25,280,3,168,'#7e432e');
    oval(x+39,409,8,8,'#f6cb54');
   }else if(index===17||index===6||index===15||index===32){
    rect(x-15,329,30,125,'#694d51',7);rect(x-46,331,92,95,'#d89648',13);
    rect(x-41,336,82,85,'#2c374f',10);
   }else if(index===9||index===10){
    oval(x,442,102,12,index===9&&i===1?'#48e0fc':'#63403a');
    for(let k=-2;k<=2;k++)oval(x+k*28,435,17,12,'#806556');
   }else if(index===2||index===3||index===21)oval(x,445,58,15,'#614638');
   else if(index===4){rect(x-3,115,6,152,'#734a3f');rect(x-49,157,98,16,'#664637',7);}
   else if(!aerial.has(index))oval(x,447,50,8,'#36202e65');
   oval(x,y,54,54,flash>0&&wrong===i?'#e824268f':'#fff4b433');
   const caption=entry()?.pair[i];
   if(caption){
    const parts=caption.split(' ');let first=parts.shift() ;
    while(parts.length&&(first+' '+parts[0]).length<13)first+=' '+parts.shift();
    const cy=y+(aerial.has(index)?78:-104);
    rect(x-86,cy-31,172,62,'#162337ee',13);
    ctx.fillStyle='#fff4cd';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(first,x,cy-(parts.length?13:0),160);ctx.fillText(parts.join(' '),x,cy+12,160);
   }
   if(near()===i&&!aerial.has(index))icon('✦',x+61,y-42,39);
   if(wrong===i&&flash>0)icon('❌',x,y-47,37);
   if(index===32){
    rect(x-61,332,122,116,'#152c41',15);icon(i?'⚙️':String(dial),x,386,55);
   }else if(index===2&&i===1&&!entry()){
    oval(x,y+10,24,20,'#99528b');oval(x,y+15,22,16,'#fff9de');
    triangle(x,y+24,8,-14,'#fff9de');
    for(let n=-1;n<=1;n++)oval(x+n*11,y-17,7,15,'#48934a');
   }else if(index===14&&i===answer()&&targetIcon()==='🦁')cat(x,y+10);
   else icon(row()[i+1],x,y,Array.from(row()[i+1]).length>2?39:index===10||index===9?92:74);
  }
 }
 icon(stretch===39&&slot===total()-1?'🌅':index===24?'🏰':'🏮',1580,index===24?375:413,index===24?159:72);
 rect(1360,336,9,118,'#663d36');rect(1321,317,95,58,'#804632',8);icon('➜',1369,344,44);
 if(shield||index===18&&picked)oval(hero.x,hero.y-53,54,69,shield?'#8deeff94':'#fff59d8a');
 ctx.save();ctx.translate(hero.x,hero.y);ctx.scale(size,size);heroArt(ctx,hero,0,0,time,'boy');ctx.restore();
 if(carry)icon(carry,hero.x,hero.y-124,36);
 if(index===35&&picked)icon('🛒',hero.x,hero.y-17,84);
 for(const p of particles)if(p.life>0)rect(p.x,p.y,7,8,'#ffdf82',2);
 ctx.restore();
 ctx.restore();
 el('score').textContent='❤️ '+lives+'  🪙 '+coins+'  '+(slot+1)+'/'+total();
}
function resize(){
 width=Math.max(590,Math.min(1500,innerWidth/innerHeight*605));height=innerHeight/innerWidth*width;
 offset=(height-605)*.59;
 const scale=Math.min(2,devicePixelRatio);
 canvas.width=innerWidth*scale;canvas.height=innerHeight*scale;ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
}
let last=0,acc=0;
function frame(now       ){
 acc+=Math.min(.075,(now-last)/1000);last=now;
 while(acc>=dt){
  if(active)update();
  for(const p of particles)if(p.life>0){p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*810;}
  acc-=dt;
 }
 draw();requestAnimationFrame(frame);
}
const links=['agua','leon','luz','sol'];
const sampleStart=[9,14,17,22][links.indexOf(location.hash.slice(1))]??0;
routes.add(new Option(ui.mix,'-2'));
routes.add(new Option(ui.sample,'-1'));
for(let j=0;j<40;j++)routes.add(new Option(j+' · '+campaign.names[j+1],String(j)));
const selected=Number(new URLSearchParams(location.search).get('nivel'));
routes.value=new URLSearchParams(location.search).has('variedad')?'-2':location.hash?'-1':String(selected>=0&&selected<40?selected:0);
el('menu').onclick=()=>{bonus=false;overlay('intro',ui.title,ui.intro,ui.play);};
window.onresize=resize;resize();setup();overlay('intro',ui.title,ui.intro,ui.play);requestAnimationFrame(frame);

// Interludes between vocabulary rooms. One pattern per destination.
const patterns=[
 'cLrCc','wRlWl','+=^=+','^^^^^','LrLRc',
 '+^-^+','===-+','-++-=','^-=^+','+-^+-',
 '=++^=','clRlc','++=++','-=--+','^^+^^',
 '^+^+^','=^==^','rLLrc','^=++^','FLrFR',
 'fRlFl','-^-^-','+=+=+','cRcLc','=--=^',
 '++^-+','RrLlC','RLRrl','+-+-=','LlRLr',
 '^==^-','^^=^^','^++^^','-==-+','rLrLr',
 'lRrCl','+^^+^','cClRc','wWlRw','^+==^'
];
const motifs=['🏘️','🪷','🏘️','⛰️','🚪','🏛️','🧹','⌛','🔥','⛲','🌾','🏯','✝️','🌲','🪨','🛖','🗿','🦁','🏰','🐉','🌫️','🦇','🛏️','🎪','⚖️','🏠','💎','🧂','🌊','🌸','🏰','🏔️','🦅','🪦','🕸️','🌳','💤','🌹','🌊','🌟'];
let bonus=false,z=0,lane=0,rise=0,fall=0,air=0,progress=0,course=0,stun=0,best=0;
const depth=()=>campaign.depth.includes(stretch);
function bonusGuide(){return depth()?ui.slalom:ui.climb;}
function enterBonus(){
 keys.clear();bonus=true;z=lane=rise=fall=air=progress=stun=best=0;
 course=Math.floor(slot/5);jumpBuffer=0;
 el('guide').textContent=bonusGuide();el('target').textContent=motifs[stretch]+' '+(course+1)+'/5';speak(bonusGuide());
}
const mark=(i       )=>patterns[stretch][(i+course)%5];
function stepX(i       ){
 if(!i)return 100;
 if([3,14,15,31,32,36].includes(stretch))return [100,308,480,301,99,286][i];
 return 100+i*206;
}
function stepY(i       ){
 let h=0;for(let j=0;j<i;j++)h+=mark(j)==='^'?99:mark(j)==='+'?62:mark(j)==='-'?-41:0;
 return h;
}
function updateBonus(){
 time+=dt;
 const dir=Number(keys.has('right'))-Number(keys.has('left'));
 if(stun>0){stun-=dt;return;}
 if(jumpBuffer>0&&air<2){fall=630;air++;tone(360);}
 jumpBuffer=0;const previous=rise;fall-=1500*dt;rise+=fall*dt;
 if(depth()){
  if(rise<=0){fall=rise=air=0;}
  lane=Math.max(-1,Math.min(1,lane+dir*2.65*dt));
  z+=dt*(.74+stretch*.008)*(keys.has('use')?.42:1);
  if(z>=progress+1){
   const m=mark(progress);
   const bad=m==='w'||m==='W'?rise<29:m==='c'||m==='C'?Math.abs(lane)<.34&&rise<46:
    m==='F'||m==='f'?Math.abs(lane)<.5&&!keys.has('use'):m.toLowerCase()==='l'?lane<-.24&&rise<72:lane>.24&&rise<72;
   if(bad){z=progress;stun=.36;tone(100);return;}
   progress++;coins++;tone(620);
  }
 }else{
  lane=Math.max(-60,Math.min(1150,lane+dir*dt*282));
  if(fall<0)for(let i=5;i>=0;i--){
   const y=stepY(i);
   if(previous>=y&&rise<=y&&Math.abs(lane+100-stepX(i))<78){
    rise=y;air=fall=0;best=i;
    if(i>progress){progress=i;coins++;tone(560);}
    break;
   }
  }
  if(rise<stepY(best)-194){rise=stepY(best);lane=stepX(best)-100;fall=air=0;stun=.25;tone(130);}
 }
 if(progress>=5){bonus=false;keys.clear();advanceWord();}
}
function drawBonus(){
 ctx.save();ctx.translate(0,offset);landscape();
 if(depth()){
  const mid=width/2,edge=Math.min(455,width*.49);
  const boat=[1,38].includes(stretch);
  const xAt=(f       )=>mid+Math.sin(z*1.7+stretch)*edge*.23*(1-f);
  for(let j=0;j<105;j++){
   const f=j/100,x=xAt(f),w=edge*(.13+f*.94);
   rect(x-w,178+j*3.75,w*2,5,boat?'#2489a3':stretch===26?'#62556a':stretch===20?'#423749':'#cb8b54');
   if((j+Math.round(z*31))%10<3)for(const d of [-1,1])rect(x+d*w,178+j*3.75,5+f*9,5,'#ffedb1');
  }
  for(let i=4;i>=progress;i--){
   const f=1/(1+1.55*(i+1-z)),x=xAt(f),y=178+304*f,w=edge*(.13+.78*f);
   const m=mark(i);
   icon(motifs[stretch],x-w*1.26,y-40*f,113*f);
   if(m==='w'||m==='W')rect(x-w,y-18*f,2*w,26*f,'#aeedff',6);
   else icon(m.toLowerCase()==='c'?'📦':m.toLowerCase()==='f'?'🔥':stretch===17?'🦁':'🪨',x+(m.toLowerCase()==='l'?-.59:m.toLowerCase()==='r'?.59:0)*w,y-42*f,94*f);
  }
  const x=mid+lane*edge*.72,y=481-rise;
  oval(x,485,47,10,'#26353f66');
  if(boat||stretch===26)icon(boat?'🛶':'🛒',x,y-6,95);
  rect(x-21,y-52,15,53,'#412c36',7);rect(x+6,y-52,15,53,'#412c36',7);
  oval(x,y-62,35,36,'#d99a5a');oval(x,y-104,33,33,'#613738');
  oval(x-9,y-115,22,14,'#895036');rect(x-27,y-79,54,45,'#844934',12);rect(x-26,y-58,52,6,'#eba457');
 }else{
  const shift=Math.max(0,lane-width*.38);
  ctx.translate(-shift,Math.max(-40,rise*.95));
  for(let i=0;i<6;i++){
   const x=stepX(i),y=455-stepY(i);
   rect(x-74,y,148,31,'#58374b',8);rect(x-75,y,150,13,stretch===39?'#ffcd54':'#8ab758',6);
   if(i===5&&stretch===39){
    rect(x-66,y-172,132,172,'#ffe082',54);rect(x-53,y-159,106,159,'#fff4c1',46);
    for(let k=-2;k<=2;k++)rect(x+k*19,y-113,5,113,'#d69a2e');
    icon('⭐',x,y-142,46);
   }else if(i>progress)icon(i===5?motifs[stretch]:'🪙',x,y-49,i===5?81:38);
  }
  if(progress<5)icon('🔻',stepX(progress+1),355-stepY(progress+1),30);
  heroArt(ctx,{...hero,facing:keys.has('left')?-1:1,vx:keys.size?200:0},lane+100,455-rise,time,'boy');
 }
 ctx.restore();
}

// The vocabulary choice starts the activity. Only its physical goal clears the room.
const lamps=[683,1010,1320], friends=[687,1053], rails=[747,1148];
const birdHeight=(t       )=>310+102*Math.sin(3*t);
function finishRoom(){
 solved=true;burst(hero.x,hero.y-86);coins+=3;carry='';tone(820);
}
function actRoom(){
 if(solved)return;
 const x=hero.x;
 if(index===27&&!thrown&&Math.abs(x-friends[task])<94){thrown=x;charge=0;tone(410);}
 if(index===28&&!thrown&&x>=604&&x<=850){thrown=x;charge=0;carry='';tone(390);}
 if(index===33&&Math.abs(x-937)<115&&hero.y<=270&&hero.floor)finishRoom();
 if(index===34&&Math.abs(x-785)<125){
  if(Math.abs(birdHeight(age-power)-310)<46)finishRoom();else tone(160);
 }
 if(index===39&&Math.abs(x-friends[task])<99){
  burst(friends[task],350);if(++task===2)finishRoom();
 }
}
function tickRoom(t       ,wall                 ){
 const x=hero.x,y=hero.y;
 switch(index){
 case 27:
  if(thrown){
   charge+=dt;
   if(charge>=.27){burst(friends[task],267);thrown=0;if(++task===2){finishRoom();break;}}
  }
  wall(friends[task]+92);break;
 case 40:
  if(Math.abs(x-(550+charge))<158)charge+=dt*206;
  if(charge>=765)finishRoom();
  else wall(666+charge);
  break;
 case 25:{
  const target=lamps;
  if(Math.abs(x-target[task])<49&&y<388){
   burst(target[task],301);
   if(++task===target.length){finishRoom();break;}
  }
  wall(target[task]+62);break;
 }
 case 26:
  if(Math.abs(x-770)<122&&y<377&&!charge){
   charge=1;burst(894,310);if(++task===2)finishRoom();
  }
  if(hero.floor)charge=0;
  wall(877);break;
 case 28:
  if(thrown){
   charge+=dt;
   if(charge>=.72){thrown=0;finishRoom();}
  }
  wall(853);break;
 case 29:case 38:{
  const inside=Math.abs(x-810)<120&&hero.floor;
  if(inside&&(index===38?keys.has('use'):Math.abs(hero.vx)<6))charge+=dt;
  else if(index===29)charge=0;
  if(charge>=1.25)finishRoom();
  wall(922);break;
 }
 case 30:
  for(let i=0;i<5;i++)if(!(task&(1<<i))&&Math.hypot(x-660-142*i,y-383+(i%2?149:63))<131){
   task|=1<<i;coins++;burst(x,y-77);
  }
  if(task===31)finishRoom();
  else {let next=0;while(task&(1<<next))next++;wall(758+142*next);}
  break;
 case 31:
  if(task===2)finishRoom();else wall(task?1043:775);
  break;
 case 32:
  if(x>=808&&y<275)finishRoom();
  wall(960);break;
 case 33:wall(1045);break;
 case 34:wall(897);break;
 case 35:
  if(x>1248)finishRoom();
  else for(const pos of rails)if(x>=pos-25&&x<=pos+24&&y>414){
   hero.x=pos-165;hero.vx=0;shake=.2;tone(142);
  }
  break;
 case 36:
  if(x>=1150)finishRoom();
  else if(x>593&&t%3>1.85&&Math.abs(hero.vx)>15){hero.x=552;hero.vx=0;tone(110);shake=.2;}
  break;
 case 37:
  if(!task&&x>=650&&x<745&&hero.floor){task=1;charge=2;tone(450);}
  if(task){
   charge-=dt;
   if(charge<=0){task=0;hero.x=581;hero.vx=0;tone(160);}
   else if(x>1070&&hero.floor)finishRoom();
  }
  wall(1170);break;
 case 39:wall(friends[task]+110);break;
 }
}
function paintRoom(t       ){
 const x=hero.x;
 function bar(cx       ,level       ){
  rect(cx-84,214,168,24,'#32263a',11);rect(cx-78,220,156*Math.min(1,level),12,'#72efbc',6);
 }
 function person(px       ,py       ,awake        ){
  oval(px,py,32,6,'#30223455');
  rect(px-24,py-61,48,59,awake?'#32847d':'#a95d4c',15);
  oval(px,py-77,28,29,'#663432');oval(px,py-71,24,23,'#f5bf84');
  for(const n of [-1,1])oval(px+10*n,py-74,3,awake?5:1.5,'#332335');
  oval(px,py-60,5,3,'#a8553e');
 }
 function star(px       ,py       ){if(!solved)icon('✦',px,py+5*Math.sin(5*time),42);}
 function plate(px       ,on        ){rect(px-60,438,120,16,on?'#71f1a5':'#ffc357',6);}
 if(index===29&&charge>0)rect(camera,-offset,width,height,'rgba(19,16,74,'+Math.min(.68,charge*.55)+')');
 if(index===40&&!solved)rect(camera,-offset,width,height,'#0c1737cc');
 switch(index){
 case 40:{
  const cx=550+charge,cy=317+Math.sin(t*3)*42;
  icon('🏮',1310,340,82);
  if(!solved){
   for(let k=7;k>0;k--)oval(cx,cy,24*k,24*k,'#95ff9d1e');
   for(let k=7;k>0;k--)oval(cx-k*10,cy+Math.sin(k+t*6)*9,6-k*.6,6-k*.6,'#fff999');
   oval(cx,cy,15,17,'#ffea4c');oval(cx-9,cy-15,12,7,'#d7fdf2');oval(cx+9,cy-15,12,7,'#d7fdf2');
  }
  break;
 }
 case 25:
  for(let j=0;j<3;j++){
   const cx=lamps[j],cy=294+9*Math.sin(time*3+j);
   const tint                      ={'🔴':'#ff5d50','🔵':'#57adff','🟢':'#69dd66','⚪':'#ffffff','🟡':'#ffe557','⚫':'#41374c','🟠':'#ff9c35','🟣':'#ce79ff'};
   const light=tint[targetIcon()]||'#f9cb59';
   if(j<task){ctx.globalAlpha=.24;oval(cx,cy,85,85,light);ctx.globalAlpha=1;}
   rect(cx-3,95,6,cy-95,'#503644');rect(cx-40,cy-41,80,86,'#483247',19);
   rect(cx-34,cy-35,68,72,j<task?light:'#fff3c6',14);
   rect(cx-22,cy-20,9,31,'#ffffff99',4);
   if(j===task)icon('↑',cx,389,39);
  }break;
 case 26:
  plate(770,true);person(897,454-(solved?0:Math.abs(Math.sin(t*3.6))*118),true);
  for(let i=0;i<2;i++)icon(i<task?'⭐':'☆',742+i*53,258,43);
  break;
 case 27:
  if(thrown)icon('⭐',thrown+(friends[task]-thrown)*charge/.27,410-charge*530,42);
  star(friends[task]??0,214);
  for(let j=0;j<2;j++){
   const cx=friends[j];
   if(j>=task){
    rect(cx-2,280,4,104,'#56334a');oval(cx,267,41,50,j?'#fa9553':'#d75462');
    oval(cx-14,246,9,15,'#fff6de94');
   }
   person(cx,j<task?454:417,j<task);
  }break;
 case 28:
  rect(604,445,246,14,'#ffd64c',6);star(727,330);
  rect(978,365,174,60,'#96482e',9);rect(965,358,200,19,'#edb75c',7);
  for(const px of [1018,1111])oval(px,432,23,23,'#302a3a');
  if(thrown)icon(targetIcon(),thrown+(1065-thrown)*charge/.72,345-148*Math.sin(Math.PI*charge/.72),52);
  if(solved)icon(targetIcon(),1065,340,52);break;
 case 29:
  rect(888,267,39,187,'#663d35');oval(834,239,163,71,'#265748');oval(799,210,129,58,'#578b42');
  plate(810,solved);icon(solved?'🌙':'☀️',810,290+charge*49,62);
  if(!solved)bar(810,charge/1.25);break;
 case 30:
  for(let i=0;i<5;i++)if(!(task&(1<<i))){
   const cx=660+i*142,cy=i%2?234:320;
   oval(cx,cy,37,37,'#fff7c342');icon('🪙',cx,cy,56);
  }break;
 case 31:
  for(let i=0;i<2;i++)icon(i<task?'✨':'↓',710+i*277,293-i*48,54);break;
 case 32:
  rect(654,119,12,327,'#674342');icon(solved?'✨':'🔔',904,199,58);break;
 case 33:
  rect(873,187,155,82,'#fff5d6',12);icon(solved?'💚':'➕',950,227,52);star(859,201);break;
 case 34:{
  plate(785,true);
  const py=birdHeight(t);
  oval(983,310,60,60,Math.abs(py-310)<46?'#7af2aa':'#ffb859');
  oval(983,310,49,49,'#254054');icon('🕊️',983,solved?224:py,64);star(785,311);
  break;
 }
 case 35:
  rect(511,450,1060,10,'#474456');
  for(const px of rails){
   for(let i=0;i<4;i++)rect(px-21,440-i*15,42,15,i%2?'#f4d277':'#bd4539');
   icon('↑',px-96,339,44);
  }break;
 case 36:{
  const green=solved||t%3<1.85;
  rect(848,247,13,207,'#353445');rect(798,204,115,115,'#322e40',21);
  oval(855,261,43,43,green?'#52ce8e':'#ed5355');icon(green?'➜':'✋',855,260,47);
  rect(593,441,557,12,green?'#76e896':'#ef7164');break;
 }
 case 37:
  plate(684,!!task);plate(1104,solved);person(task?687:x-90,454,true);
  if(task&&!solved)bar(918,charge/2);break;
 case 38:person(859,454,solved);icon(solved?'💚':'❤️',859,314,56);star(755,361);
  if(!solved)bar(810,charge/1.25);break;
 case 39:
  for(let j=0;j<2;j++){person(friends[j],454,j<task);icon(j<task?'🥖':'✦',friends[j],309,51);}break;
 }
 if(picked&&!solved&&index!==35&&index!==40){
  const stops                      ={25:lamps[task]+85,26:910,27:friends[task]+85,28:912,29:968,30:1396,31:1090,32:1040,33:1080,34:1070,36:1200,37:1200,38:968,39:friends[task]+140,40:1415};
  const limit=stops[index]||1435;
  rect(limit,339,34,115,'#7f5340',9);icon('🔒',limit+17,327,49);
 }
}
