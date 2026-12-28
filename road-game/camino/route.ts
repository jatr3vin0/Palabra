import {encounters,patrol} from './encounters.ts'
import {pathHeartPrize} from './heart-prizes.ts'
import {impression,type Echo} from './effects.ts'
import {limitHearts,equipment,resolveHeartHit,wrongAnswer,tickGear,settleCoins,useHint,type ArmorInput} from './armor.ts';
export type Move='pushEnd'|'small'|'eitherRail'|'green'|'dash'|'duck'|'heal'|'slam'|'toss'|'surface'|'dive'|'miss'|'touch'|'wide'|'door'|'jump'|'press'|'dip'|'smash'|'deliver'|'shield';
export type Beat={z:number,x:number,art:string,move:Move,after:string,height:number};
export type Course={id:number,name:string,start:string,world:string,sections:string[],words:[string,string,string,Beat[]][],extras:[number,number,number,string,number?][]};
type Event=(name:string,param?:any)=>void;
const jumpObstacles=new Set(['branch','rail','web','crate','log','chain','stone','rock','stack','boards','sack','wagon'])
function harmfulContact(beat:Beat){
 return beat.move==='jump'&&jumpObstacles.has(beat.art)||['duck','smash','shield'].includes(beat.move)
}
export const length=28;
export const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x));
export const boatAt=(i:number,t:number)=>1.55*Math.sin(t*1.35+i);
export const ferry=(n:number,d:number,t:number)=>n>=10&&n<=14&&d>4.5?-boatAt(n,t):boatAt(n,t);
export const afloat=(z:number,x:number)=>z<680&&(z>=140&&z<420?Math.abs(x)<2.39&&!(x< -1.3&&Math.floor(z)%3!==0):Math.floor(z)%7>=5||Math.abs(x)>2.38);
export const logSink=(d:number,t:number)=>Math.pow((1+Math.cos(t*3.6+d))*.5,4);
export function run(course:Course,seed:number,send:Event,armor:ArmorInput={}){
 const wet=course.id===1;
 const maze=course.id===4;
 const wall=course.id===11;
 const s={jumpHeld:false,recoverUntil:0,flock:0,catchAt:-10,parryAt:-9,sample:"",sampleUntil:0,picking:false,paired:false,engaged:false,stopReason:'',echoes:[] as Echo[],wave:0,crossing:course.id===38,ferry:false,flowers:course.id===37,woods:course.id===35,ravine:course.id===34,snare:0,meadow:course.id===29,escaped:false,saltRoad:course.id===27,pushing:false,mine:course.id===26,racing:false,elapsed:0,hoist:0,tiny:false,high:false,fair:course.id===23,fog:course.id===20,front:false,valley:course.id===19,arena:0,counters:0,tested:false,crossed:false,guardian:false,lions:course.id===17,timeTrial:false,level:course.id,seed,wall,cart:false,quiet:0,...equipment(armor),maze,practice:false,cloak:0,light:0,held:0,hit:0,slamTime:0,sprint:0,huntDelay:0,hunt:0,inPocket:false,wet,dive:0,drained:false,drift:0,fast:0,ice:false,boat:false,trail:0,shot:0,aim:0,mount:false,x:0,z:0,vx:0,y:0,v:0,clock:0,n:0,phase:0,jumps:0,slam:false,brake:0,buffer:0,grace:0,delay:0,coins:0,
  shards:0,deaths:0,done:false,carry:'',effect:'',fx:0,slow:0,mask:0,loft:0,hop:0,awarded:0,pickedCoins:0,secret:0,workshop:false,well:false,planks:0,
  recall:false,notice:'',note:0,reported:[] as (boolean|null)[],footprints:[] as number[][]};
 limitHearts(s,send,course.id===4?2:Infinity)
 const raftX=(i:number,d:number)=>Math.sin(s.clock*1.56+i+(i>=10&&i<15&&d>=3?Math.PI:0))*1.78;
 const petal=()=>.5+.5*Math.sin(s.clock*2+s.n);
 const rain=()=>.5+.5*Math.cos(s.clock*1.63);
 const wind=()=>Math.sin((s.paired?s.enemyTime:s.clock)*2.31+s.n)*1.23;
 const seal=()=>[1.4,-1.4,0][s.counters]??0;
 const prides=s.lions?course.words.flatMap((_,i)=>(i>=10&&i<15||i>19?[1,-1]:[i%2?1:-1]).map((side,j)=>({z:i*28+4+j*8,side,spent:false}))):[];
 const paw=(p:{z:number,side:number})=>Math.sin(s.enemyTime*2.26+p.side*1.86+p.z*.38+seed*.05);
 const pickups=course.extras.map(([i,d,x,art,h])=>({z:i*length+d,x,art,h:h??0,taken:false}));
 for(let i=0;i<course.words.length;i++){
  const right=0,sign=(Math.imul(i+seed,2654435761)>>>8)&1?1:-1;
  for(let j=0;j<4;j++)pickups.push({z:i*length+1.1+j*1.5,x:sign*(3-j)*.46+right*j/3,art:'coin',h:.35,taken:false});
 }
 // Optional skill trails. Leap through the high feathers over the town,
 // then weave across the current to gather the ducklings on the next road.
 if(course.id<2)for(let i=0;i<course.words.length;i++){
  const x=(((i+seed)*7)%3-1)*1.5
  if(!wet){
   const leap=course.words[i][3].find(p=>p.move==='jump')
   if(leap||i%2===0){
    const d=leap?leap.z-1.3:6.5
    for(let j=-1;j<=1;j++)pickups.push({z:i*length+d+j*1.3,x:leap?.x??x,art:'feather',h:j?1.32:1.84,taken:false})
   }
  }else if(i>0&&i%2===0)pickups.push({z:i*length+5.5,x,art:'duckling',h:.14,taken:false})
 }
 const bonusBoxes=new Set<object>()
 const combat=encounters(s,send,collect,true)
 let ready=false
 function populate(){
  // Leave the middle lane and the takeoff for every mandatory move clear.
  // A high block is optional. Run under it or jump to knock out its gold.
  for(let i=3;i<course.words.length-1;i+=2){
   const side=((i+course.id*2)%4===1?1:-1)
   const art=['bug','bonusBrick','crate'][(i>>1)%3]
   const dist=[4,6,8,10,14,17,21].find(d=>!course.words[i][3].some(b=>Math.abs(b.z-d)<3)
    &&!prides.some(p=>Math.abs(p.z-i*length-d)<2.5)
    &&!pickups.some(p=>p.art!=='coin'&&Math.abs(p.z-i*length-d)<2))
   if(!dist)continue
   const p={z:i*length+dist,x:side*1.93,art,h:art==='bonusBrick'?2.14:0,taken:false}
   if(art==='crate')bonusBoxes.add(p)
   pickups.push(p)
  }
  ready=true
 }
 const flockX=(p:typeof pickups[number])=>p.art==='duckling'?p.x+(.32+.035*s.n)*Math.sin(s.clock*1.9+p.z):p.x
 const total=pickups.filter(p=>p.art==='coin').length;
 let solidContact:(typeof pickups)[number]|undefined
 function task(){return course.words[s.n]}
 function goal(){return task()[3].filter(b=>b.move!=='miss')[s.phase]}
 // skill: a fall, a crash or a skip. It is not a mistake with the Spanish word, so the host must not count it as one.
 function report(value:boolean|null,skill=false){s.reported.push(value);send('report',skill?[s.n,value,'skill']:[s.n,value]);}
 function hint(){if(goal()&&useHint(s)){send('speak',task()[1]);return true}return false}
 function reveal(){report(null);send('speak',task()[1])}
 function flash(note:string){s.note=1.6;s.notice=note}
 function collect(n:number){
  if(Math.floor((s.coins+n)/30)>Math.floor(s.coins/30)){const before=s.lives;s.lives++;if(s.lives>before)flash('30 monedas · Una vida más')}
  s.coins+=n;send('coin')
 }
 function gem(){if(s.shards>=3){s.coins+=5;return}s.shards++;flash('Fragmento de luz  '+s.shards+' / 3');send('gem')}
 function jump(){
  if(s.delay||s.done||s.picking)return;
  if(submitDecoy())return
  if(wet&&s.dive){s.dive=0;s.v=4;send('jump');return}
  if(s.carry&&(wall||s.crossing||s.meadow||s.fair||s.lions||s.valley||wet&&s.carry==='bread')&&goal()?.move==='toss'){
   const target=goal()!
   if(wet&&s.engaged&&target.z-(s.z-s.n*length)>5){flash('Acércate para lanzar');return}
   // A held button may correct a wide throw, never restart the arc.
   if(s.engaged&&s.shot>0){
    if(Math.abs(s.aim-target.x)>=1)s.aim=s.x
    return
   }
   s.shot=1.4;s.aim=s.x
   if(!s.fair)send('pop')
   return
  }
  if(s.jumps<2){s.v=s.jumps?6.7:7.3;s.jumps++;s.slam=false;s.grace=.14;send('jump')}
  else s.buffer=.1;
 }
 let reaching:Beat|undefined
 let submitted=false,attempt=false
 function down(){
  if(s.done||s.delay||s.picking)return
  if(submitDecoy())return
  submitted=true
  const step=goal()
  if(s.paired&&!s.picking&&step?.move==='press'&&step.z-(s.z-s.n*length)<=1.8)reaching=step
  if((wall||s.lions||s.valley||s.fair||s.meadow||s.crossing)&&s.engaged&&s.carry&&goal()?.move==='toss'){jump();return}
  if(wet&&!s.delay&&s.carry==='bread'&&goal()?.move==='toss'){jump();return}
  if(s.delay)return;
  s.brake=.64;if(s.y>.06)s.slamTime=.65;
  if(wet&&goal()?.move==='dive'&&s.y<.4){s.dive=2.5;send('water')}
  if(s.y>.06){s.slam=true;s.v=-13}
 }
 function resetBody(){s.pushing=false;s.wave=0;s.cart=false;s.y=s.v=s.jumps=s.brake=s.vx=s.buffer=s.grace=0;s.slam=false;s.ice=s.mount=s.drained=s.boat=false;s.shot=s.fast=s.dive=0}
 let wrongChoice:Beat|undefined
 function submitDecoy(){
  const choice=answerDecoy()
  if(!choice)return false
  if(maze&&s.engaged&&wrongChoice===choice)return true
  submitted=false
  wrongChoice=choice
  if(maze&&!s.engaged&&s.n===6&&!s.phase)s.practice=true
  loseAnswer()
  return true
 }
 function answerDecoy(){
  if(s.paired)return
  const target=goal()
  if(!target)return
  const distance=target.z-(s.z-s.n*length)
  if(distance>1.12||distance<-.65)return
  return task()[3].find(item=>item.move==='miss'&&item.z===target.z&&Math.abs(s.x-item.x)<.85&&Math.abs(s.x-item.x)<Math.abs(s.x-target.x))
 }

 let blocked=-1,blockedReason='',blockedBeat:Beat|undefined
 function block(z:number,why:string){
  if(blocked!==z||blockedReason!==why){send('impact',why);blocked=z;blockedReason=why}
  s.z=z-.85
  s.stopReason=why
 }
 function loseAnswer(){
  if(s.paired)return false
  report(false)
  if(course.id===4)s.trace=6
  const ended=wrongAnswer(s,send,task()[0])
  if(!ended)send('speak',task()[2])
  return ended
 }
 function answerBlock(z:number,why:string){
  if(s.paired){block(z,why);return}
  if(attempt&&loseAnswer())return
  if(!attempt&&!s.trace&&task()[3].some(b=>b.move==='miss'&&b.z===goal()?.z))why='Elige · '+task()[0]
  block(z,why)
 }
 function actionBarrier(beat:Beat,why:string){
  const z=s.n*length+beat.z
  if(s.paired||!harmfulContact(beat)){answerBlock(z,why);return}
  if(blockedBeat!==beat){
   blockedBeat=beat
   if(resolveHeartHit(s,send)==='ended')return
  }
  block(z,why)
 }
 const contactHits=new Set<string>()
 function contact(reason:string,obstacle:string|number=reason){
  const key=s.n+'/'+obstacle
  if(contactHits.has(key))return true
  const result=resolveHeartHit(s,send)
  contactHits.add(key)
  if(result==='heart')send('impact',reason)
  return result!=='ended'
 }
 function fail(danger='',damaging=false){
  const why=danger||(s.pushing?'Bloque fuera de ruta':'Ruta perdida')
  if(s.paired){
   if((danger||damaging)&&resolveHeartHit(s,send)==='ended')return
   send('impact',why);flash(why)
   s.hunt=0;s.wave=0;s.hit=.6;s.slow=.7
   if(s.pushing){s.x=0;s.vx=0}
   const b=goal()
   if(b)s.z=Math.min(s.z,s.n*length+b.z-1)
   return
  }
  const failedTrial=maze&&s.n===6&&!s.phase&&!s.practice
  if(failedTrial)s.practice=true
  if((danger||damaging||failedTrial)&&resolveHeartHit(s,send)==='ended'){report(false,true);return}
  s.light=s.held=s.hunt=s.sprint=s.cloak=s.slamTime=0;
  
  send('impact',why+' · Vuelve al inicio del tramo')
  report(false,true);send('bad');s.recall=!s.engaged;s.delay=s.engaged?0:1.35;s.phase=0;s.carry='';s.effect='';s.fx=s.mask=s.slow=0;
  s.z=length*s.n;s.x=0;contactHits.clear();resetBody();send('speak',task()[2])
 }
 function reward(b:Beat){
  blocked=-1;blockedBeat=undefined
  if(s.paired&&b.move==='press'&&task()[3].some(p=>p.move==='miss'&&p.z===b.z))send('autoPress')
  if(['smash','slam'].includes(b.move))send('shatter',b.move==='slam'?'¡Golpe!':'¡Roto!')
  impression(s,s.n,b.x,b.z,b.art,b.after||b.move);
  if(s.mine&&b.move==='press'&&['#2','#5'].includes(b.art)){
   const paid=Math.min(Number(b.art.slice(1)),s.coins);s.coins-=paid;flash('Pago · −'+paid)
  }
  s.phase++;if(course.id===4)s.trace=0;s.fx=1.5;s.effect=b.after;send('effect',b.after);
  switch(b.after){
   case 'rest':s.slow=2.4;break;
   case 'magnet':s.carry='magnet';break;
   case 'five':if(s.carry==='magnet'){if(s.crossing){s.carry='sack';flash('5 monedas para donar');send('coin')}else collect(5)};break;
   case 'blueDye':s.carry='blueDye';break;case 'aid':s.guardian=true;break;case 'ring':s.quiet=3;send('gem');break;
   case 'stone':case 'squareKey':case 'book':case 'medicine':case 'bigKey':case 'paper':case 'crest':case 'carrot':case 'ball':s.carry=b.after;break;case 'pad':s.v=7;send('jump');collect(3);break;case 'tiny':s.tiny=true;break;
   case 'race':s.racing=s.mine?s.x>=.68:s.x>1;if(s.mine)flash(s.racing?'Carrera · 23 s':'Paseo sin reloj');s.elapsed=0;break;
   case 'finish':if(s.racing){if(s.elapsed<23){collect(15);flash('¡Primero! +15')}else flash('Regreso al elevador');s.racing=false}break;
   case 'hoist':s.hoist=3;break;
   case 'shove':s.pushing=true;break;case 'lift':s.v=5;break;
   case 'coins':collect(3);break;
   case 'treasure':collect(7);break;
   case 'halt':s.quiet=4;break;
   case 'cart':s.cart=true;break;
   case 'gift':case 'mail':case 'linen':case 'jug':case 'dirty':case 'boards':case 'branch':case 'card':s.carry=b.after;break;
   case 'map':case 'dress':case 'child':case 'girl':case 'broom':case 'bandage':case 'honey':case 'film':case 'arrowKey':s.carry=b.after;break;
   case 'dash':s.sprint=2.5;break;
   case 'cape':s.cloak=2.9;s.v=5;break;
   case 'glide':s.v=1.5;break;
   case 'pursuit':s.hunt=4.2;s.huntDelay=1.5;flash('¡Huye!');break;
   case 'torch':s.light=3.4;break;
   case 'free':s.hunt=0;break;
   case 'bread':case 'cheese':case 'plant':case 'basket':case 'apple':case 'sheep':case 'dove':case 'boot':case 'ink':case 'seed':s.carry=b.after;break;
   case 'bounce':s.high=true;s.v=10.3;s.jumps=1;break;
   case 'drain':s.drained=true;break;
   case 'sail':case 'ride':s.fast=2.5;break;
   case 'horse':s.mount=true;s.fast=3;break;
   case 'ice':s.ice=true;break;
   case 'stop':s.ice=false;break;
   case 'cave':s.dive=4;break;
   case 'pot':case 'grape':case 'fish':case 'crown':case 'key':case 'yellow':case 'paint':s.carry=b.after;break;
   case 'strong':case 'aura':s.mask=4;break;
   case 'wind':s.v=9;s.jumps=1;break;
   case 'print':s.footprints.push([s.x,s.z]);break;
   case 'mud':s.slow=1.3;s.footprints.push([s.x,s.z]);break;
   case 'breeze':s.v=6;break;
   case 'step':s.v=4;break;
  }
  if((s.saltRoad||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&b.move==='pushEnd'){s.pushing=false;send('shatter','¡Placa activada!')}
  if(!goal()){
   if(s.crossing&&s.n===20&&s.carry==='sack'){flash('Donaste 5 monedas · Pista +1');s.hints++;send('burst','Donación')}
   const section=Math.floor(s.n/5)
   pathHeartPrize(s,section,s.n%5,Math.min(5,course.words.length-section*5),task()[0],send)
   if(s.fog)s.light=3;if(s.lions)s.quiet=1.05;report(true);s.carry='';collect(s.edge?2:1);send('good');s.awarded++;
  }
 }
 let lastVent=-1
 function waveCaughtUp(dt:number,dist:number,rate:number,gap:number){
  if(!s.front)return false
  s.wave+=dt*rate*s.stats.enemySlow
  // The wave can catch up but can't keep charging for a missed button.
  if(s.paired)s.wave=Math.min(dist+2,s.wave)
  if(s.wave<=dist+gap)return false
  fail('La ola te alcanzó')
  return true
 }
 function step(dt:number,axis:number,hold=false){
  if(s.done||s.picking)return
  if(s.paired&&!ready)populate()
  if(!s.y)combat.floor()
  if(s.hunt&&s.huntDelay>0)s.huntDelay=Math.max(0,s.huntDelay-dt)
  attempt=submitted;submitted=false
  if((wet||wall||s.lions||s.valley||s.fair||s.meadow||s.crossing)&&s.engaged&&s.shot>0&&goal()?.move==='toss')s.shot=Math.max(s.shot,.08+dt)
  s.stopReason="";s.clock+=dt;tickGear(s,dt);
  if(s.delay>0){s.delay=Math.max(0,s.delay-dt);if(s.delay<=0){s.recall=false;send('speak',task()[1])}return}
  for(const k of ['quiet','light','hit','slamTime','cloak','sprint','brake','buffer','grace','fx','note','slow','mask','fast','shot','trail'] as const)s[k]=Math.max(0,s[k]-dt);
  // The boost comes from the previous step. Waiting to line up must
  // never consume it and strand the runner at a gate he cannot re-arm.
  if(s.paired&&s.phase){
   const next=goal()?.move
   if(next==='dash')s.sprint=Math.max(s.sprint,.1)
   if(next==='shield'||next==='smash')s.mask=Math.max(s.mask,.1)
  }
  if(course.id===0&&!maze&&!wet&&!s.well&&s.z>=131&&s.z<238&&Math.abs(s.x)<.45&&s.y<.25&&!s.workshop){
   // A central gutter catches the player and returns them to a roof.
   s.hop=.21;s.v=4.4;s.jumps=1;s.slow=.24
  }
  const accel=s.saltRoad&&!s.y&&!s.brake&&Math.abs(s.x)<1.32?14:s.ice&&!s.brake?8:35;
  const dist=s.z%length,swim=s.dive>0;
  if(wet){
   if(!s.brake&&!(goal()?.move==="surface"&&s.dive))s.dive=Math.max(0,s.dive-dt);
   if(s.n>=15&&s.n<20&&!s.mount&&Math.abs(s.x)<.78&&dist<8)s.slow=.35;
   const ride=s.n>=5&&s.n<15&&dist<7;
   const boatX=ferry(s.n,dist,s.clock);
   if(afloat(s.z,s.x)&&!s.brake&&!s.y&&!s.ice&&!s.drained&&!s.mount)s.x+=Math.sin(s.z*.43)*dt*.54;
   s.boat=ride&&!swim&&s.y<.12&&Math.abs(s.x-boatX)<1.12;
   if(s.boat)s.x+=ferry(s.n,dist,s.clock+dt)-boatX;
   if(ride&&!s.boat&&Math.abs(s.x)<1&&s.y<.01&&!swim)s.slow=.2;
   if(s.n===22&&s.phase===1&&!s.dive)s.trail=.5;
   if(s.ice&&s.brake)s.vx*=.86;
  }
  // A lit hand acts on the nearby prop. Keep the tap while the
  // runner crosses to it, even if a steering thumb is still down.
  // Bind it to this one step, never a sign, jump or later press.
  if(s.paired&&!s.picking){
   const step=goal()
   if(step!==reaching)reaching=undefined
   if(step?.move==='press'&&step.z-dist<=1.8&&Math.abs(s.x-step.x)>=.9){
    // The original hand at a word choice is automatic, even if the
    // player still holds straight ahead after landing on the sign.
    if(hold||task()[3].some(p=>p.move==='miss'&&p.z===step.z))reaching=step
   }
   if(reaching)axis=clamp((reaching.x-s.x)*3-s.vx*.07,-1,1)
  }else reaching=undefined
  s.vx+=clamp(axis*(swim?3.5:5.15)-s.vx,-dt*accel,dt*accel);
  s.x=clamp(s.x+s.vx*dt,-2.56,2.56);
  
  if(s.crossing){
   const b=goal(),deep=s.n>=5&&s.n<20,raft=raftX(s.n,dist);
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.7&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0||s.pushing&&Math.abs(s.x)>1.3){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(dist<2.5&&hold)s.ferry=true;
   s.boat=deep&&(s.ferry||Math.abs(s.x-raft)<1.04||dist>=6);
   if(deep&&dist<6&&!s.y&&!s.boat){s.x=clamp(s.x+dt*.7*Math.cos(s.clock*3),-2.56,2.56);s.dive=.2}else s.dive=0;
   const stop=b?.move==='green'&&b.z-dist<2&&s.clock%4>=2.45;
   if(stop)s.stopReason='Espera la luz verde · Wait for green'
   s.z+=dt*(stop?0:s.hunt?6:hold||s.brake?1.65:s.slow?2.12:s.dive?2.37:s.ferry?2.8:3.31)
  }else
  if(s.flowers){
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0||s.pushing&&Math.abs(s.x)>1.3){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   const stage=s.n>=10&&s.n<15,left=dist>2.5&&dist<5.3&&s.x<1.22;
   if(left&&stage&&!s.y)s.x=clamp(s.x+2.1*dt*Math.cos(s.clock*Math.PI/3),-2.56,2.56);
   if(!s.paired&&left&&!stage&&!s.y&&petal()<.27&&!s.hit){s.slow=.94;s.hit=.72;s.v=5;send('water');flash('Flor cerrada · Salta')}
   if(left&&s.n>=5&&s.n<10&&s.x<-.8&&!s.y){s.v=8;s.jumps=1}
   const stop=hold&&dist<2.8||goal()?.move==='green'&&s.clock%4>=2.45&&goal()!.z-dist<2;
   if(stop)s.stopReason=hold&&dist<2.8?'Suelta Acción · Release to move':'Espera la luz verde · Wait for green'
   s.z+=dt*(stop?0:s.hunt?6:s.brake||hold?1.74:s.slow?2.2:s.x>1.22?3:3.71)
  }else
  if(s.woods){
   const b=goal(),burrow=dist<6&&(hold||s.brake)&&Math.abs(s.x)<1.6;
   if(burrow){s.dive=.46;if(s.n===15&&!s.secret){s.secret=1;collect(8);flash('¡Bajo las raíces!')}}
   else s.dive=Math.max(0,s.dive-dt);
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.7&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0||s.pushing&&Math.abs(s.x)>1.3){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(!s.paired&&(s.n>=5&&s.n<10||s.n>=20)&&dist<5){
    if(!s.quiet){send('buzz');s.quiet=4}
    if(dist>3.2&&!s.dive&&s.x>-.95&&s.y<.7&&!s.hit){s.hit=.68;if(contact('Enjambre')){s.slow=1.2;s.v=4;flash('Abejas · Cava o ve a la izquierda')}if(s.done)return}
   }
   s.z+=dt*(s.hunt?6:hold||s.brake?2.05:s.slow?2.35:s.secret&&s.n===15?2.8:Math.abs(s.x)<1.3?3.85:3.27)
  }else
  if(s.ravine){
   if(s.phase&&goal()?.move==='shield')s.mask=Math.max(s.mask,.15)
   const b=goal();
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.7&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0||s.pushing&&Math.abs(s.x)>1.3){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(!s.paired&&(s.n>=5&&s.n<=9||s.n>=20)&&dist>=3&&dist<4&&s.x<1&&!s.y&&!s.brake&&!hold&&!s.hit){if(!contact('Red · Pulsa Acción'))return;s.snare=1.65;s.hit=2.3;send('buzz')}
   if(s.snare){s.snare=hold||s.brake?0:Math.max(0,s.snare-dt);return}
   if(s.n>=10&&s.n<15&&dist>2&&dist<3&&Math.abs(s.x)<1&&!s.y&&!s.brake&&!hold){s.v=8;s.jumps=1}
   if(s.n===17&&s.x<-.8&&dist>3&&dist<5&&!s.y){if(!s.slow)flash('Barro · Salta');s.slow=2.5;s.hit=.3}
   s.z+=dt*(s.hunt||s.sprint?6:hold||s.brake?1.8:s.slow?1.9:s.x>1?3.04:4.15)
  }else
  if(s.meadow){
   if(s.phase&&goal()?.move==='shield')s.mask=Math.max(s.mask,.15)
   s.front=s.n>=11&&s.n<14&&!s.escaped;
   if(s.front&&Math.abs(s.x)>1&&s.y>.55){s.escaped=true;flash('¡Saliste por la cerca!');collect(5)}
   if(waveCaughtUp(dt,dist,3.46,6))return
   const b=goal(),low=Math.abs(s.x)<1.2,storm=s.n>=5&&s.n<20;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0||s.pushing&&Math.abs(s.x)>1.25){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   s.z+=dt*(s.hunt||s.sprint?6:hold||s.brake?1.8:s.front?4.5:low&&storm&&!s.y?rain()>.55?2.26:5.2:3.44)
  }else
  if(s.saltRoad){
   if(s.phase&&['shield','smash'].includes(goal()?.move||''))s.mask=Math.max(s.mask,.15)
   const b=goal(),slick=Math.abs(s.x)<1.32||s.n<5;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(!s.y&&slick&&!s.brake&&!hold&&dist<14)s.x=clamp(s.x+wind()*dt,-2.55,2.55);
   if(s.pushing&&Math.abs(s.x)>1.3){fail('Bloque fuera de ruta',true);return}
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   s.z+=dt*(s.hunt?6:s.brake||hold?1.85:s.slow?2.35:slick?4.25:3.13)
  }else
  if(s.mine){
   if(s.phase&&['shield','smash'].includes(goal()?.move||''))s.mask=Math.max(s.mask,.15);if(s.hoist>0){s.hoist=Math.max(0,s.hoist-dt);return}
   s.cart=s.n<10||s.n>=13&&s.n<=19;
   if(s.cart&&Math.abs(axis)<.02)s.x+=(Math.round(s.x/1.6)*1.6-s.x)*dt*3;
   if(s.racing)s.elapsed+=dt;
   if(s.n>=5&&s.n<=9&&dist>2&&dist<5){
    // A quiet brake lets the freight cross. Steering around it or
    // jumping clears the siding straight away, even on the last heart.
    if(s.paired){
     if(Math.abs(dist-4)<.5&&Math.abs(s.x-3*Math.sin(s.enemyTime*2))<.95&&!s.y&&s.v<=0)return
    }else if(!s.quiet){send('gem');s.quiet=2}
    if(!s.paired&&Math.abs(dist-4)<.5&&Math.abs(s.x-3*Math.sin(s.enemyTime*2))<.75&&!s.y&&!s.brake&&!s.hit){s.hit=.68;if(contact('Vagón · Frena o salta')){s.slow=2;send('buzz')}if(s.done)return}
   }
   const red=goal()?.move==='eitherRail'&&dist>6.5&&s.clock%4>=2.45;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(red)s.stopReason='Espera la luz verde · Wait for green'
   s.z+=dt*(red?0:s.hunt?6:s.brake||hold?1.6:s.slow?2.1:s.racing?(s.n===18&&s.y?8:5):s.n<5?3.4:s.cart?4.2:3.1)
  }else
  if(s.fair){
   s.cart=s.n>=10&&s.n<15;
   const b=goal();
   const above=s.n>=5&&s.n<10&&s.x>.85&&s.high;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(s.cart)s.x=clamp(s.x+.82*dt*Math.sin(s.z*.3),-2.56,2.56);
   if(!s.paired&&(s.n<5||s.cart)){
    const angle=s.enemyTime*1.76+s.n;
    if(Math.abs(Math.cos(angle))<.17&&!s.quiet){send('gem');s.quiet=1}
    if(dist>3&&dist<4&&Math.abs(s.x-1.94*Math.sin(angle))<.78&&!s.y&&!s.hit){s.hit=.6;if(contact(s.cart?'Pelota · Salta':'Puesto móvil · Salta')){s.slow=1.6;s.v=4;send('buzz')}if(s.done)return}
   }
   const red=b?.move==='green'&&s.clock%4>=2.45&&b.z-dist<2;
   if(red)s.stopReason='Espera la luz verde · Wait for green'
   s.z+=dt*(red?0:s.hunt?6:hold||s.brake?2:s.slow?2.35:s.cart?5.36:above?4.8:3.57)
  }else
  if(s.fog){
   const b=goal();
   if(s.engaged&&s.phase&&b?.move==='shield')s.mask=Math.max(s.mask,.15)
   s.front=s.n>=11&&s.n<=13;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   if(waveCaughtUp(dt,dist,3.4,5))return
   if(s.paired&&s.n>=15&&s.n<20&&dist>3&&dist<4&&lastVent!==s.n){
    lastVent=s.n
    if(s.y>.3)collect(3)
    else if(s.clock%4>2.45)send('guarded')
   }
   if(!s.paired&&s.n>=15&&s.n<20&&dist>3&&dist<4&&s.clock%4>2.45&&!s.y&&!s.hit){s.hit=.65;if(contact('Vapor · Salta')){s.v=5;s.slow=1;send('buzz')}if(s.done)return}
   const red=b?.move==='green'&&s.clock%4>=2.45&&b.z-dist<2.4;
   if(red)s.stopReason='Espera la luz verde · Wait for green'
   s.z+=dt*(red?0:s.hunt||s.sprint?6:hold||s.brake?1.9:s.slow?2.2:s.front?4.55:Math.abs(s.x)<.58&&s.n>=5&&s.n<10?5.3:3.96)
  }else
  if(s.valley){
   if(s.engaged&&s.phase&&['shield','smash'].includes(goal()?.move||''))s.mask=Math.max(s.mask,.15)
   if(s.arena){
    s.v-=19*dt;s.y=Math.max(0,s.y+dt*s.v);
    if(!s.y){s.v=0;s.jumps=0}
    const a=s.arena+=dt*s.stats.enemySlow;
    if(a>=1.5&&a<1.68&&!s.tested){
     s.tested=true;
     const safe=s.counters===0?s.x<-.8:s.counters===1?s.y>.48:hold||s.brake;
     if(!safe&&!(s.guardian&&s.brake)){
      // The shield holds this attack. A late dodge, jump or block
      // still releases it, with no loop of lost hearts.
      if(s.paired){s.arena=1.49;s.tested=false;return}
      if(contact(['Muévete a la izquierda','Salta la onda','Mantén Acción'][s.counters], 'arena/'+s.counters+'/'+Math.floor(s.clock/3))){
       s.arena=.01;s.tested=false;s.hit=.42;send('buzz');return
      }
      if(s.done)return
     }
     s.guardian=false;
    }
    if(a>=2){
     if(Math.abs(s.x-seal())<1&&s.y>.4)s.crossed=true;
     if(s.crossed&&Math.abs(s.x-seal())<1&&!s.y){s.counters++;s.arena=0;collect(8);send('gem');flash(s.counters===3?'¡El valle está libre!':'¡Sello recuperado!')}
     else if(a>6&&!s.paired){send('impact','Tiempo · Repite el sello');s.arena=.01;s.tested=s.crossed=false}
    }
    return
   }
   if(!goal()&&s.counters<3&&s.n===15+s.counters*2&&dist>=23){s.arena=.01;s.tested=s.crossed=false;s.v=s.y=s.jumps=0;return}
   const b=goal(),cave=s.n>=5&&s.n<10&&s.x<-.9;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(s.n<15&&dist>3&&dist<4&&!cave&&!s.y&&!s.brake&&!hold&&!s.mask&&Math.abs(s.x-Math.sin(s.enemyTime+s.n)*1.65)<1&&!s.hit){
    if(s.paired){s.hit=.7;s.parryAt=s.clock;send('guarded')}
    else {s.hit=.7;if(contact('Fuego · Salta o mantén Acción')){s.slow=1.3;s.v=4;send('buzz')}if(s.done)return}
   }
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   s.z+=dt*(s.cart?6:hold||s.brake?2.1:s.slow?2.3:s.sprint||s.hunt?5.9:cave?3.18:3.91)
  }else
  if(s.lions){
   if(s.engaged&&s.phase&&['shield','smash'].includes(goal()?.move||''))s.mask=Math.max(s.mask,.15)
   const b=goal(),stop=hold&&Math.abs(s.x)>2&&dist<6;
   if(b?.move==='heal'&&!(s.brake||hold))s.held=0;
   if(b?.move==='heal'&&Math.abs(b.x-s.x)<1&&b.z-dist<2.6&&(s.brake||hold))s.held+=dt;
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){
    if(s.paired){s.hunt=0;send('guarded')} // The chain reaches its limit.
    else{fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   }
   const high=s.n>=10&&s.n<15&&Math.abs(s.x)<.7||s.n>=15&&dist>12&&dist<19&&s.x<-.85;
   s.loft=high?.78:0;
   for(const p of prides){
    // Watchful promises a safe centre. The first lion of each
    // pair also stops short of the run into the chosen object.
    if(s.paired&&(s.x*p.side<1.22||!s.phase&&p.z%length===4))continue
    if(Math.abs(p.z-s.z)>.5||p.spent||high||s.y>.44||s.x*p.side<-.34||paw(p)<.54)continue;
    p.spent=true;
    if(s.quiet||s.mask){flash('¡A salvo!');s.quiet=0}
    else if(contact('León · Salta o cambia de lado',p.z)){
     s.hit=.45;s.slow=1.3;if(!s.paired)s.z-=1.5;if(!s.engaged)s.coins=Math.max(0,s.coins-2);flash(s.engaged?'Espera en el hueco':'Espera en el hueco · −2');send('buzz')
    }
    if(s.done)return
   }
   if(stop)s.stopReason='Suelta Acción · Release to move'
   s.z+=dt*(stop?0:s.cart?6.4:s.hunt||s.sprint?6:hold||s.brake?1.9:s.slow?2.6:4.16);
  }else
  if(wall){
   const high=s.n>=5&&s.n<10&&s.x<-.85;
   s.loft=high?1.1:0;
   const brake=hold||s.brake;
   const recess=Math.abs(s.x)>1.95&&s.n>=10;
   s.z+=dt*(s.cart?6.2:brake&&recess?.85:brake?2.35:s.slow?2.75:high?4.6:4.12);
  }else if(maze){
   if(s.hunt>0&&!s.huntDelay&&(s.hunt-=dt*s.stats.enemySlow)<=0){fail(s.pushing?'':'Te alcanzó el perseguidor',s.pushing);return}
   const upcoming=goal(),d=upcoming?upcoming.z-dist:99;
   const aligning=upcoming&&task()[3].some(b=>b.move==='miss'&&b.z===upcoming.z)&&d<5&&d>2;
   if(upcoming?.move==='heal'&&Math.abs(s.x-upcoming.x)<1&&d<2.2&&(hold||s.brake))s.held+=dt;
   s.z+=dt*(s.sprint?6.5:s.hunt?5.6:hold||s.brake?2.3:s.slow?2.7:aligning?3.25:4.55);
  }else s.z+=dt*(hold&&!s.well?1.35:s.brake?2.2:s.slow?3.1:wet?(s.fast||s.boat?6.2:s.dive?3.8:4.58):5.05);
  const priorY=s.y
  s.v-=19*dt;if(s.cloak&&s.v<-.85)s.v=-.85;s.y+=dt*s.v;
  if(s.y<=0){s.y=s.v=s.jumps=0;if(s.buffer){s.buffer=0;jump()}}
  if(course.id===0&&!maze&&!s.well&&!wet){
   const ramp=clamp((s.z-129)/9,0,1)*clamp((243-s.z)/11,0,1);
   s.loft=ramp*1.45; // (there was a hill on the left half of the road here: with real paving it looked like a broken road)
  }
  if(s.well){
   for(let i=0;i<3;i++)if(!(s.planks&(1<<i))&&Math.abs(s.z-(4+i*4))<.8&&s.y<.5&&(s.brake||s.slam)){
    s.planks|=1<<i;s.brake=0;s.slam=false;collect(3);send('wood')
   }
   if(s.z>15){
    if(s.planks===7)gem();else flash('Vuelve al camino · '+[1,2,4].filter(k=>s.planks&k).length+' / 3');
    s.well=false;s.z=s.secret;s.x=-1.4;resetBody();s.v=6;send('lift')
   }
   return
  }
  if(solidContact&&(solidContact.taken||Math.abs(s.z-solidContact.z)>1.4||Math.abs(s.x-solidContact.x)>.94||s.y>.32))solidContact=undefined
  // Reaching the prop after answering is a single action. No simulated
  // button press (which would also brake, slam or launch a projectile).
  const b=goal(),d=s.z-s.n*length
  const fetched=s.fair&&!s.n&&s.phase===2&&b?.art==='balloon'
  const auto=s.paired&&b?.move==='press'&&(fetched||task()[3].some(p=>p.move==='miss'&&p.z===b.z))
  // Resolve the intent at contact. It must not put the brakes on.
  if(b&&reaching===b)hold=true
  if(auto&&d>=b.z-1.2&&Math.abs(s.x-b.x)<1)hold=true
  for(const p of pickups){
   if(s.paired&&!p.taken&&p.art==='bug'){
    patrol(p,s.enemyTime,1.6)
    const close=Math.abs(p.z-s.z)<.65&&Math.abs(p.x-s.x)<.74
    if(close&&s.mask&&s.y<.6){p.taken=true;send('guarded');collect(2)}
    else combat.enemy(p,p.h,priorY,close)
    if(s.done)return
    continue
   }
   const px=wet&&(p.art==='buoyShard'||p.art==='raft')?ferry(Math.floor(p.z/28),p.z%28,s.clock):flockX(p);
   if(!p.taken&&p.art==='roller'&&Math.abs(p.z-s.z)<.54&&Math.abs(s.x)<2&&s.y<.65&&!s.quiet&&Math.abs(s.x-Math.sin((s.paired?s.enemyTime:s.clock)*2.8+p.z+seed*.3)*2.5)<1.05){
    p.taken=true
    // A low marble roller carries the cart up the parapet. Keep
    // the old arc, without a stun or damage in the middle of a word.
    if(s.paired){s.slow=1.2;s.v=4;s.jumps=1;send('jump');continue}
    if(contact('Rodillo · Salta o usa el borde',p.z)){s.slow=1.2;s.hit=.32;s.v=4;s.jumps=1;send('buzz')}if(s.done)return
   }
   if(!p.taken&&p.art==='pulse'&&Math.abs(p.z-s.z)<.48&&Math.abs(s.x-3.4*Math.sin(s.enemyTime*2.2+p.z))<.66&&s.y<.58){
    p.taken=true;
    // Keep the sheep's shield through the gardens. The volley can
    // touch it once, never charge the player for a second choice.
    if(maze&&s.paired&&s.n>2){s.parryAt=s.clock;send('guarded');continue}
    if(s.mask||s.edge){s.mask=0;flash('¡Bloqueado!')}else if(contact('Onda · Salta',p.z)){s.hit=.5;s.slow=1;if(!s.engaged)s.coins=Math.max(0,s.coins-2);flash(s.engaged?'Salta la onda':'−2 monedas');send('buzz')}
    if(s.done)return
   }
   if(p.taken||Math.abs(p.z-s.z)>.54||Math.abs(px-s.x)>.79)continue;
   let got=true;
   switch(p.art){
    case 'heartShop':if(!s.brake||s.coins<10||s.lives>=((s as {answerHearts?:number}).answerHearts??Infinity))continue;s.coins-=10;s.lives++;flash('Corazón · −10');break;case 'capGem':if(s.y<1)continue;gem();break;
    case 'rampGem':if(!s.loft)continue;gem();break;
    case 'bayGem':if(!s.brake)continue;gem();break;
    case 'hidden':case 'stairGem':if(!s.brake)continue;gem();s.inPocket=true;s.slow=1.9;break;
    case 'buoyShard':if(!s.boat)continue;gem();break;
    case 'hollow':if(!s.brake)continue;s.dive=.8;gem();break;
    case 'island':if(s.y>.5)continue;gem();break;
    case 'stone':if(!wet)continue
     if(s.y>.35){collect(2);flash('¡Salto! +2')}else if(!contact('Roca · Salta',p.z))return
     break;
    case 'raft':if(!wet||!s.boat)continue;collect(1);flash('¡A bordo! +1');break
    case 'log':if(s.y<.25&&logSink(p.z,s.clock)>.6){s.dive=.64;s.slow=.9;send('water')}else collect(1);break;
    case 'debris':if(s.y<.45&&!s.mount){if(!contact('Restos · Salta para evitarlos',p.z))return;s.slow=1.3}else collect(2);break;
    case 'feather':case 'duckling':
     if(!s.paired||Math.abs(s.y+.49-p.h)>.75)continue
     s.flock++;s.catchAt=s.clock
     if(wet)send('splash')
     else if(s.flock%3===0)send('gem')
     collect(wet?3:s.flock%3===0?2:1)
     break
    case 'coin':if(s.y>1.15)continue;s.pickedCoins++;combat.prize(1);break;
    case 'bonusBrick':
     if(!combat.bumped(p,p.h,priorY,1.45)&&s.y+1.45>=p.h&&s.v>0)combat.breakOpen(p,3)
     continue
    case 'crate':case 'stump':if(s.y>1.1)continue;
     if(s.paired&&(s.slam||s.v<0&&s.y>.2)){
      combat.breakOpen(p,2);combat.rebound();continue
     }
     if(bonusBoxes.has(p)){
      if(s.y>.2)continue
      if(hold||s.brake||s.mask)combat.breakOpen(p,3)
      else{
       p.taken=true;send('wood')
       combat.hurt()
       if(s.done)return
      }
      continue
     }
     if(s.y<.2&&!s.brake&&!hold&&!s.slam&&!s.mask){
      if(solidContact!==p){
       solidContact=p
       if(resolveHeartHit(s,send)==='ended')return
      }
      block(p.z,'Obstáculo · Salta o pulsa Acción');return
     }
     if(s.y>.2&&s.v<0)s.v=6;collect(2);send('wood');send('burst','¡Roto! +2 monedas');break;
    case 'ramp':if(s.y>.45)continue;s.v=6.4;s.jumps=1;send('jump');flash('¡Rampa!');break;
    case 'spring':if(s.y>.8)continue;s.v=10.8;s.jumps=1;send('jump');break;
    case 'shard':if(s.y<p.h-.58||(!maze&&p.z>150&&!s.workshop))continue;gem();break;
    case 'boards':if(s.y>.5||!(s.slam||s.brake||!course.id&&hold))continue;send('wood');s.brake=0;s.v=9.3;s.jumps=1;collect(3);if(s.n===5){s.workshop=true;flash('¡Taller secreto!')}break;
    case 'chest':if(!s.brake&&s.y<=.25&&!hold){block(p.z,'Cofre · Pulsa Acción o salta');return}if(s.y>.25)continue;send('burst','¡Tesoro! +6 monedas');impression(s,s.n,p.x,p.z%28,p.art,'open');collect(6);flash('Tesoro · +6');break;
    case 'well':if(!s.brake||s.y>.45)continue;s.secret=s.z;s.well=true;s.z=0;resetBody();send('well');break;
    case 'mana':{const before=s.lives++;if(s.lives>before)flash('Maná · Una vida más');send('gem');break}
    case 'bug':if(s.y>1.1)continue;if(s.v<0&&s.y>.18||s.slam){s.v=7.3;s.jumps=1;collect(3);send('pop')}else{if(!contact('Bicho · Salta',p.z))return;s.slow=.4;send('buzz')}break;
    case 'skylight':if(s.y>=.2)continue;if(!contact('Tragaluz · Salta',p.z))return;s.slow=.5;break;
    default:got=false;
   }
   p.taken=got;if(s.well)return;
  }
  if(!s.y)s.slam=false;

  if(blockedBeat&&(blockedBeat!==b||Math.abs(blockedBeat.x-s.x)>1.2||d<blockedBeat.z-1.4))blockedBeat=undefined
  if(b&&d>=b.z-1.12&&d<=b.z+.65){
   const choice=answerDecoy()
   // On the three-lane gate a correction can cross another instrument.
   // Count the initial approach once, then allow steering to the indicated lane.
   if(choice&&!(maze&&s.engaged&&wrongChoice&&s.trace)&&(choice!==wrongChoice||attempt)){
    wrongChoice=choice
    if(maze&&!s.engaged&&s.n===6&&!s.phase)s.practice=true
    if(loseAnswer())return
    attempt=false
   }else if(!choice&&!(maze&&s.engaged&&s.trace))wrongChoice=undefined
  }else wrongChoice=undefined

  if(b&&b.z-d<6&&b.z-d>0&&s.phase>0&&(s as any).called!==b){
   ;(s as any).called=b
   const cue=({press:'Pulsa Acción',jump:'Salta',duck:'Agáchate',dive:'Bucea',toss:'Lanza',slam:'Salta y baja',heal:'Mantén Acción'} as Record<string,string>)[b.move]
   if(cue&&!auto)send('callout',cue)
  }
  // The first marsh task is a safe lesson. Players can line up and retry a throw here.
  if(!s.engaged&&wet&&!s.n&&b&&d>=b.z-.24&&(!s.shot&&b.move==='toss'||Math.abs((b.move==='toss'?s.aim:s.x)-b.x)>=1)){
   s.z=b.z-.26;return
  }
  if(maze&&s.engaged&&b&&d>=b.z-.86){
   const gap=b.x-s.x
   if(Math.abs(gap)>=(['shield','smash','wide'].includes(b.move)?1.5:1)){
    answerBlock(s.n*length+b.z,task()[0]+' · '+(gap<0?'← Izquierda':'Derecha →'));return
   }
   // On the garden drums a jump is enough. Keep manual plunges,
   // but let a child strike the skin by coming down on it.
   if(s.paired&&b.art==='drum'&&b.move==='slam'&&d>=b.z-.24&&!s.slamTime&&s.y>.06){
    s.slamTime=.65;s.slam=true;s.v=-13
   }
   if(d>=b.z-.24&&b.move==='slam'&&(!s.slamTime||s.y>=.45)){
    if(s.slamTime&&s.v<0){s.z=s.n*length+b.z-.26;return}
    answerBlock(s.n*length+b.z,s.paired&&b.art==='drum'?'Salta':s.y>.06?'Pulsa Acción al caer':'Salta y pulsa Acción');s.z+=.59;return
   }
   if(d>=b.z-.24&&(b.move==='shield'||b.move==='smash')&&!s.mask){fail('Obstáculo · Usa Acción',true);return}
   if(d>=b.z-.24&&b.move==='dash'&&!s.sprint){fail('Obstáculo · Acelera',true);return}
  }
  if((wet||wall||s.lions||s.valley||s.fog||s.fair||s.mine||s.saltRoad||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&s.engaged&&b&&d>=b.z-.86){
   if((s.lions||s.valley||s.fog||s.fair||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&b.move==='dash'&&!s.sprint){fail('Obstáculo · Acelera',true);return}
   const range=['wide','shield','smash'].includes(b.move)?1.5:1
   const thrown=b.move==='toss'&&s.shot&&Math.abs(s.aim-b.x)<1
   if(!thrown&&!(b.move==='eitherRail'&&Math.abs(s.x)<.68)&&Math.abs(s.x-b.x)>=range){
    const choice=task()[3].find(m=>m.move==='miss'&&m.z===b.z&&Math.abs(s.x-m.x)<.9)
    if(!s.paired&&choice&&choice!==wrongChoice){wrongChoice=choice;report(false)}
    answerBlock(s.n*length+b.z,task()[0]+' · '+(s.x<b.x?'Derecha →':'← Izquierda'));return
   }
   if(!thrown&&b.move==='toss'){answerBlock(s.n*length+b.z,s.crossing?'Lanza a las ramas · Acción':s.meadow?'Apunta y lanza · Acción':s.fair?'Apunta al aro · Acción':s.lions||s.valley?'Lanza al carro · Acción':wall?'Lanza · Salta':s.n?'Lanza a la mesa · Acción':'Dar pan · Acción');return}
   if((s.lions||s.valley||s.fog||s.fair||s.mine||s.saltRoad||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&d>=b.z-.24){
    const cue=b.move==='door'&&s.y>=.8?'Entra sin saltar':b.move==='press'&&!hold&&!s.brake?'Pulsa Acción':b.move==='heal'&&s.held<=.34&&(!s.paired||d>=b.z+.48)?'Mantén Acción para curar':b.move==='jump'&&s.y<=.35?'Salta':b.move==='dip'&&s.y>=.35?'Baja al puente':''
    if(cue){actionBarrier(b,cue);if(!s.done)s.z+=.59;return}
   }
   if(b.move==='surface'&&d>=b.z-.24&&(s.dive>0||s.y<=.15)){answerBlock(s.n*length+b.z,'Sal a la superficie · Salta');s.z+=.59;return}
  }
  if(b&&course.id===0&&d>=b.z-1.05&&d<b.z+.65&&task()[3].some(m=>m.move==='miss'&&m.z===b.z)){
   const gap=b.x-s.x
   if(Math.abs(gap)>=1){
    const choice=task()[3].find(m=>m.move==='miss'&&m.z===b.z&&Math.abs(s.x-m.x)<.9)
    if(!s.paired&&choice&&choice!==wrongChoice){wrongChoice=choice;report(false)}
    const reason=!s.n?(s.x>.7?'Castillo cerrado':'Busca la casa'):task()[0]
    answerBlock(s.n*length+b.z,reason+' · '+(gap<0?'← Izquierda':'Derecha →'));s.z-=.22;return
   }
  }
  if(!course.id&&b&&d>=b.z-.86&&d<b.z+.65){
   const dx=b.x-s.x
   if(Math.abs(dx)>=(b.move==='wide'||b.move==='smash'||b.move==='shield'?1.5:1)){
    answerBlock(s.n*length+b.z,task()[0]+' · '+(dx<0?'← Izquierda':'Derecha →'));return
   }
   if(b.move==='jump'&&s.y<=.35&&s.v<=0||b.move==='press'&&!hold&&!s.brake){
    actionBarrier(b,task()[0]+' · '+(b.move==='jump'?'Salta':'Pulsa Acción'));return
   }
  }
  if(b&&d>=b.z-.24){
   const dx=Math.abs((b.move==='toss'?s.aim:s.x)-b.x);
   const wide=['wide','smash','shield'].includes(b.move);
   const miss=!s.paired&&task()[3].some(m=>m.move==='miss'&&m.z===b.z&&Math.abs(s.x-m.x)<.9);
   if(!s.engaged&&maze&&s.n===6&&!s.phase&&s.practice&&(miss||d>=b.z+.1&&dx>1)){s.phase=2;flash('Práctica · Sin premio');return}
   const ok=b.move==='small'?s.tiny:b.move==='dash'?s.sprint>0:b.move==='slam'?!!s.slamTime&&s.y<.45:b.move==='duck'?!!s.brake||hold||s.y>.85:b.move==='heal'?s.held>.34:b.move==='dive'?s.dive>0:b.move==='surface'?s.dive===0&&s.y>.15:b.move==='toss'?s.shot>0:b.move==='jump'?s.y>.35:b.move==='press'?!!s.brake||hold:b.move==='dip'?s.y<.35:
    b.move==='door'?s.y<.8:b.move==='shield'||b.move==='smash'?!!s.mask:b.move==='deliver'?!!s.carry:true;
   if(!miss&&(b.move==="eitherRail"&&Math.abs(s.x)<.68||dx<(wide?1.5:1))&&ok)reward(b);
   else if(miss||d>b.z+.65){
    if(!miss&&!ok&&dx<(wide?1.5:1)&&harmfulContact(b)){
     actionBarrier(b,b.move==='jump'?'Obstáculo · Salta':b.move==='duck'?'Túnel · Agáchate':'Obstáculo · Usa Acción')
     return
    }
    if(s.paired||!course.id||s.engaged&&!s.hunt&&!s.front&&!s.pushing&&['touch','door','dip','wide','press','jump','dive','duck','heal','deliver'].includes(b.move)){
     if((b.move==='smash'||b.move==='shield')&&!s.mask)s.mask=2; const reason=dx>=1?(s.x<b.x?'Derecha →':'← Izquierda'):b.move==='jump'?'Salta':b.move==='press'?'Pulsa Acción':b.move==='door'?'Entra sin saltar':'Inténtalo de nuevo'
     answerBlock(s.n*length+b.z,task()[0]+' · '+(dx<1?({duck:'Agáchate',dive:'Bucea',heal:'Mantén Acción',dip:'Pisa'} as Record<string,string>)[b.move]||reason:reason));return
    }
    const chargedDecoy=miss&&!!wrongChoice
    if(!s.engaged){if(!attempt||chargedDecoy||!loseAnswer())fail();return}
    if(!chargedDecoy&&loseAnswer())return
    s.hit=.5;s.slow=1;s.vx=clamp(s.x-b.x,-1,1)*3
    send('impact',task()[0]+' · Sin premio');send('bad');s.phase=task()[3].length;s.carry=''}
  }
  if(d>=length){
   if(goal()){fail();return}
   advance()
  }
 }
 function bypass(){
  if(!s.engaged||s.done||s.well||!goal())return
  report(false,true);send('impact','Omitido · Sin premio');s.z=(s.n+1)*length;s.x=0;s.carry='';s.arena=0;resetBody();advance()
 }
 function advance(){
   blocked=-1
   if(s.n===course.words.length-1||s.timeTrial&&s.n===18){s.done=true;settleCoins(s);send('win');return}
   s.ferry=false;s.tiny=false;s.pushing=false;s.wave=0;s.cart=false;s.n++;s.recoverUntil=Math.max(s.recoverUntil,s.clock+2.2);s.inPocket=false;s.hunt=s.sprint=s.held=0;s.phase=0;s.drained=s.mount=false;s.shot=s.dive=0;s.workshop=false;s.mask=0;s.footprints=[];reveal()
 }
 return {s,flockX,courseWords:course.words,bypass,raftX,petal,rain,wind,seal,prides,paw,hint,pickups,task,goal,step,jump,down,reveal,total};
}
