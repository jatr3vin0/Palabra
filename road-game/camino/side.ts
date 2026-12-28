import {encounters,patrol,sideSites} from './encounters.ts'
import {pathHeartPrize} from './heart-prizes.ts'
import {impression,type Echo} from './effects.ts'
import {limitHearts,equipment,resolveHeartHit,wrongAnswer,tickGear,settleCoins,useHint,type ArmorInput} from './armor.ts';
import {clamp} from './route.ts';
export type Point=[number,number,string,string,number?];
export type Prop=[number,number,string,number?];
export type Zone={name:string,width:number,spawn:number[],shelves:number[][],pits?:[number,number,string][],props:Prop[],words:[string,string,string,Point[]][]};
export type SidePath={id:number,name:string,start:string,world:string,sections:Zone[]};
export function platform(course:SidePath,seed:number,send:(event:string,data?:any)=>void,armor:ArmorInput={}){
 const peak=course.id===14,climb=course.id===3||course.id===31||course.id===32||course.id===36||peak||course.id===15;
 const s={dove:undefined as undefined|{x:number,y:number,to:[number,number],age:number},doves:0,helped:false,jumpHeld:false,recoverUntil:0,rescueAt:-10,rescueX:0,sample:"",sampleUntil:0,picking:false,stuck:false,paired:false,finishAfterFlight:false,engaged:false,ghost:0,echoes:[] as Echo[],level:course.id,city:course.id===39,trellis:course.id===36,sag:0,tombs:course.id===33,abyss:course.id===32,mounts:course.id===31,prison:course.id===30,promise:false,pulses:0,garden:course.id===28,loop:0,letters:'',roofs:course.id===25,trial:course.id===24,inn:course.id===22,cavern:course.id===21,palace:course.id===18,stopper:false,maul:course.id===16,counter:0,rails:[0,0],winch:0,shock:0,arbor:course.id===15,brace:false,fracture:new Map<number,number>(),burden:course.id===12,released:0,peak,roots:course.id===13,hill:course.id===12,stroll:false,cart:0,pair:0,...equipment(armor),work:course.id===10,travel:0,depart:0,fromY:0,halt:0,dug:false,bath:course.id===9,water:0,dive:0,stroke:0,highExit:false,raftY:0,forge:course.id===8,belt:0,jam:false,valves:0,frozen:false,twins:course.id===7,red:false,steady:false,wallTime:0,vehicle:'',dust:course.id===6,clean:0,drained:false,body:1,wind:0,court:course.id===5,locks:0,helmet:false,returnLift:0,bow:0,freed:false,climb,boost:0,boat:0,wall:0,aid:false,paint:[] as Point[],lift:false,x:0,y:0,vx:0,v:0,n:0,phase:0,clock:0,room:0,index:0,dir:1,ground:true,buffer:0,coyote:.09,jumps:0,
  coins:0,pickedCoins:0,shards:0,deaths:0,done:false,carry:'',delay:0,fx:0,notice:'',note:0,reported:[] as (boolean|null)[],
  pushed:0,charge:0,chaseDelay:0,chaser:-1,mirror:0,lit:false,hatch:false,light:0,throwX:0,throwY:0,projectile:'',safe:[0,0],checkpoint:[0,0],fall:0,
  awning:false,race:0,echo:0,ladder:0,stun:0,hold:0,stars:0,awarded:0,spent:0};
 limitHearts(s,send,course.id===2?2:Infinity)
 const shortcuts=[[24,0,1,49,0],[49,0,2,34,4],[34,4,4,24,0],[39,8,8,39,4],[24,4,16,57,0]];
 const zone=()=>course.sections[s.room],task=()=>zone().words[s.index];
 const goals=()=>task()[3].filter(p=>p[3]!=='wrong'&&p[3]!=='falseBlock'&&p[3]!=='other');
 // The start of a race is still the destination after a timeout.
 function raceStart(){
  const op=goal()?.[3]
  if(op!=='wait'&&op!=='timed')return false
  const next=goals()[s.phase+1]?.[3]
  return op==='wait'&&next==='dash'||op==='timed'&&next==='rush'
 }
 const goal=():Point=>{
  const a=goals()[s.phase];if(task()[0]==='fuego'&&!s.carry)return [zone().words[0][3][0][0],1.7,'fountain','refill'];
  if(a?.[3]==='exit'&&s.water)return [a[0],3,a[2],a[3]];
  if(a?.[3]==='choice'&&s.x<7)return [4,0,'chain','climb',4];
  if(a?.[3]==='winches'&&s.winch===1)return [a[4]!,4,a[2],a[3],a[0]];
  if(a?.[3]==='bird')return [a[0]+(s.paired&&(s.abyss||s.trellis||s.city)&&!s.n?.85:5)*Math.sin(s.clock*2),a[1],a[2],a[3]];
  return a?.[3]==='catch'?[a[0]+Math.sin(s.enemyTime*1.55)*(course.id===2?.65:1.8),...a.slice(1)] as Point:a
 };
 const guardX=(x:number)=>x+(s.locks&1?.38:1.51)*Math.sin(s.enemyTime*1.3+x)
 const tray=(x:number)=>Math.cos((s.paired&&(s.inn||s.mounts)?s.enemyTime:s.clock)*(s.paired&&s.mounts?.77:2.25)+x*.24);
 const shelves=()=>zone().shelves.filter(p=>p[3]===7&&(s.fracture.get(p[0])??Infinity)>s.clock||!p[3]&&(!s.twins||!s.red||s.room!==1||s.steady||tray(p[0])>-.4)||p[3]===5&&s.steady||p[3]===6&&s.wallTime>0||p[3]===1&&s.hatch||p[3]===2&&s.awning||p[3]===3&&s.lit||p[3]===4&&s.aid);
 const lampGuard=()=>s.paired&&(s.level===3&&s.n>=3||s.cavern&&s.n>=1||s.abyss&&s.n>=1)
 const fallY=(p:any)=>{const f=(s.enemyTime+seed*.31+p.x)%4.2;return f<2.7?p.opt:p.opt-(p.opt-p.y)*((f-2.7)/1.5)**2};
 const authoredCoins=new Set<object>()
 const items=course.sections.map((a,i)=>{
  const row=a.props.map(([x,y,art,opt])=>({x,y,art,opt,taken:false}));
  for(const prop of row)if(prop.art==='coin')authoredCoins.add(prop)
  for(let x=2+(i+seed)%3;x<a.width;x+=3){
   if(a.pits?.some(([l,r])=>l<x&&x<r)&&!a.shelves.some(([l,r])=>l<=x&&x<=r))continue;
   const shelf=a.shelves.filter(([l,r])=>l<=x&&x<=r).at(-1);
   row.push({x,y:(shelf?.[2]??0)+.65,art:'coin',opt:0,taken:false})
  }
  return row
 });
 if(climb)for(const [i,a] of course.sections.entries())for(const [l,r,h] of a.shelves){
   for(let j=l+1+seed%3;j<r;j+=4)if(!items[i].some(p=>Math.abs(j-p.x)<1&&p.y>h&&p.y<h+1))items[i].push({x:j,y:h+.65,art:'coin',opt:0,taken:false})
 }
 // Scatter small caches instead of tracing a route. Keep every coin a
 // separate pickup, on its own floor, including the coins on high shelves.
 for(const row of items){
  const caches=new Map<string,typeof row>()
  for(const p of row)if(p.art==='coin'&&!authoredCoins.has(p)){
   const key=p.y+':'+Math.floor(p.x/10)
   const cache=caches.get(key)??[]
   cache.push(p);caches.set(key,cache)
  }
  for(const cache of caches.values()){
   const x=cache[Math.floor(cache.length/2)].x
   for(const [i,p] of cache.entries()){
    p.x=x;p.y+=Math.min(.38,.14*i)
   }
  }
 }
 const combat=encounters(s,send,coin,false)
 const boxes=new Set(['crate','brick','bonusBrick','stack','cracked'])
 const added=new Set<object>()
 const crossed=new Set<object>()
 const pushStart=new Map<object,number>()
 let ready=false
 function populate(){
  for(const [i,a] of course.sections.entries())for(const spot of sideSites(a,i+course.id)){
   const p={...spot,opt:0,taken:false}
   items[i].push(p);added.add(p)
  }
  ready=true
 }
 function openBox(){
  if(!s.paired||s.picking||!s.ground||s.delay||s.done)return false
  const p=items[s.room].find(p=>!p.taken&&boxes.has(p.art)&&Math.abs(p.x-s.x)<1.12&&Math.abs(p.y-s.y)<.58)
  if(!p)return false
  combat.breakOpen(p,3);return true
 }
 const vent=(p:{x:number})=>(s.clock+seed*.29+p.x*.16)%5;
 const heat=(x:number)=>s.clean||s.room===4&&((s.valves&(x<45?1:x<75?2:4))||s.valves===7)||s.room===2&&s.jam&&x===23?0:(s.clock+x*.09+seed*.28)%4.1;
 const tide=()=>Math.cos(s.clock*1.64+seed*.3);
 const cage=(x:number)=>s.inn&&s.steady?1:s.stopper?0:(1+Math.sin(s.clock*1.8+(x===64?Math.PI:0)))*.5;
 const rakeX=(x:number)=>x+(s.halt?0:6*Math.sin((s.paired?s.enemyTime:s.clock)*1.65+x+seed*.12));
 const swingX=(x:number)=>x+(s.steady&&x===49?5:0)+Math.sin((s.paired?s.enemyTime:s.clock)*1.85+seed*.09+x)*((s.clean||s.steady)?2.1:5.3);
 const wrongButtons:Record<string,string>={
  land:'Aterriza sobre la plataforma',jump:'Salta',bounce:'Salta y cae encima',
  bump:'Golpea desde abajo',paint:'Salta para marcar la luz',catch:'Salta encima',
  crush:'Crece antes de romperlo',smash:'Salta y cae con fuerza',guard:'Busca la protección'
 }
 const total=items.flat().filter(p=>p.art==='coin').length;
 // skill: a fall, a crash, bad timing or a skip. It is not a mistake with the Spanish word.
 const report=(v:boolean|null,skill=false)=>{s.reported.push(v);send('report',skill?[s.n,v,'skill']:[s.n,v])}
 function hint(){if(goal()&&useHint(s)){send('speak',task()[1]);return true}return false}
 const reveal=()=>{report(null);send('speak',task()[1])};
 function position(x:number,y:number){
  s.safe=[x,y];s.x=x;s.y=y;s.boat=s.boost=s.ladder=s.v=s.vx=s.buffer=s.jumps=s.hold=0;s.ground=true;s.coyote=.1;
 }
 function load(){
  s.stopper=false;s.fracture.clear();s.brace=false;s.water=s.dive=0;s.red=s.room===1;s.steady=false;s.wallTime=0;s.clean=0;s.drained=false;s.aid=false;s.paint=[];position(zone().spawn[0],zone().spawn[1]);s.checkpoint=[s.x,s.y];s.lit=s.hatch=s.awning=false;s.index=s.phase=0;s.mirror=0;
 }
 load();
 function flash(t:string){s.note=1.45;s.notice=t}
 function coin(n:number){
  if(Math.floor(s.coins/30)<Math.floor((s.coins+n)/30)){const before=s.lives;s.lives++;if(s.lives>before)flash('Una vida más')}
  s.coins+=n;send('coin')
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
 function rejectAnswer(cue='',skill=false){
  if(s.paired){if(cue)refused(cue);return false}
  report(false,skill)
  if(course.id===2)s.trace=6
  const ended=wrongAnswer(s,send,task()[0])
  if(!ended){
   flash(cue||task()[2].split('.')[0])
   send('speak',task()[2])
  }
  return ended
 }
 function refused(cue:string){
  if(s.notice!==cue||!s.note)send('contact',cue)
  flash(cue)
 }
 let bank=0
 function miss(cost=false,reason='',fall=false,answer=false){
  if(s.delay||s.done||answer&&rejectAnswer('',!!reason))return;
  const damage=cost?resolveHeartHit(s,send,fall):null
  if(damage==='ended')return
  if(s.paired&&answer){
   // Keep the last earned step. Give a mistimed throw back to the hand.
   if(s.belt)s.belt=goal()[0]
   if(s.race<0||reason==='Se apagó el botón'||reason==='Se agotó el tiempo'){
    s.race=0;s.phase=Math.max(0,s.phase-1);s.charge=0
   }
   if(reason)refused(reason)
   return
  }
  if(s.paired&&fall){
   const [x,y]=s.safe
   bank=Math.sign(s.x-x)||Math.sign(s.vx)
   // Back off one stride without changing floors or crossing another pit.
   let dry=x
   for(let i=1;i<=6;i++){
    const u=x-bank*.22*i
    if(u<.5||u>zone().width-.5||floor(u,y)!==y||floor(u-bank*.45,y)!==y)break
    dry=u
   }
   if(course.id===2&&!s.room&&s.rescueAt<0){
    s.rescueAt=s.clock;s.rescueX=s.x
    send('splash')
   }
   position(dry,y);s.delay=.35;s.chaser=-1
   send('impact',reason);return
  }
  if(s.paired&&cost){
   if(s.chaser>=0)s.chaser=Math.max(0,s.x-5)
   s.chaseDelay=1.2;send('impact',reason);return
  }
  if(damage==='revive'||damage==='shield'&&fall){
   report(false,true);position(s.safe[0],s.safe[1]);s.delay=.4;return
  }
  send('impact',(reason||(s.y< -1?'Caída':task()[2].split('.')[0]))+' · Vuelve al punto seguro')
  s.cart=s.pair=s.belt=s.dive=0;s.frozen=false;s.body=1;s.aid=true;if(!answer)report(false,true);send('bad');s.delay=s.engaged?0:1.25;send('speak',task()[2]);
  if(task()[0]==='silla')s.hatch=false;
  s.carry='';
  if(task()[0]==='fuego'){s.checkpoint=[zone().words[0][3][0][0],1.7]}
  s.pushed=s.charge=s.echo=s.race=0;s.phase=0;s.chaser=-1;s.projectile='';
  contactHits.clear();position(s.checkpoint[0],s.checkpoint[1])
 }
 function earn(){
  const point=goal();impression(s,s.room,point[0]+s.pushed,point[1],point[2],point[3]);
  if(goal()[3]==='paint')s.paint.push(goal());s.fx=.44;send('good');if(goal()[3]==='throw')s.awning=true;s.phase++;if(course.id===2)s.trace=0;s.pushed=s.hold=s.charge=0;
  if(goal())return;if(s.inn)s.halt=2;if(s.cavern)s.stun=3;if(s.arbor)s.brace=true;
  pathHeartPrize(s,s.room,s.index,zone().words.length,task()[0],send)
  s.body=1;s.stroll=false;if(s.dust||s.forge||s.roots)s.clean=Math.max(s.clean,2.6);report(true);coin(s.edge?2:1);s.awarded++;s.phase=0;s.recoverUntil=Math.max(s.recoverUntil,s.clock+2.2);
  advance()
 }
 function bypass(){
  if(!s.engaged||s.done)return
  report(false,true);s.phase=s.pushed=s.hold=s.charge=s.belt=s.race=s.cart=s.pair=0;s.carry=s.projectile='';s.frozen=false;s.body=1
  advance()
 }
 // The last chapter can be a playable scene. Award its coins and stars
 // only once, after the pilot has landed and still has a heart.
 function finish(){
  if(s.done)return
  s.done=true;s.stars=s.shards===3&&s.deaths<=1?3:s.pickedCoins>=.7*total?2:1
  settleCoins(s);send('win')
 }
 function advance(){
  if(task()[0]!=='agua')s.carry='';
  s.chaser=-1;
  if(s.index+1===zone().words.length){
   if(s.room===course.sections.length-1){
    if(!s.finishAfterFlight)finish();return
   }
   s.room++;load();flash(zone().name)
  }else{
   s.index++;
   const f=floor(s.x,s.y+.1);if(f>=0)s.checkpoint=[s.x,f];
  }
  s.n++;reveal()
 }
 // Every time a race against the clock has to be run again it lasts longer (a third more, up to
 // double), so that nobody can be stuck on one for ever.
 const again=new Map<string,number>()
 function clockFor(seconds:number){
  const key=s.n+'-'+s.phase,n=again.get(key)??0
  again.set(key,n+1)
  return seconds*(1+Math.min(3,n)/3)
 }
 function floor(x:number,y:number){
  let top=zone().pits?.some(([a,b])=>x>a&&x<b)?-10:0;
  for(const [a,b,h] of shelves())if(x>=a-.2&&x<=b+.2&&y>=h-.04&&h>top)top=h;
  return top
 }
 function gem(){if(s.shards>=3){s.coins+=5;return}s.shards++;send('gem');flash('Fragmento de luz  '+s.shards+'/3')}
 function near(x:number,y:number,r=1.23){return Math.abs(s.x-x)<r&&Math.abs(s.y-y)<1.1}
 // Even a tap should clear a standard two-unit ledge. A long press
 // still gives the full arc, and releasing a boost still trims it.
 function releaseJump(){if(s.jumps&&s.v>4&&!((s.work||s.peak||s.maul||s.cavern||s.abyss||s.trellis)&&s.paired&&!s.n))s.v*=s.jumps===1&&s.v<=11.7?.9:.79}
 function jump(){if(!s.delay&&!s.done&&!s.picking){
  // From the top of the water he leaps out onto the ledge above. A swimming stroke never reached it: whoever fell in
  // under the palm of road 10 could not get out any more.
  if(s.bath&&s.paired&&s.water&&s.ground&&s.y>=s.water-.1&&goal()[1]-s.y>.94){
   s.v=Math.min(21,Math.sqrt(48*(footing().y-s.y+.6)));s.y=s.water+.08;s.ground=false;s.dive=s.stroke=s.jumps=0;send('jump');return
  }
  if(s.water&&s.y<s.water+.2){s.dive=0;s.stroke=.68;s.v=s.garden?12:7.3;if(s.garden){s.jumps=1;s.ground=false;}return}s.buffer=.13}}
 /** Standing still: a hop or a step takes a little of it away, never all (a child who fidgets waited beside a bed for minutes). */
 function rest(dt:number){s.charge=s.paired?Math.max(0,s.charge-dt*.4):0}
 let requestedCage=-1
 function down(){
  // (s.loop: a second tap on the raft used to send it back to the start, again and again)
  // (s.cart: a second tap on the cart dropped him through the rail, and it then pushed against a post for ever: road 15)
  if(s.done||s.picking||s.delay||s.ladder||s.boat||s.loop||s.cart||s.clock<s.sampleUntil||openBox())return;
  const [x,y,k,op,arg]=goal();
  if(s.paired&&op==='bird'&&!near(x,y)&&Math.abs(y-s.y)<1.1)return
  if(op==='either'&&near(99,3)){s.carry='sunflower';earn();return}
  if(s.belt){if(Math.abs(s.belt-arg!)<1.55){s.jam=true;s.belt=0;earn()}else{miss(false,s.belt<arg!?'Demasiado pronto':'Demasiado tarde',false,true)};return}
  if((course.id===3||peak||course.id===15||s.maul||s.palace||s.cavern||s.inn)&&op==='toss'&&s.carry&&Math.abs(s.x-arg!)>=1.4&&Math.abs(s.y-y)<.8){refused(s.x<arg!?'Ve a la raya →':'← Ve a la raya');return}
  if(op==='toss'&&Math.abs(s.x-arg!)<1.4&&Math.abs(s.y-y)<.8&&s.carry){
   s.projectile=peak?'linen':(s.city||s.trellis||s.abyss||s.prison||s.maul||s.palace||s.cavern||s.garden)?s.carry:'plate';s.throwX=s.x;s.throwY=s.y+1;s.carry='';return
  }
  // From a ledge above, the lit button means "drop": thrown from there it flew over the target and came back, for ever.
  if(s.helped&&op==='throw'&&s.ground&&s.y-y>1.2){s.y-=.25;s.ground=false;s.v=-2;return}
  if(op==='throw'&&["sack","net","ball"].includes(s.carry)&&x-s.x>0&&x-s.x<10){
   s.projectile=s.carry;s.throwX=s.x;s.throwY=s.y+1;s.carry='';return
  }
  if(!s.paired&&!s.phase&&task()[3].some(([a,b,,move])=>['wrong','other'].includes(move)&&near(a,b)&&Math.hypot(a-s.x,b-s.y)<Math.hypot(x-s.x,y-s.y))){
   selectedPush=-1
   rejectAnswer()
   return
  }
  if(op==='winches'&&(near(72,2)||near(92,4))){
    s.winch|=s.x<80?1:2;
    if(s.winch===3){s.steady=true;earn()}else flash('Otra palanca');return
  }
  if(near(x,y)){
   if(course.id===2&&s.engaged&&!s.paired&&!s.phase&&op==='push'){selectedPush=s.n;return}
   switch(op){
    case 'loop':s.loop=.01;s.buffer=0;return;
    case 'spell':s.letters+=k;if(!s.paired)flash(s.letters);if(s.letters===(s.prison?'SUR':'LUZ'))coin(9);break;
    case 'promise':s.promise=true;break;case 'keyGate':
     // (whoever laid the key on its stand by mistake stood before the closed gate for ever: the lights never lead back to the stand)
     if(!s.promise&&!s.paired){refused('Recupera la llave en la base');return}
     s.promise=false
     if(s.paired)for(const p of items[s.room])if(p.art==='lock'&&p.x===x&&p.y===y){p.taken=true;send('bell')}
     break;
    case 'fork':s.lift=true;s.ladder=arg!;s.x=x;return;
    case 'transfer':s.pair=1;s.x=x;return;
    case 'pay':if(s.carry==='ticket')break;if(s.coins-s.spent<arg!){refused('Te faltan monedas');return}s.spent+=arg!;s.carry='ticket';break;
    case 'railRun':s.cart=arg!;s.x=x;s.depart=x;s.fromY=y;s.rails=[x+(arg!-x)*.32,x+(arg!-x)*.73];return;
    case 'soar':s.travel=arg!;s.depart=s.x;s.fromY=y;s.vehicle='cape';return;
    case 'shutter':
     s.hatch=true
     if(s.roofs&&s.paired&&!s.n){s.lift=true;s.ladder=4;s.x=x;send('bell')}
     break;
    case 'healHeart':{const before=s.lives++;if(s.lives>before)flash('¡Corazón! +1');break}
    case 'cage':
     if(cage(x)>.23){
      if(s.paired){if(requestedCage!==x)send('bell');requestedCage=x}
      else refused('Espera la cabina')
      return
     }
     requestedCage=-1;s.ladder=arg!;s.lift=true;s.x=x;return;
    case 'take':s.carry=k;break;
    case 'slide':case 'swing':s.travel=arg!;s.depart=s.x;s.fromY=s.y;s.vehicle=op;return;
    case 'dig':if(!s.dug){s.dug=true;gem();coin(6)}break;
    case 'scan':s.halt=3;break;
    case 'halt':s.halt=7;break;
    case 'drink':if(!s.carry){refused('Recoge la bebida primero');return}coin(2);break;
    case 'vanish':s.ghost=clockFor(9);break;
    case 'stroll':s.stroll=true;break;
    case 'grapple':s.travel=arg!;s.depart=s.x;s.fromY=s.y;s.vehicle=op;return;
    case 'flood':s.water=3;s.dive=0;break;
    case 'either':s.carry=k;break;
    case 'exit':case 'air':break;
    case 'route':if(s.dir>0)s.water=0;else s.highExit=true;break;
    case 'dive':s.carry=k;if(k==='chest')coin(9);break;
    case 'spout':if(s.y>.5){refused('Baja a la base del chorro');return}s.ladder=arg!;s.x=x;return;
    case 'board':if(!s.paired&&tide()<.08){refused('Espera la balsa');return}if(s.paired)send('splash');s.raftY=y;s.vehicle=k;s.boat=arg!;s.x=x;s.y=y;return;
    case 'date':s.x=x;s.lift=true;s.ladder=arg!;return;
    case 'belt':s.belt=x;s.carry='';return;
    case 'freeze':s.frozen=true;break;
    case 'stop':s.frozen=false;s.vx=0;break;
    case 'valve':s.valves|=arg!;break;
    case 'cool':if(s.valves!==7){refused('Abre las tres válvulas');return}s.clean=25;break;
    case 'swap':s.red=!!arg;flash(s.red?'Pasión':'Paciencia');break;
    case 'balance':s.steady=true;s.carry='';break;
    case 'timed':s.wallTime=clockFor(7);break;
    case 'clock':if(s.clock%2>1){refused('Espera la campanada');return}break;
    case 'settle':s.clean=12;s.carry='';if(s.room===4){const p=items[s.room].find(p=>p.art==='washTile');if(p&&!p.taken){p.taken=true;gem()}}break;
    case 'drain':s.water=0;s.dive=0;s.drained=true;break;
    case 'giant':s.body=1.9;break;
    case 'tiny':s.body=.46;break;
    case 'float':s.x=x;s.carry='balloon';s.ladder=arg!;return;
    case 'refill':s.carry='water';flash('Cubeta llena');return;
    case 'link':s.carry='chain';coin(5);break;
    case 'sweep':if(!s.dust&&s.carry!=='broom'){refused('Recoge la escoba');return}s.v=5;break;
    case 'latch':s.locks|=arg!;flash('Paso abierto');break;
    case 'bow':if(s.bow)return;s.bow=.55;break;
    case 'free':s.freed=true;coin(8);flash('¡Músico libre!');break;
    case 'choice':s.lift=true;s.x=x;s.ladder=arg!;return;
    case 'protect':s.helmet=true;break;
    case 'stool':if(s.carry!=='stool'){refused('Trae el taburete');return}s.carry='';s.locks|=64;break;
    case 'stamp':s.carry='sealed';break;
    case 'open':coin(5);flash('¡Tesoro!');break;
    case 'mix':s.carry='purple';break;
    case 'power':s.carry=k==='egg'?'meal':k;flash('¡Fuerza de miel!');break;
    case 'dish':s.carry='plate';flash('Plato lleno');break;
    case 'rescue':if(s.paired&&s.projectile)return;s.projectile='star';s.throwX=x;s.throwY=y;return;
    case 'bird':if(peak&&Math.cos(s.clock*2)<-.3){refused('Espera la ventana');return}break;case 'plant':break;
    case 'blast':s.projectile='sparkBomb';s.throwX=x;s.throwY=y+1;return;
    case 'ferry':s.vehicle=k;s.boat=arg!;s.x=x;s.y=y;return;
    case 'climb':s.ladder=arg!;s.lift=k==='lift';s.x=x;return;
    case 'fill':s.carry='water';break;
    case 'serve':case 'pour':case 'unlock':case 'fragile':
     if(!s.carry){refused(op==='unlock'?'Trae la llave':op==='pour'?'Recoge lo que vas a verter':'Recoge lo que vas a entregar');return}flash(op==='pour'?'¡Fuego apagado!':op==='unlock'?'¡Arco abierto!':'¡Entregado!');break;
    case 'light':s.lit=true;break;
    case 'use':if(s.paired&&s.work&&!s.n)s.halt=3;break;
    case 'chase':if(s.arbor||s.mounts||s.abyss||s.tombs||s.city)s.checkpoint=[x,y];s.chaser=Math.max(0,s.x-4);s.chaseDelay=2;flash('¡Corre! →');break;
    case 'warp':s.mirror=12;position(arg!,0);break;
    case 'buy':if(s.coins-s.spent<arg!){refused('Te faltan monedas');return}s.spent+=arg!;s.carry='basket';flash('Cesta · −3');break;
    case 'thaw':flash('¡Se derrite el hielo!');s.lit=true;break;
    case 'pull':
     // Keep holding the bandage for its full animation on one tap.
     // Leaving the patient still breaks contact and resets the wrap.
     s.hold=s.paired&&arg?arg+.04:.55;return;
    default:{
     const cue=wrongButtons[op]
     if(cue){rejectAnswer(cue);return}
     const condition=op==='toss'||op==='throw'?'Recoge el objeto y apunta antes de lanzar':op==='push'?'Empuja caminando':op==='wait'||op==='release'?'Quédate aquí sin pulsar':
      op==='traffic'?'Cruza cuando esté verde':op==='echo'?'Salta dos veces':['waveJump','gavel','quake','bossLatch'].includes(op)?'Espera la señal y salta':op==='sneak'?'Usa la máscara para pasar':op==='crawl'?'Encógete antes de pasar':op==='dash'||op==='rush'?'Corre hacia la salida':'Completa el movimiento indicado'
     refused(condition)
     return
    }
   }
   earn();return
  }
  if(s.court&&s.ground&&s.dir<0){
   for(const [px,py,mask,ox,oy] of shortcuts)if(s.locks&mask&&near(px,py,.75)&&Math.abs(x-s.x)>2){
    position(ox,oy);s.dir=1;flash('Atajo del patio');return
   }
  }
  for(const p of items[s.room]){
   if(s.roofs&&p.art==='stairs'&&near(p.x,6)){position(p.x,0);return}
   if(s.garden&&p.art==='stairs'&&near(p.x,0)){position(p.x,3);return}
   if(s.inn&&p.art==='stairs'&&near(p.x,3)){position(s.x,0);return}
   if(p.taken||!near(p.x,p.y))continue;
   if(s.roofs&&p.art==='stairs'){position(p.x,6);return}
   if(s.roofs&&p.art==='fountain'){p.taken=true;s.hints++;flash('Fuente · Pista +1');send('good');return}
   if(s.roofs&&p.art==='awning'&&tray(p.x)<=0){flash('Espera el toldo verde');return}
   if(s.roofs&&p.art==='portalV'&&!s.steady&&s.room!==4){flash('Equilibra el balcón primero');return}
   if(s.roofs&&p.art==='heartShop'&&s.coins-s.spent<10){flash('Corazón · Faltan '+(10-s.coins+s.spent));return}
   if(p.art==='stopper'){s.stopper=true;p.taken=true;flash('Cabina sujeta');return}
   if(p.art==='portalV'&&(s.steady||s.room===4)){position(items[s.room].find(o=>o.art==='portalV'&&o!==p)!.x,6);return}
   if(p.art==='awning'&&tray(p.x)>0){s.v=19;s.jumps=1;s.ground=false;send('jump');return}
   if(p.art==='heartShop'&&s.coins-s.spent>=10&&s.lives<((s as {answerHearts?:number}).answerHearts??Infinity)){s.spent+=10;p.taken=true;s.lives++;flash('Corazón · −10');return}
   if(s.inn&&p.art==="stairs"){position(s.x,s.y>1?0:3);return}
   if(p.art==="cage"&&cage(p.x)<.23){s.ladder=p.opt!;s.lift=true;s.x=p.x;return}
   if(['ladder','chain','lift'].includes(p.art)){s.lift=p.art==='lift';s.ladder=p.opt!;s.x=p.x;return}
   if(p.art==='restKey'){s.promise=s.paired||!s.promise;flash(s.promise?'Llave recuperada':s.room===2?'Patrulla detenida':'Llave en la base');return}
   if(s.bath&&p.art==='dock'&&s.water){s.dive=2.5;s.stroke=0;s.v=-6;flash('Bucea · salta para subir');return}
   if(s.garden&&p.art==='stairs'){position(p.x,0);return}
   if(s.garden&&p.art==='dock'&&s.room===4){position(25,3);return}
   if(s.garden&&p.art==='dock'&&!s.steady){flash('Gira la rueda primero');return}
   if(s.garden&&p.art==='dock'&&s.steady){position(p.x===45?91:45,0);return}
   if(s.tombs&&p.art==='lanternWay'&&!s.wallTime){s.wallTime=7;flash('Luz · 7 s · Pulsa otra vez');return}
   if(p.art==='lanternWay'&&s.wallTime){position(p.opt!,0);return}
   if(p.art==='burrow'){position(p.opt!,0);return}
   if(p.art==='portal'){s.red=!s.red;flash(s.red?'Pasión':'Paciencia');return}
   if(p.art==='chest'||p.art==='jar'){impression(s,s.room,p.x,p.y,p.art,'open');p.taken=true;if(p.art==='jar')gem();else{coin(6);send('burst','¡Tesoro! +6 monedas')}return}
   if(!s.paired&&p.art==='sackMob'&&s.stun&&!s.carry&&(course.id!==2||stunnedBag===p)){p.taken=true;s.carry='sackMob';return}
  }
  if(s.carry==='sackMob'){s.projectile=s.carry;s.throwX=s.x;s.throwY=s.y+1;s.carry='';return}
  if(s.water){s.dive=2.5;s.stroke=0;s.v=-6;return}
  if(!s.ground)s.v=-16;
  else if(s.y>0){s.y-=.25;s.ground=false;s.v=-2}
 }
 let stunnedBag:object|undefined
 let lastContact='',announced='',hazardContact=''
 let solidProp:(typeof items)[number][number]|undefined
 const solidActions=new Set(['fill','use','pour','take','serve','light','buy','open','unlock','latch','shutter','valve','drain','plant','mix','dig','link','free','stamp','pay','keyGate','stop','thaw','drink','climb','protect','refill','swap','power','dish','halt','healHeart','freeze','promise','giant','tiny'])
 // Start reaching on the approach. A tap belongs to one physical
 // step only. Turning around, leaving the floor or changing tasks
 // cancels it, so a tap cannot spend money or skip a later action.
 let reach: {n:number,phase:number,until:number}|undefined
 const inStride=(x:number,y:number,op:string)=>s.ground&&!s.water&&solidActions.has(op)&&!['buy','pay','climb'].includes(op)&&Math.abs(s.y-y)<.68&&Math.abs(s.x-x)<4.6&&s.vx*(x-s.x)>0
 function padDown(){
  const [x,y,,op]=goal()
  if(s.picking||openBox())return
  if(!near(x,y)&&inStride(x,y,op)){
   reach={n:s.n,phase:s.phase,until:s.clock+1.12}
   return
  }
  reach=undefined
  down()
 }
 let wrongTime=0,selectedPush=-1,caught=0 // caught = the direction of the thumb when he was stopped at the lit spot
 // THE DOVE. Some steps can only be done once (a cape flight, a shelf that needs the last ride): whoever fell off after it could
 // never come back, and a child does fall off (roads 3, 15 and 25, 28 Dec). So whoever keeps trying for twenty seconds without
 // coming any nearer is carried to one stride before the lit step. That last stride stays his own.
 let nearest=Infinity,trying=0,sought='',lastTry=-9,home:[number,number]|undefined
 function lost(dt:number,axis:number){
  if(s.cart||!s.engaged)return false
  const g=goal(),key=s.n+'-'+s.phase
  if(key!==sought){sought=key;nearest=Infinity;trying=0;home=undefined}
  if(!home&&s.ground&&s.y>=0)home=[s.x,s.y]
  if(axis||!s.ground||s.buffer||s.hold||s.stroke)lastTry=s.clock // (stroke: a jump out of water)
  const [x,y]=spot(),far=Math.abs(x-s.x)+1.5*Math.abs(y-s.y)
  if(far<nearest-.4&&s.ground){nearest=far;trying=0}
  if(s.clock-lastTry<1.5)trying+=dt
  if(trying<20||!s.ground)return false
  trying=0
  const back=(home?.[0]??s.x)<x?-1:1,own=g[3]==='push'||g[3]==='throw'||g[3]==='toss'
  let best:[number,number]|undefined,least=Infinity
  for(const o of own?[0,.3,-.3,.8]:[1.1,.8,1.5,.5,2,.2,2.8,-.6,-1.1]){
   const u=x+o*back
   if(u<.8||u>zone().width-.8)continue
   const f=floor(u,y+.2)
   if(f<0||y-f>2.9||floor(u-.35,f)!==f||floor(u+.35,f)!==f)continue
   if(items[s.room].some(p=>!p.taken&&['fire','thorn','ice','spike','bug','sackMob'].includes(p.art)&&near2(p,u,f)))continue
   const cost=(y-f)*1.4+Math.abs(o)*.2
   if(cost<least){least=cost;best=[u,f]}
  }
  best??=home // no floor anywhere near the step: at least back to where it began
  if(!best||Math.abs(best[0]-s.x)+Math.abs(best[1]-s.y)<1.6)return false
  s.dove={x:s.x,y:s.y,to:best,age:0};s.doves++;send('dove')
  return true
 }
 const near2=(p:{x:number,y:number},x:number,y:number)=>Math.abs(p.x-x)<.9&&Math.abs(p.y-y)<.9
 function step(dt:number,axis:number,hold=false){
  if(s.done||s.picking)return
  if(s.paired&&!ready)populate()
  if(s.ground)combat.floor()
  s.clock+=dt;tickGear(s,dt);
  for(const k of ['ghost','halt','stroke','dive','wallTime','clean','wind','bow','returnLift','delay','buffer','coyote','fx','note','mirror','hold','stun'] as const)s[k]=Math.max(0,s[k]-dt);
  if(s.delay)return;
  if(s.dove){
   const {x,y,to}=s.dove,u=s.dove.age=Math.min(1,s.dove.age+dt/1.3),f=u*u*(3-2*u)
   s.x=x+(to[0]-x)*f;s.y=y+(to[1]-y)*f+1.6*Math.sin(Math.PI*u);s.vx=s.v=0;s.ground=false;s.dir=Math.sign(to[0]-x)||s.dir
   if(u===1){
    s.dove=undefined;position(...to);s.recoverUntil=Math.max(s.recoverUntil,s.clock+2.2)
    if(s.chaser>=0){s.chaser=Math.max(0,s.x-6);s.chaseDelay=1.2}
   }
   return
  }
  // The splash must not turn one held direction into a second fall.
  if(bank){
   if(s.buffer||axis*bank<0)bank=0
   else{axis=0;s.vx=0}
  }
  if(caught){
   if(axis*caught<=0||s.buffer||!s.helped||s.ground&&(footing().x-s.x)*caught>.3)caught=0
   else{axis=0;s.vx=0}
  }
  if(s.loop){
   // Wait at the far bank. A jump pressed as the dock lights up
   // carries through the last stretch instead of skipping across it.
   s.loop=s.paired?Math.min(Math.PI/.57,s.loop+dt):s.loop+dt
   const [x,y,,,end]=goal(),f=(1-Math.cos(s.loop*.57))*.5;
   s.x=x+(end!-x)*f;s.y=y-.66*Math.sin(s.loop*1.14);
   for(const p of items[s.room])if(!p.taken&&p.art==='shard'&&Math.abs(s.x-p.x)<.6){p.taken=true;gem()}
   if(s.paired&&s.buffer&&f>.87&&f<.99){s.buffer=.13;return}
   if(s.buffer&&f>.87){if(s.paired)send('jump');s.loop=0;position(end!,y);s.v=6;s.ground=false;earn()}return
  }
  if(s.pair){
   if(s.pair===1){if(s.paired&&s.buffer)s.buffer=Math.max(s.buffer,1.8);s.y=16+4*Math.abs(Math.sin(s.clock));if(Math.abs(s.y-18)<.65&&(axis<0||s.buffer)){s.pair=2;s.buffer=0}else if(axis<0)flash('Salta a la misma altura')}
   else {s.x-=dt*6;s.y=18+2*(53-s.x)/16+Math.sin((53-s.x)*Math.PI/16);if(s.x<=37){s.pair=0;position(37,20);earn()}}
   return
  }
  if(s.travel){
   const swing=s.vehicle==='swing'||s.vehicle==='grapple';
   s.x=Math.min(s.travel,s.x+dt*(swing?6:9));
   const f=(s.x-s.depart)/(s.travel-s.depart);
   s.y=s.vehicle==='cape'?s.fromY-4*f+Math.sin(f*Math.PI)*1.5:swing?s.fromY+2*f+Math.sin(f*Math.PI)*2:s.fromY*(1-f*f);
   if(f>=1){s.travel=0;position(s.x,s.y);earn()}return
  }
  // Let the pot settle over the grate. The player still releases it.
  if(s.belt){s.belt=s.paired?Math.min(goal()[4]!,s.belt+dt*4):s.belt+dt*4;if(s.belt>30){miss(false,'Se pasó la vasija',false,true)};return}
  if(s.boat&&s.inn&&s.vehicle==='plate'){
   const f=clamp((s.x-10)/(s.boat-10),0,1)
   s.y=3*f+Math.sin(f*Math.PI)*2.25
   s.x=Math.min(s.boat,s.x+dt*5.1)
   if(s.x===s.boat){position(s.x,3);send('bell');earn()}
   return
  }
  if(s.boat){if(s.vehicle==='raft')s.y=s.raftY+.18*Math.sin(s.clock*5);if(s.vehicle==='plane')s.y=Math.sin((s.x-(s.court?10:60))/(s.court?32:20)*Math.PI)*3+(s.court?0:2);s.x=Math.min(s.x+dt*4.6,s.boat);if(s.x===s.boat){position(s.x,s.vehicle==='raft'?s.raftY:0);earn()}return}
  if(s.ladder){s.y=Math.min(s.y+(s.lift?2.6:4)*dt,s.ladder);if(s.y===s.ladder){position(s.x,s.y);if(s.court&&s.x===39)s.returnLift=4;if(['spout','date','cage','choice','fork','climb','float'].includes(goal()[3])&&goal()[0]===s.x)earn()}return}
  const [x,y,k,op,arg]=goal();
  if(reach){
   if(s.n!==reach.n||s.phase!==reach.phase||s.clock>reach.until||!s.ground||s.vx*(x-s.x)<0)reach=undefined
   else if(near(x,y,1)){reach=undefined;down();send('autoPress');return}
  }
  // The second press used to advance the task instead of jumping.
  // Keep the partner in view through both arcs, then grade the landing.
  if(s.paired&&op==='bird'&&hold&&near(x,y)&&(!peak||Math.cos(s.clock*2)>=-.3)){down();return}
  if(s.paired&&op==='echo'){
   // Slow the approach to the two jumps only while walking toward them.
   if(axis&&(s.echo||s.ground&&near(x,y,.58))){
    const d=x-s.x
    if(axis*d>=0)axis=Math.sign(axis)*clamp(Math.abs(d)*3-s.vx*Math.sign(axis)*.07,0,Math.abs(axis))
   }
   if(s.echo===2){
    s.buffer=0
    if(s.ground){s.echo=0;earn();return}
   }
  }
  // One call summons the next car. Walking away cancels the call.
  if(requestedCage>=0){
   if(op!=='cage'||requestedCage!==x||!near(x,y))requestedCage=-1
   else if(cage(x)<=.23){down();return}
  }
  if(s.roots&&op==='sneak'&&!s.ghost){s.phase=goals().findIndex(b=>b[3]==='vanish');send('impact','Vuelve a la máscara');return}
  if((s.work||s.bath||s.dust||s.roots)&&op==='clock'&&near(x,y)&&s.clock%2<dt)send('bell')
  if(op==='rush'&&!s.wallTime){s.phase--;flash('Se cerró · vuelve a la palanca');if(s.twins)send('impact','Tiempo agotado');return}
  if(op==='traffic'&&s.clock%4>=2.45&&(peak?axis<0:axis>0)){axis=0;s.vx=0;flash('Rojo · Espera')}
  if(s.race>0&&(s.race-=dt)<=0){miss(false,s.arbor?'Se apagó el botón':'Se agotó el tiempo',false,true);return}
  for(const p of items[s.room]){
   if(s.paired&&(p.art==='sackMob'||p.art==='bug'))patrol(p,s.enemyTime,p.art==='bug'?1.65:1.25)
   else if(p.art==='sackMob'&&!s.stun)p.x+=dt*s.stats.enemySlow*1.35*Math.cos(s.enemyTime*1.35)
  }
  if(peak&&op==='fork'&&s.y>=12&&s.x>=23){earn();return}
  if(peak&&s.room===2&&s.y<=0&&s.v< -10){position(2,0);flash('La red te devuelve');return}
  if(s.arbor||s.abyss){for(const [l,r,h,gate] of zone().shelves)if(gate===7){const until=s.fracture.get(l);if(until&&s.clock>until+3)s.fracture.delete(l);else if(!until&&s.ground&&s.y===h&&s.x>=l&&s.x<=r){s.fracture.set(l,s.clock+(s.brace?4:1.35));s.brace=false;send("buzz")}}}
  if(s.garden&&s.y<.12){if(!s.paired)s.x=clamp(s.x+Math.sin(s.clock)*dt*.52,.4,zone().width-.4);s.water=.1}else if(s.garden)s.water=0
  if(s.abyss&&s.y<=0&&s.v< -12&&s.checkpoint[1]>=7&&y>=4&&s.n!==14){position(s.checkpoint[0],s.checkpoint[1]);flash("La red te devuelve");return}
  // The first hammock holds the pilgrim until the jump, even if the
  // thumb stays on Right. Later ones still give a small automatic bounce.
  if(s.trellis&&s.paired&&!s.n&&op==='bird'&&s.ground&&s.y===4&&s.x>=22.25&&!s.stun){
   s.sag=.23
   if(!s.buffer){s.vx=0;return}
  }
  if(s.trellis){if(s.sag>0){s.sag-=dt;if(s.buffer||s.sag<=0){s.v=s.buffer?19:13;s.jumps=1;s.sag=s.buffer=0;s.ground=false;s.stun=1.9;send("jump")}else return}
   else if(!s.stun&&s.ground&&items[s.room].some(p=>["hammock","highVine"].includes(p.art)&&near(p.x,p.y,.7))){s.sag=.23;flash('Salta para subir más');return}}
  if(s.city&&s.n===11&&!s.phase&&s.x<(s.paired?59.2:41)&&s.x>37&&s.y>=5)s.wallTime=7; // the staircase stays open while he is on its ledge: the lights cannot lead back to the lever
  if(s.ground)s.coyote=.1;
  if(s.mounts){
   s.frozen=s.ground&&s.y>0&&s.y%6===0&&!hold;
   if(hold&&s.ground)s.vx*=.78;
   if(s.paired){
    for(const p of items[s.room])if(p.art==='snowRoll'){
     const at=p.x+8*tray(p.x)
     if(near(at,p.y,.8)&&s.ground){
      p.x=at;p.art='lostLamb';p.opt=s.clock;coin(2);send('good')
     }
    }
   }else if(!s.stun)for(const p of items[s.room])if(p.art==='snowRoll'&&near(p.x+8*tray(p.x),p.y,.76)&&s.ground){s.stun=2;if(contact('Bola de nieve · Salta','Bola de nieve/'+p.x)){s.v=5;s.ground=false;s.vx=-6;send('buzz')}if(s.done)return}
  }
  if(s.prison||s.city){
   if(op==='quake'&&Math.abs(s.x-x)<1.4&&s.y>=y-.2){
    // Keep the crest at the plate until the jump clears it.
    // Waiting on a double pulse must not erase the first jump.
    if(s.paired){
     s.shock=Math.min(1.63,s.shock+dt*s.stats.enemySlow)
     if(s.shock>=1.63&&s.y>y+.57){
      s.shock=0;send('bell')
      if(++s.pulses>=(arg||1)){s.pulses=0;earn();return}
     }
    }else{
     s.shock+=dt*s.stats.enemySlow;
     if(s.shock>=1.63){
      s.shock=0;
      if(s.y>y+.57){s.pulses++;if(s.pulses>=(arg||1)){s.pulses=0;earn();return}flash('¡Otra onda!')}
      else{s.pulses=0;if(contact('Onda · Salta')){send('buzz');flash('¡Salta el pulso!')}if(s.done)return}
     }
    }
   }
   if(!s.paired&&!s.stun&&(s.room!==2||s.promise))for(const p of items[s.room])if(p.art==='patrol'&&near(p.x+7*Math.sin(s.enemyTime*1.3+p.x),p.y,.65)){s.stun=2;if(contact('Guardia · Salta','Guardia/'+p.x)){s.vx=-8;s.v=5;s.ground=false;s.wind=.45;send('buzz')}if(s.done)return}
  }
  if(axis)s.dir=Math.sign(axis);
  if(s.paired&&op==='toss'&&s.x>x&&Math.abs(s.x-arg!)<1.4)s.dir=-1
  if(s.roofs&&!s.helmet)for(const p of items[s.room])if(p.art==='jet'&&tray(p.x)>.2&&near(p.x,0)&&s.ground){s.v=15;s.jumps=1;s.ground=false;send('water')}
  // Help Gaius catch his dishes. Clear each tray from the table once.
  if(s.inn&&s.paired)for(const p of items[s.room]){
   if(p.art!=='platter'||p.taken||!near(p.x+6*tray(p.x),p.y,.68))continue
   p.taken=true;coin(2)
  }
  if(s.inn&&!s.paired&&!s.halt)for(const p of items[s.room])if(p.art==="platter"&&near(p.x+6*tray(p.x),p.y,.68)&&s.ground){s.halt=2;if(contact('Charola caliente · Salta','Charola caliente/'+p.x)){s.v=6;s.vx=-5;s.ground=false;flash('¡Charola caliente!');send('buzz')}if(s.done)return}
  if((s.roots||s.trial||s.tombs)&&!s.stun&&!s.ghost&&(!hold||s.paired))for(const p of items[s.room])if(p.art==='pendulum'&&near(swingX(p.x),p.y,.6)){
    if(s.paired){
     if(!p.taken){p.taken=true;coin(1)}
     continue
    }
    s.stun=2.5;if(contact('Cadena · Mantén Acción','Cadena/'+p.x)){s.wind=.9;s.vx=-8;flash('Mantén Acción')}if(s.done)return
   }
   if(s.work&&!s.halt&&!s.stun)for(const p of items[s.room]){
   if(p.art==='rake'&&s.paired){
    // The moving teeth sweep a coin into the air. Jump for it or
    // leave it behind. Nothing at floor level can steal a word.
    if(!p.taken&&s.y>p.y+1.15&&!s.ground&&near(rakeX(p.x),p.y+2.1,.85)){
     p.taken=true;coin(2)
    }
    continue
   }
   if(p.art==='rake'&&near(rakeX(p.x),p.y,.58)&&s.y<p.y+.45){
    s.stun=2.3;if(contact('Salta sobre el rastrillo','Salta sobre el rastrillo/'+p.x)){s.vx=-9;s.wind=.46;s.v=4.5;s.ground=false;flash('¡Salta sobre el rastrillo!');send('buzz')}if(s.done)return
   }
  }
  {
   for(const p of items[s.room])if(p.art==='burner'&&heat(p.x)>3.15&&near(p.x,p.y,.7)){s.clean=1.5
    // The grate is a spring, including while a word is being spoken.
    // Preserve the old arc for the crossing, without charging a heart.
    if(s.paired||contact('¡Calor!','¡Calor!/'+p.x)){
     s.wind=.52;s.v=6.8;s.ground=false
     if(s.paired)send('jump');else flash('¡Calor!')
    }
    if(s.done)return}
   if(op==='bump'&&s.v>0&&s.y>y+.68&&s.y<y+1.7){
    if(task()[3].some(([u,h,k,o])=>o==='falseBlock'&&Math.abs(s.x-u)<.84)){if(s.paired){s.v=-4;send('buzz')}else{miss(false,'',false,true);return}} // he bumps his head and comes down again (he used to hang in the air under the wrong number for ever)
    else
    if(Math.abs(s.x-x)<.9){s.v=12;s.jumps=1;coin(3);earn();return}
   }
  }
  if(s.dust&&!(s.paired&&(op==='push'||s.chaser>=0))&&!s.clean&&s.y<1.25&&s.body<=1){
   for(const p of items[s.room])if(p.art==='vent'&&Math.abs(s.x-p.x)<1.15&&vent(p)<1.4){
    if(s.v>0)s.v=Math.max(s.v,13);else s.wind=.21
   }
  }
  if(climb||s.hill||s.maul||s.cavern){
   if(hold&&s.ground)s.boost=Math.min(.8,s.boost+dt);else if(!s.buffer)s.boost=Math.max(0,s.boost-dt*3);
   for(const p of items[s.room])if(p.art==='fall'&&!(s.cavern&&s.helmet)&&!s.stun&&s.y>=p.y-.3&&near(p.x,fallY(p),.72)&&fallY(p)<p.opt!-.1){
    // At Sinai the three lanterns lit during azul now protect the
    // switchbacks. Keep the rock out of the rest of this fall.
    s.stun=9
    if(lampGuard()){send('guarded');return}
    miss(true,course.id===3||peak||s.maul||s.cavern||s.abyss?'Roca que cae':'');return
   }
   if(!s.ground&&s.buffer&&(s.x<.6||s.x>zone().width-.6)){
    s.vx=s.x<1?7:-7;s.v=12;s.jumps=1;s.wall=.3;s.buffer=0;send('jump')
   }
  }
  s.wall=Math.max(0,s.wall-dt);
  if(s.buffer>0&&(s.coyote||s.jumps<2)){
   if(op==='echo'&&near(x,y)&&s.ground){s.echo++;flash(task()[0]+' '+s.echo+'/2');if(!s.paired&&s.echo===2){s.echo=0;earn();return}}
   // On the shelf an egg is not to be jumped with. Whoever fell off the shelf has no other way up again (road 3, the kitchen).
   if(s.carry==='egg'&&!(s.paired&&y>s.y+.9)){miss(false,'No saltes con el huevo',false,true);return}
   s.v=s.boost>.56?19.7:s.coyote?((s.cavern||s.abyss&&s.phase===2)&&s.paired&&!s.n?14.45:s.work&&s.paired&&!s.n&&s.phase?14.6:(s.peak&&!s.phase||s.maul)&&s.paired&&!s.n?13.5:11.7):10.6;s.v=Math.max(s.v,padLift);padLift=s.boost=0;s.jumps=s.coyote?1:2;s.coyote=s.buffer=0;s.ground=false;send('jump')
  }
  const speed=s.city&&s.n!==5&&s.n!==19?4.04:s.trellis?4.52:s.abyss&&s.n!==4&&s.n!==17?5.17:s.mounts&&s.room!==3?4.62:s.prison?4.28:s.garden&&s.room!==2?3.76:s.trial&&s.room!==3&&s.room!==0?4.45:s.cavern&&s.room!==1?4.78:s.stroll?2.7:s.twins&&s.red?6.25:s.wind?2.7:s.carry==='egg'?3.2:s.mirror?6.35:5.65;
  if(s.cart&&s.paired&&s.y<s.fromY-1.6){position(s.depart,s.fromY);send('buzz')} // whatever happens on the ride, he never stays under the rail
  if(s.cart){s.vx=7.5;const rail=s.rails.find(a=>Math.abs(s.x-a)<.38);if(rail!==undefined&&s.y<s.fromY+1){
    // Let the springs compress against the pole. The cart releases
    // as soon as the jump clears it, without losing the first hurdle.
    if(s.paired)s.vx=0
    else{if(resolveHeartHit(s,send)==='ended')return;send('impact','Barrera · Salta antes');position(s.depart,s.fromY);flash('¡Salta antes de la barrera!');return}}
    if(s.x>=s.cart){position(s.cart,s.fromY);s.cart=0;earn();return}}
  else if(!s.wall)s.vx+=clamp(axis*speed-s.vx,-dt*(s.frozen?12:46),dt*(s.frozen?12:46));
  const priorX=s.x
  // While the lights help, the hero waits at the edge for the jump. The light came on a sixth of a
  // second before the drop, so a beginner fell off the same ledge again and again.
  if(s.helped&&s.ground&&s.vx&&!s.wall&&!s.wind){
   const step=footing()
   if(step.up&&step.dx*s.vx>0&&floor(s.x+s.vx*dt+Math.sign(s.vx)*.02,s.y)<s.y-.4)s.vx=0
   // He stops at the very spot where the action (or the way down) is lit, until the thumb lifts. A thumb that lifted a moment
   // late ran past it, the arrow flipped back, and he ran past again: left, right, left, right for ever (road 6, 28 Dec).
   else if((step.down||step.up||Math.abs(step.y-s.y)<.96&&['wait','release','harvest','attract','gavel','quake'].includes(goal()[3]))&&!s.cart&&s.x!==step.x&&(s.x-step.x)*(s.x+s.vx*dt-step.x)<=0){caught=Math.sign(s.vx);s.x=step.x;s.vx=0}
  }
  // The same in the air: over the ledge he has to land on, he comes down on it. A late thumb flew past it, back, and past again (road 4: six times).
  if(s.helped&&!s.ground&&s.vx&&!s.wall&&!s.wind&&!s.water&&!s.travel&&!s.cart){
   const spot=footing()
   if(s.y>=spot.y-.05&&(s.x-spot.x)*(s.x+s.vx*dt-spot.x)<0&&Math.abs(floor(spot.x,s.y)-spot.y)<.1){caught=Math.sign(s.vx);s.x=spot.x;s.vx=0}
  }
  s.x=clamp(s.x+s.vx*dt,.4,zone().width-.4);
  const contactKey=s.n+'-'+s.phase+'-'+op
  if(hazardContact&&(hazardContact!==contactKey||Math.abs(s.x-x)>.82||Math.abs(s.y-y)>.7))hazardContact=''
  const barrier=op==='smash'&&k==='crate'?'Caja · Salta y cae con fuerza':
   op==='guard'&&!s.helmet&&k!=='child'?'Peligro · Busca la protección':
   op==='crush'&&s.body<=1?'Bloque · Crece para romperlo':
   op==='crawl'&&s.body>=1?'Paso estrecho · Encógete':''
  if(barrier&&s.ground&&Math.abs(s.y-y)<.6&&
     Math.abs(priorX-x)>=.639999&&Math.abs(s.x-x)<.64){
   s.x=x+Math.sign(priorX-x)*.64
   s.vx=0
   if(hazardContact!==contactKey){
    hazardContact=contactKey
    const result=resolveHeartHit(s,send)
    if(result==='ended')return
    if(result==='heart')send('impact',barrier)
   }
  }
  // Jumping to the candle sign already chose its flame. Pick it up
  // at the start of the run and let the child push the barrel.
  if(s.paired&&s.dust&&!s.n&&op==='take'&&k==='fire'&&near(x,y,.88)){
   down();send('autoPress');return
  }
  if(s.dust&&s.paired&&!s.n&&op==='light'&&s.carry==='fire'&&s.ground&&near(x,y,.64)){
   down();send('autoPress');return
  }
  if(s.paired&&s.garden&&!s.n&&op==='loop'&&near(x,y,.56)&&s.ground){
   down();send('autoPress');return
  }
  const tile=s.paired&&op==='spell'
  if(tile&&k==='U'&&near(x,y,.58)&&s.ground){
   down();send('autoPress');return
  }
  if((s.abyss||s.trellis||s.city)&&s.paired&&!s.n){
   if(op==='land'&&s.ground&&s.y===4&&s.x>17.42){s.x=17.42;s.vx=0}
   if(op==='land'&&s.y<2.3&&s.v<0&&s.x>17){
    s.v=16;s.jumps=1;s.ground=false;send('jump')
   }
   if((op==='use'||op==='take'||op==='bird')&&s.ground&&near(x,y,.61)){
    down();send('autoPress');return
   }
  }
  const pictureRun=s.paired&&!s.n&&((s.abyss||s.trellis||s.city)&&(op==='use'||op==='take'||op==='bird')||s.garden&&op==='protect'||(s.palace||s.cavern||s.inn||s.roofs)&&op==='take'||(s.arbor||s.maul)&&(op==='take'||op==='bird')||s.forge&&op==='take'||s.peak&&op==='open'||(s.roots||s.trial)&&(op==='take'||op==='serve')||s.work&&op==='use'||s.bath&&(op==='take'||op==='serve')||s.twins&&(op==='take'||op==='swap'||op==='serve'))
  if(pictureRun&&op==='serve'&&s.ground&&near(x,y,.56)&&Math.abs(priorX-x)<.56){
   down();send('autoPress');return
  }
  if(!pictureRun&&(course.id!==2||s.phase)&&(solidActions.has(op)||tile&&k!=='U'||s.paired&&op==='rescue'&&!s.projectile)&&Math.abs(s.x-x)<2&&Math.abs(s.y-y)<1&&announced!==contactKey){
   announced=contactKey;send('callout',task()[0]+' · Acción')
  }
  if((course.id!==2||s.phase)&&!s.cart&&!s.travel&&!s.ghost&&s.ground&&Math.abs(s.y-y)<.7&&(solidActions.has(op)||tile&&k!=='U'||s.paired&&op==='rescue'&&!s.projectile)&&
     Math.abs(priorX-x)>=.559999&&Math.abs(s.x-x)<.56){
   s.x=x+Math.sign(priorX-x)*.56;s.vx=0
   if(pictureRun){down();send('autoPress');return}
   if(lastContact!==contactKey){lastContact=contactKey;send('contact',task()[0]+' · Pulsa Acción')}
  }
  if(s.cavern&&s.room===2&&s.y<8.8&&s.body>.55&&s.x>60&&s.x<66){s.x=s.vx>0?60:66;flash('Usa la semilla o sube a la columna')}
  const old=s.y;
  if(s.paired&&s.bath&&s.water&&hold&&y===0&&near(x,y)&&s.y<.35&&(op==='drain'||op==='dive')){
   down();return
  }
  if(s.water&&s.y<=s.water+.05){
   if(hold)s.dive=.3;
   const under=s.bath&&s.room===2&&((s.x>19&&s.x<43)||(s.x>57&&s.x<73)); // the two tunnels of road 10 only: in the river of road 29 the same rule held whoever fell in there for ever
   if(s.dive||under){s.v=-5;s.y=Math.max(0,s.y-5*dt)}
   else if(s.stroke){s.v-=10*dt;s.y+=s.v*dt}
   else{s.y=Math.min(s.water,s.y+dt*3.5);s.v=0}
  }else{
   s.v-=24*dt
   // Open the coat on the way down. Releasing the hand restores a
   // normal fall, so the next roof is reachable with a short tap too.
   if(s.paired&&s.roofs&&s.helmet&&op==='guard'&&k==='gust'&&hold&&s.v< -1.9)s.v=-1.9
   s.y+=s.v*dt
  }
  const base=s.water?(s.dive||s.y<s.water-.1?0:Math.max(s.water,floor(s.x,old))):floor(s.x,old);
  s.ground=s.v<=0&&s.y<=base;
  if(s.ground){s.y=base;s.v=s.jumps=0}
  if(s.ground&&s.y>=0&&!s.water&&floor(s.x-.35,s.y)===s.y&&floor(s.x+.35,s.y)===s.y)s.safe=[s.x,s.y];
  if(s.y< -2){miss(true,'Caída',true);return}
  if(s.paired&&lost(dt,axis))return
  if(s.paired&&!s.cart){
   for(const p of items[s.room]){
    if(p.taken)continue
    const gap=Math.abs(p.x-s.x)
    if(p.art==='patrol'&&!(s.locks&1)&&Math.abs(guardX(p.x)-s.x)<.65){
     // Leap past an active guard, or lose one shield/heart. A guard
     // locked behind bars cannot touch anyone.
     if(s.y>=p.y+1.55&&s.y<p.y+3.2&&!s.ground){p.taken=true;coin(2);send('bell')}
     else if(Math.abs(s.y-p.y)<.97&&!s.ghost&&s.clock>=s.recoverUntil){
      combat.hurt();p.taken=true;if(s.done)return
     }
    }else if((p.art==='sackMob'||p.art==='bug')&&!s.ghost){
     combat.enemy(p,p.y,old,gap<.68)
     if(s.done)return
    }else if(gap<.74&&boxes.has(p.art)){
     if(combat.bumped(p,p.y,old,1.84*s.body))continue
     if(s.v<0&&old>=p.y+.72&&s.y<=p.y+.91&&s.y>p.y+.38){
      combat.breakOpen(p,3);combat.rebound()
     }
    }
   }
  }
  if(s.paired&&s.chaser>=0&&!s.chaseDelay&&!s.hill&&!s.tombs&&!s.trial&&Math.abs(s.chaser-s.x)<.93
     &&s.v<0&&old-floor(s.x,old)>=1.1&&s.y-floor(s.x,old)<1.36){
   s.chaser=-1;combat.rebound();coin(3);send('pop')
  }
  if(s.chaser>=0&&s.chaseDelay>0)s.chaseDelay=Math.max(0,s.chaseDelay-dt)
  else if(s.chaser>=0){s.chaser+=dt*((s.mounts||s.abyss||s.tombs||s.city)&&s.engaged?3.22:s.arbor&&s.engaged?3.1:(s.hill||s.dust)&&s.engaged?3.65:4.6)*s.stats.enemySlow;if(s.chaser>s.x-.6&&(!s.paired?(climb||s.hill||s.dust||s.y<1.2):s.ground||s.y-floor(s.x,s.y)<1.14)){miss(true,s.city?(s.n===19?'Dragón · Corre al arco':'León · Salta al asiento'):s.tombs?'Guardia · Corre al portón':s.abyss?(s.n===4?'Dragón · Corre al arco':'León · Corre al arco'):s.mounts?'León · Corre hacia la oveja':s.arbor?'Te alcanzó el dragón':'');return}}
  // Hold the last ripple under his feet until he jumps. A late
  // jump releases the same wave, with no second countdown.
  // Only on the hammer's own floor: whoever had fallen to the street below was held there under the ledge and never got out (road 25).
  if(s.paired&&op==='gavel'&&Math.abs(x-s.x)<1.4&&s.y>y-.8){
   s.chaser=-1
   if(s.x>x&&s.vx>0){s.x=x;s.vx=0}
   s.shock=Math.min(1.66,s.shock+dt*s.stats.enemySlow)
   if(s.shock>=1.32&&s.y>y+.7&&s.y<y+4){
    s.shock=0;s.v=13;s.steady=x===148;send('bell');earn()
   }
   return
  }
  if(!s.paired&&op==="gavel"&&Math.abs(x-s.x)<1.4){s.chaser=-1;s.shock+=dt*s.stats.enemySlow;if(s.shock>1.66){s.shock=0;if(s.y>y+.7){s.v=13;s.steady=x===148;earn()}else if(contact('Onda · Salta al ver la señal')){flash('¡Salta cuando llegue la onda!');send('buzz')}return}}
  if(op==='waveJump'){
    if(!s.shock)s.shock=65;
    s.shock-=dt*6*s.stats.enemySlow;
    if(s.shock<s.x+.3){if(!s.ground&&s.y>.65){s.counter=1;s.shock=0;earn()}else if(s.paired){
      // Hold the wave against the shield until the jump clears it.
      s.shock=s.x+.3;s.vx=0
     }else {s.shock=65;if(contact('Onda roja · Salta')){position(50,0);send('bad');flash('¡Salta la onda roja!')}}return}
  }
  if(op==='retreat'){
    s.shock+=dt*s.stats.enemySlow;
    if(s.shock>2.6){if(s.x<60&&s.x>54&&Math.abs(s.y-2)<1){s.counter=2;s.shock=0;earn()}else if(s.paired){s.shock=2.6}
     else{s.shock=0;if(contact('Peso · Retrocede')){position(66,2);send('bad');flash('Retrocede hasta el escudo')}}return}
  }
  if(op==='harvest'&&s.carry==='magnet'&&Math.abs(s.x-x)<3){
    s.charge+=dt;
    if(s.charge>=1){coin(5);earn()}return
  }
  if(op==='bossLatch'&&near(x,y)&&s.y>y+.12&&s.v<0){s.counter=3;s.v=9;coin(10);flash('¡El gigante suelta la llave!');earn();return}
  if(s.projectile){
   if(op==='toss'){s.throwX-=dt*12;s.throwY=y+.65+Math.sin(Math.PI*(s.throwX-x)/6)*1.8;if(s.throwX<x){s.projectile='';earn()}return}
   if(s.projectile==='star'||s.projectile==='sparkBomb'){s.throwY+=dt*8;if(s.throwY>y+3){s.projectile='';coin(3);earn()}return}
   s.throwX+=dt*13;s.throwY-=dt*.72;
   if(["sack","net","ball"].includes(s.projectile)&&s.throwX>=x){const item=s.projectile;s.projectile=''
    if(Math.abs(s.throwY-y-1)<1.3)earn()
    else{if(s.paired)s.carry=item;miss(false,'',false,true)}
    return}
   if(s.projectile==='sackMob'){
    const hit=items[s.room].find(p=>!p.taken&&['sackMob','pad'].includes(p.art)&&Math.abs(p.x-s.throwX)<.55);
    if(hit){hit.taken=true;s.projectile='';coin(5)}
    if(s.throwX>zone().width)s.projectile=''
   }
  }
  if(s.clock<s.sampleUntil)return
  if(!s.paired&&course.id===2&&!s.phase&&(op==='wait'||op==='catch')){
   const other=task()[3].find(p=>p[3]==='wrong')!;
   const onWrong=near(other[0],other[1])
   if(!onWrong)wrongTime=0
   else if(op==='wait'?Math.abs(s.vx)<.1:s.v<0&&s.y>y+.14&&Math.abs(s.x-other[0])<.75){
    wrongTime+=dt
    if(wrongTime>=(arg??0)&&wrongTime<10){wrongTime=10;rejectAnswer();return}
   }
  }
  if(op==='push'&&(course.id!==2||s.paired||!s.engaged||s.phase||selectedPush===s.n)){
   const bx=x+s.pushed,d=Math.sign(arg!-x);
   if(Math.abs(s.y-y)<.75&&s.vx*d>0&&(s.x-bx)*d>=-.89&&(s.x-bx)*d<.25){
    s.pushed+=dt*s.vx*.65;s.x=x+s.pushed-.87*d;
    if((x+s.pushed-arg!)*d>=0){if(k==='statue')s.steady=true;if(k==='barrel')s.clean=5;if(k==='crate')s.hatch=true;earn();return}
   }
  }
  if(s.palace&&s.paired&&!s.n&&!s.phase&&s.ground&&near(x,y,.64)){down();return}
  if((s.arbor||s.maul)&&s.paired&&!s.n&&s.ground&&near(x,y,.8)){down();return}
  if(s.peak&&s.paired&&!s.n&&!s.phase&&s.ground&&near(x,y,.65)){down();return}
  if(s.work&&s.paired&&!s.n&&s.ground&&near(x,y,.65)){
   down();return
  }
  if(s.bath&&s.paired&&op==='board'&&s.ground&&near(x,y,.64)){down();return}
  // The landing bell and the plane are on the same runway. Running
  // through both after choosing avión is sufficient, even with no hand.
  if(s.inn&&s.paired&&!s.n&&op==='ferry'&&near(x,y,.58)){down();return}
  if(s.court&&s.paired&&!s.n&&(op==='use'||op==='ferry')&&near(x,y,.58)){
   if(op==='use'){send('bell');send('autoPress')}
   down();return
  }
  if(near(x,y)){
   if(op==='sneak'&&s.ghost){earn();return}
   if(op==='rush'&&s.ground&&s.wallTime||op==='traffic'&&s.clock%4<2.45){earn();return}
   if(op==='crush'&&s.body>1||op==='crawl'&&s.body<1){coin(3);earn();return}
   if(op==='guard'&&s.helmet){
    // The whole hedge belongs to the crossing, including its far edge.
    if(k==='thorn')for(const p of items[s.room]){
     if(!p.taken&&p.art===k&&p.y===y&&Math.abs(p.x-x)<=3){p.taken=true;coin(1)}
    }
    s.helmet=false;coin(2);earn();return
   }
   if(op==='paint'&&s.v!==0){earn();return}
   if(op==='smash'&&s.v<0&&['honey','candy','bread','fish','meal','apple','soup','meat','coffee','juice'].includes(s.carry)){s.v=10;coin(2);earn();return}
   if(op==='dash'){s.race=0;earn();return}
   if(op==='land'&&s.ground||op==='walk'){earn();return}
   if((op==='catch'||op==='bounce')&&s.v<=0&&s.y>=y+.14){
    if(op==='catch')s.carry=k;
    s.v=s.court||s.dust||s.twins?11:13;s.jumps=1;earn();return
   }
   if((op==='wait'||op==='release')&&Math.abs(s.vx)<.1||op==='pull'&&(s.hold>0||hold)){
    s.charge+=dt;
    if(s.charge>=(arg??.38)){if(op==='release'){s.burden=false;s.released=s.clock}if(op==='pull')s.carry=s.paired&&arg?'':k;if(op==='wait'&&goal()&&goals()[s.phase+1]?.[3]==='dash')s.race=clockFor(goals()[s.phase+1][4]??3);earn();return}
   }else rest(dt)
  }else rest(dt);
  if(op==='attract'&&Math.hypot(x-s.x,y-s.y)<2.8){coin(1);earn();return}
  if(solidProp&&(solidProp.taken||Math.abs(s.x-solidProp.x)>.82||Math.abs(s.y-solidProp.y)>.7))solidProp=undefined
  for(const p of items[s.room]){
   if(p.taken)continue;
   if(p.art==='coin'&&s.carry==='magnet'&&Math.hypot(p.x-s.x,p.y-s.y)<4){p.taken=true;s.pickedCoins++;coin(1)}
   if(p.taken||!near(p.x,p.y,.76))continue;
   if(s.paired&&p.art==='moon'){p.taken=true;combat.prize(5);send('gem')}
   // Reward the crossing once. The arch itself stays part of the room.
   if(s.paired&&p.art==='arch'&&!crossed.has(p)){crossed.add(p);combat.prize(2);send('bell')}
   if(p.art==='coin'){p.taken=true;s.pickedCoins++;combat.prize(s.mirror?2:1)}
   if(s.forge&&s.room===2&&p.art==='shard'&&!s.jam)continue;
   if(s.twins&&p.art==='shard'&&(s.room===3&&!s.wallTime||s.room===2&&!s.steady))continue;
   if(s.trellis&&p.art==='leaves'){p.taken=true;coin(4);flash('Hojas · +4');send('good')}
   if(s.dust&&p.art==='jarDust'){p.taken=true;s.clean=8;flash('Aire limpio · 8 s');send('good')}
   if(s.dust&&p.art==='shard'&&s.room===3&&!s.drained)continue;
   if(s.hill&&p.art==='hidden'&&!s.burden){p.taken=true;coin(5);flash('Gruta · +5');send('burst','Gruta · +5')}
   if(s.hill&&p.art==='bell'){p.taken=true;coin(10);flash('¡Campana! +10')}
   if(s.garden&&['sprout','lamp','pool'].includes(p.art)){
    p.taken=true;if(p.art==='lamp'){s.hints++;flash('Luz · Pista +1');send('good')}else{coin(2);flash(p.art==='sprout'?'Brote · +2':'Agua · +2')}}
   if((course.id===2||s.garden)&&p.art==='apple'){p.taken=true;coin(2);flash('Manzana · +2')}
   if((s.arbor||s.garden)&&p.art==='thorn'){
    if(s.helmet){p.taken=true;coin(1);flash('Luz protectora · +1')}
    else if(!s.stun){s.stun=.33;if(contact('Espinas · Salta o usa la luz','Espinas/'+p.x))send('bad');if(s.done)return}
   }
   if(s.arbor&&['vine','wheat','pine','rail'].includes(p.art)){
    p.taken=true
    if(p.art==='pine'){s.hints++;flash('Pista del bosque · +1');send('good')}
    else if(p.art==='rail'){s.brace=true;flash('Refuerzo para el tablón');send('wood')}
    else{coin(2);flash(p.art==='vine'?'Liana · +2':'Heno · +2')}
   }
   if(peak&&p.art==='gear'){p.taken=true;coin(3);flash('Engranaje · +3');send('burst','Engranaje · +3')}
   if(s.palace&&p.art==='pine'){p.taken=true;s.hints++;flash('Pino · Pista +1');send('good')}
   if(s.maul&&p.art==='guard'){p.taken=true;send('good');s.hints++;flash('Guardia · Pista +1')}
   if(s.mounts&&p.art==='house'){p.taken=true;coin(2);flash('Refugio · +2')}
   if(s.mounts&&['sheep','pine'].includes(p.art)){p.taken=true;coin(2);flash(p.art==='sheep'?'Oveja a salvo · +2':'Refugio · +2')}
   if(s.abyss&&['net','chair','scope'].includes(p.art)){p.taken=true;if(p.art==='net'){s.brace=true;flash('Red · Puente firme 4 s');send('good')}else{s.hints++;flash('Pista +1');send('good')}}
   if(s.city&&['window','pool','crest','house','lamp','castle'].includes(p.art)){
    p.taken=true
    if(p.art==='crest'){s.shield++;flash('Escudo +1')}
    else if(p.art==='lamp'){s.hints++;flash('Luz · Pista +1')}
    else {coin(3);flash(({window:'Ventana',house:'Casa',pool:'Fuente',castle:'Castillo'} as Record<string,string>)[p.art]+' · +3')}
    send('good')
   }
   if(s.tombs&&p.art==='grave'){p.taken=true;coin(1);flash('Memoria · +1')}
   if(s.tombs&&p.art==='net'){p.taken=true;s.hints++;flash('Red · Pista +1');send('good')}
   if(s.prison&&p.art==='lamp'){p.taken=true;s.hints++;flash('Luz · Pista +1');send('good')}
   if((peak||s.maul||s.cavern||s.prison)&&p.art==='pool'){p.taken=true;send('water');flash('Agua fresca · +1');coin(1)}
   if(peak&&['branch','stone'].includes(p.art)){p.taken=true;coin(2);flash((p.art==='branch'?'Rama':'Piedra')+' · +2');send('wood')}
   if(s.trial&&p.art==='chair'){p.taken=true;s.stun=3;flash('Descanso · Péndulo seguro 3 s');send('good')}
   if(s.trial&&p.art==='meal'){p.taken=true;coin(2);flash('Comida · +2')}
   if(s.work&&p.art==='chair'){p.taken=true;s.halt=3;flash('Descanso · 3 s');send('good')}
   if(s.work&&p.art==='basket'){p.taken=true;coin(3);flash('Cesta · +3');send('burst','Cesta · +3')}
   if(p.art==='mana'){p.taken=true;const before=s.lives++;if(s.lives>before)flash('Maná · +1')}
   if(p.art==='shard'){p.taken=true;gem()}
   if(p.art==='spring'&&s.v<=0){s.v=15;s.ground=false;send('jump')}
   if(s.paired&&boxes.has(p.art)){
    if(Math.abs(p.y-s.y)>.64)continue
    if(s.edge||hold||s.body>1.5||op==='push'&&s.pushed>0){combat.breakOpen(p,3);continue}
    if(!s.ground||Math.abs(priorX-p.x)<.639999||Math.abs(s.x-p.x)>=.64)continue
    const d=Math.sign(p.x-priorX)
    if(added.has(p)){
     // A loose crate slides under sustained pressure, never across a gap.
     const start=pushStart.get(p)??p.x
     pushStart.set(p,start)
     const next=s.x+d*.64
     if(Math.abs(next-start)>1.25||floor(next+d*.5,p.y)!==p.y)combat.breakOpen(p,2)
     else p.x=next
    }else{
     s.x=p.x-d*.64;s.vx=0
     if(solidProp!==p){solidProp=p;send('wood')}
    }
    continue
   }
   if(boxes.has(p.art)){
    const floatingCrate=s.garden&&p.art==='crate'
    const stomp=s.v<0&&(!floatingCrate||old>p.y+.22)
    if(s.edge||stomp||hold||s.paired&&op==='push'&&s.pushed>0){
     const coins=floatingCrate?2:3
     p.taken=true;coin(coins);if(stomp)s.v=8
     // coin() already plays the reward. Don't drown out the next instruction.
     if(!s.paired)send('shatter','¡Roto! +'+coins)
    }
    else if((s.ground||floatingCrate&&s.water>0)&&Math.abs(s.y-p.y)<.6&&Math.abs(priorX-p.x)>=.639999&&Math.abs(s.x-p.x)<.64){
     s.x=p.x+Math.sign(priorX-p.x)*.64;s.vx=0
     if(solidProp!==p){
      solidProp=p
      const result=resolveHeartHit(s,send)
      if(result==='ended')return
      if(result==='heart')send('impact','Salta o mantén Acción')
     }
    }
   }
   if(!s.paired&&p.art==='sackMob'&&s.v<0&&(course.id!==2||!s.carry&&!(stunnedBag===p&&s.stun))){stunnedBag=p;s.stun=2;s.v=4;flash('Acción · Recoger')}
  }
 }
 // The arrows are directions to the next physical step, after the
 // language decision. Leave a thumb time to lift at a ledge or prop.
 let ledge: number[]|undefined
 // Where he has to stand for the lit step.
 function spot():[number,number]{
  let [x,y,,op,end]=goal()
  if(op==='bird'||op==='catch')x=goals()[s.phase][0]
  if(op==='toss')x=end!
  if(op==='throw')x-=5
  if(op==='push'){
   const d=Math.sign(end!-x)
   let back=x+s.pushed-1.28*d
   // A load can stand right at the end of its shelf: then the spot behind it hangs in the air. Whoever followed the
   // lights jumped straight up beside the shelf for ever (road 3, the market). Stand on the first piece of real floor.
   for(let i=0;i<12&&floor(back,y)<y-.4&&(x+s.pushed-back)*d>.2;i++)back+=d*.1
   x=(s.x-back)*d>1.16||Math.abs(s.y-y)>.78?back:end!
  }
  return [x,y]
 }
 function footing(){
  const [,,,op,end]=goal()
  let [x,y]=spot()
  // Use the nearest reachable shelf on a tall climb.
  if(s.ground)ledge=undefined
  if(y>s.y+4.45&&s.ground&&!s.water){
   // From below a stack of floors the destination may be out of view.
   // Take the nearest usable shelf in the direction of the climb first.
   const towards=s.x+clamp(x-s.x,-2.6,2.6)
   const lower=shelves().filter(([a,b,h])=>h>s.y+.94&&h<=s.y+4.4&&h<y-.6&&b-a>1.5&&a<s.x+14&&b>s.x-14)
     .map(([a,b,h])=>[clamp(towards,a+.65,b-.65),h])
     .sort(([a,h],[b,j])=>Math.abs(a-towards)-Math.abs(b-towards)+(j-h)*.32)[0]
   if(lower)ledge=[...lower,s.n,s.phase]
  }
  if(!ledge&&y>s.y+8.65&&s.ground){
   const step=shelves().filter(([a,b,h])=>h>s.y+.8&&h<=s.y+7.5&&h<y&&b-a>1)
    .sort(([a,b,h],[u,v,z])=>Math.max(0,a-s.x,s.x-b)-h*.42-(Math.max(0,u-s.x,s.x-v)-z*.42))[0]
   if(step)ledge=[clamp(s.x,step[0]+.9,step[1]-.9),step[2],s.n,s.phase]
  }
  if(ledge&&ledge[2]===s.n&&ledge[3]===s.phase)[x,y]=ledge
  const dx=x-s.x,d=Math.sign(dx),gap=Math.abs(dx)
  const edge=!(s.bath&&s.water)&&s.ground&&gap>.72&&(y>s.y+.6&&floor(s.x+d*.85,s.y)<s.y-.4||floor(s.x+d*1.1,s.y)<-1||floor(s.x+d*.82,s.y)<s.y-.3&&floor(s.x+d*2.4,s.y)<-1)
  const high=y-s.y>.94&&gap<4.6
  const hop=['bounce','catch','bump','smash','paint','bossLatch','echo'].includes(op)
  const crate=op!=='push'&&s.ground&&items[s.room].find(p=>!p.taken&&['crate','brick','cracked','stack'].includes(p.art)&&Math.abs(s.y-p.y)<.6&&(p.x-s.x)*d>0&&(p.x-s.x)*d<Math.min(4.9,gap+.4))
  // Behind a load he pushes: the load runs them over. The arrow up stayed lit for a mob beyond the statue, and who followed it only hopped on the spot (road 32).
  const foe=s.paired&&s.ground&&!(op==='push'&&x===end)&&items[s.room].some(p=>!p.taken&&(p.art==='sackMob'||p.art==='bug')
   &&Math.abs(s.y-p.y)<.6&&(p.x-s.x)*d>0&&(p.x-s.x)*d<Math.min(4.4,gap+.3))
  const up=s.ground&&(foe||edge||!!crate||high||hop&&s.y-y<.94&&gap<(op==='smash'?2.1:.82)&&!s.echo||op==='echo'&&s.echo===1)
  // A ledge above a single jump: the thumb is asked for its second jump in the air.
  const again=!s.ground&&!s.water&&s.jumps===1&&s.v<9.5&&s.y+Math.max(0,s.v)**2/48<y+.06&&gap<4.6&&y-s.y<3.4
  const drop=(s.ground||s.bath&&!!s.water)&&s.y-y>.94&&gap<.88
  const close=gap<1.06&&Math.abs(y-s.y)<.96
  const run=op==='push'&&x===end
  const hand=close&&(s.ground||!!s.water)&&!hop&&op!=='push'&&!['wait','land','walk','dash','rush','sneak','release','traffic','crush','crawl','guard','attract','harvest','waveJump','retreat','quake','gavel'].includes(op)
  return {x,y,dx,edge:edge||!!crate&&near(crate.x,crate.y,1.32),up:up||again,down:drop||hand||inStride(x,y,op),run}
 }
 let padLift=0
 function padJump(){
  const [,y]=goal()
  jump()
  if(s.garden&&s.water&&s.stroke)s.v=Math.max(s.v,Math.min(21,Math.sqrt(48*Math.max(0,y-s.y+.45))))
  // Hold a high jump for a tall ledge. The thumb should not have
  // to press twice in the fraction of a second before the apex.
  if(s.ground&&s.buffer){
   const step=footing()
   padLift=Math.min(21,Math.max(Math.abs(step.dx)>4.5?17:0,Math.sqrt(48*Math.max(0,step.y-s.y+.44))))
  }
 }
 function padAxis(axis:number){
  // No destination steering. Release stops a walk at the thumb, while
  // jumps, rides and wall rebounds retain their own momentum.
  if(!axis&&s.ground&&!s.cart&&!s.wall)s.vx=0
  return axis
 }
 // Use exactly the same takeoff for the strip, pad, arrow and camera.
 let guide:{from:number,base:number,x:number,y:number,n:number,phase:number}|undefined
 function jumpGuide(){
  return guide&&guide.n===s.n&&guide.phase===s.phase&&!s.picking?guide:undefined
 }
 // The same obstacle drives the advance warning on the box and on the thumb.
 function breakAhead(){
  if(!s.paired||!s.ground||s.picking||s.travel||s.delay)return
  const [x,,,op,end]=goal()
  if(op==='push'&&s.pushed>0)return
  const d=Math.sign((op==='push'?end!:x)-s.x)
  return items[s.room].find(p=>!p.taken&&['crate','brick','cracked','stack'].includes(p.art)
   &&Math.abs(p.y-s.y)<.6&&(p.x-s.x)*d>.1&&(p.x-s.x)*d<6
   &&(op==='push'||Math.abs(p.x-s.x)<Math.abs(x-s.x)+.4))
 }
 function padCues(){
  if(s.belt)return s.belt>=goal()[4]!-1.5?['down']:[]
  if(s.loop)return (1-Math.cos(s.loop*.57))*.5>.87?['up']:[]
  if(s.ladder||s.travel||s.boat||s.projectile||s.delay)return []
  const {dx,up,down,run,x,y}=footing()
  if(s.ground){
   guide=undefined
   if(!s.water&&y>s.y+.94){
    let from=s.x
    const d=Math.sign(dx)
    while(Math.abs(x-from)>3.8&&floor(from+d*.55,s.y)===s.y)from+=d*.25
    guide={from,base:s.y,x:from+clamp(x-from,-4.6,4.6),y,n:s.n,phase:s.phase}
   }
  }
  const keys:string[]=[]
  // Beside the end of a ledge, half a step decides whether the jump lands on it.
  const beside=Math.abs(dx)>.15&&(y>s.y+.5||!s.ground&&!s.water)&&floor(s.x,y)<y-.4&&floor(x,y)>=y-.4 // the arrow stays lit through the whole jump
  if(Math.abs(dx)>.72||run||beside)keys.push(dx<0?'left':'right')
  if(up||bank&&dx*bank>=0)keys.push('up')
  else if(down)keys.push('down')
  return keys
 }
 return {s,guardX,floor,raceStart,footing,breakAhead,jumpGuide,padCues,padAxis,padJump,padDown,finish,bypass,hint,cage,swingX,rakeX,tide,heat,tray,vent,shortcuts,fallY,lampGuard,retry:()=>miss(),shelves,zone,task,goal,items,total,step,jump,releaseJump,down,reveal}
}
