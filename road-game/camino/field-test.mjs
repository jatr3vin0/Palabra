import assert from 'node:assert/strict'
import {fieldCourse,fieldLesson} from './field.ts'
import {platform} from './side.ts'
import {run,clamp,length} from './route.ts'
import {journeyGuide,stages} from './stages.ts'

// Live pilots for the two interludes, using the same steering as journeys/03 and 05.
function interlude(main){
 let finished=false
 const g=stages[main.level](main,()=>{},()=>{finished=true}),s=g.s
 if(main.level===2){
 const move=x=>{for(let i=0;i<1200&&Math.abs(x-s.x)>.05;i++)g.step(1/120,Math.sign(x-s.x)*(s.mirror?-1:1),false);assert(Math.abs(x-s.x)<.1,[x,s.x,s.carry])}
 const wait=n=>{for(let i=0;i<n;i++)g.step(1/120,0,false)}
 move(2);g.down();g.down();wait(60);move(8);g.down();move(10);g.down();move(12);g.down();g.down();move(21-0.4);g.down()
 move(14);g.down();g.down();wait(30);move(11);move(18);g.down()
 move(22);g.down();move(24);for(let n=0;n<80;n++)g.step(1/120,0,true)
 g.jump();wait(55);g.down();assert(s.loaf)
 for(let n=0;n<1800&&!s.done;n++){
  if(s.ball&&s.ball-s.x<1.35){
   if(s.egg){g.down();g.down()}else g.jump()
  }
  wait(1)
 }

 }else{
 const path=1
 function go(x){
  for(let n=0;n<1800&&Math.abs(x-s.x)>.04;n++)g.step(1/120,Math.sign(x-s.x)*(s.x<10?path:1),false)
  assert(Math.abs(x-s.x)<.05,[x,s.x])
 }
 function wait(n){while(n-->0)g.step(1/120,0,false)}
 if(path===1){go(1.8);g.jump()}else{go(3.6);while(!s.arm){g.down();wait(2)}}
 go(5.8);g.down();g.jump();go(8.7);g.jump();go(11);g.down();go(14);g.down();go(17);g.down()
 go(20);wait(300)
 for(const k of [22,26,24]){go(k);g.jump();wait(115)}
 go(29)
 for(let n=0;n<2000&&!s.done;n++){
  if(s.round>1.7)g.down()
  g.step(1/120,Math.sign(30.5-s.side*1.6-s.x),false)
 }

 }
 assert(finished)
}
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}

function play(course,seed,known,dictionary,probe=-1){
 const guess=random(85463*seed+course.id)
 const solved=new Set(),spoken=[],decisions=new Map()
 let stage=false,won=false,lost=false,errors=0
 const emit=(kind,data)=>{
  if(kind==='win')won=true
  if(kind==='lose')lost=true
  if(kind==='report'&&data[1]===true){
   const word=g.task()[0]
   assert.equal(decisions.get(word),dictionary.get(word),'skipped '+word)
   solved.add(data[0])
  }
  if(kind==='wrongAnswer'){
   errors++
   assert.notEqual(decisions.get(data.word),dictionary.get(data.word),'unplanned error '+data.word)
   assert(s.trace>0,'missing correction')
   decisions.set(data.word,dictionary.get(data.word))
  }
 }
 const g=(course.id===2?platform:run)(course,seed,emit),s=g.s
 s.engaged=true
 g.reveal()
 function observe(){
  const [word,,,points]=g.task()
  if(!stage&&word===journeyGuide[course.id][0]){interlude(s);stage=true}
  fieldLesson(g,w=>spoken.push(w))
  if(s.clock<s.sampleUntil){g.step(1/120,0);return false}
  if(!decisions.has(word)){
   const options=course.id===2?points.filter(p=>p[3]==='wrong'||p===g.goal()||p[3]==='catch').map(p=>[p[0],p[2]]):
    points.filter(b=>points.some(o=>o.move==='miss'&&o.z===b.z)).map(b=>[b.x,b.art])
   options.sort((a,b)=>a[0]-b[0])
   assert(options.length>=2,word)
   const answer=dictionary.get(word)
   const pick=probe===s.n?options.find(p=>p[1]!==answer)[1]:known?answer:options[Math.floor(guess()*options.length)][1]
   decisions.set(word,pick)
  }
  return true
 }
 if(course.id===2){
 let last='',t0=0,detours=new Set();
 for(let t=0;t<55000&&!s.done;t++){
  if(!observe())continue
  let [x,y,k,op,arg]=g.goal()
  if(!s.phase){
   const pick=g.task()[3].find(p=>p[2]===decisions.get(g.task()[0]))
   if(pick[3]==='wrong'){x=pick[0];y=pick[1];if(!['catch','wait'].includes(op))op='use'}
  }
  const key=s.n+'-'+s.phase;
  if(key!==last){last=key;t0=t;}
  if(t-t0>2400)throw Error(JSON.stringify([seed,known,s.ground,s.notice,s.sampleUntil,s.clock,decisions.get(g.task()[0]),g.task(),s.phase,s.x,s.y,s.vx,s.v,s.carry,s.pushed,s.checkpoint,s.delay,s.charge,s.shards]));
  if(s.delay){g.step(1/120,0);continue}
  if(s.room===0&&s.index===2&&s.phase===0&&s.x<40&&s.y===0&&s.x>39)g.jump();
  if(s.room===2&&s.index===1&&!detours.has('scale')){
    if(s.shards>0)detours.add('scale');else {x=26;y=8.3;op='gem'}
  }
  if(s.room===3&&s.index===2&&!detours.has('attic')){
   if(s.shards>=2)detours.add('attic');else{x=90;y=5.8;op='gem'}
  }
  if(s.room===4&&s.index===3&&s.phase===1&&s.shards<3){
   x=102;y=2;op='jar'
  }
  if(op==='push'){
    if(!s.phase&&!s.pushed&&Math.abs(s.x-x)<1.1&&Math.abs(s.y-y)<.7)g.down()
    if(s.x<=x+s.pushed+.2&&Math.abs(s.y-y)<.7)x=arg;else x-=1.5
  }
  if(op==='echo'&&s.ground&&Math.abs(x-s.x)<.9)g.jump();
  if(s.room===2&&y===8.3&&s.y<3.6){x=28;y=3.7}
  if(s.room===4&&y===7.3&&s.y<5.3){x=24;y=5.4}
  let dx=x-s.x;
  let axis=clamp(dx*2-s.vx*.05,-1,1);
  const pit=g.zone().pits?.some(([a,b])=>s.x<a&&s.x>a-1.3&&x>a);
  if(op==='throw'){
    if(s.carry&&dx>1&&dx<9&&s.ground)g.down();
    if(s.projectile)axis=0
  }else if(op==='catch'||op==='bounce'){
    if(Math.abs(dx)<2.7&&s.ground&&s.y<=y+.1)g.jump()
  }else if(pit||s.ground&&g.zone().pits?.some(([a,b])=>s.x>a-1.4&&s.x<b&&dx>2)||y-s.y>1&&Math.abs(dx)<4.8&&s.ground)g.jump();
  if(s.jumps===1&&s.v<=1&&(y-s.y>.1||g.zone().pits?.some(([a,b])=>s.x>a-.6&&s.x<b-.4)&&Math.abs(dx)>1.9))g.jump();
  if(Math.abs(dx)<.6&&s.ground&&op!=='catch'&&op!=='bounce'){
   if(s.y>y+1)g.down();
   else if(Math.abs(s.y-y)<.85&&!['walk','wait','land','gem','push','echo'].includes(op))g.down()
  }
  if(Math.abs(dx)<1.1&&s.ground&&s.y<y-.9&&op==='gem')g.jump();
  g.step(1/120,axis,op==='pull'||g.items[s.room].some(p=>!p.taken&&p.art==='crate'&&Math.abs(s.x-p.x)<.84&&Math.abs(s.y-p.y)<.6))
 }

 }else{
 let last='',slam=''
 for(let i=0;i<60000&&!s.done;i++){
  if(!observe())continue
  const b=g.goal(),d=s.z-length*s.n
  const pick=g.task()[3].find(p=>p.z===b?.z&&p.art===decisions.get(g.task()[0]))||b
  let x=pick?.x||0
  if(!s.y&&g.pickups.some(p=>!p.taken&&p.art==="pulse"&&p.z-s.z>1.1&&p.z-s.z<1.24))g.jump()
  if(s.stopReason?.includes('Cofre'))g.down()
  let id=s.n+'-'+s.phase
  if(b&&b===pick&&!s.delay&&last!==id&&b.z-d<(['slam','jump'].includes(b.move)?1.75:b.move==='heal'?1.6:.73)&&Math.abs(s.x-x)<.85){
   if(['slam','jump'].includes(b.move))g.jump()
   if(['duck','press','heal'].includes(b.move))g.down()
   last=id
  }
  if(s.y>.1&&pick===b&&b?.move==='slam'&&b.z-d<.72&&slam!==id&&last===id){g.down();slam=id}
  if(s.n===1&&s.phase===2&&d>20&&!s.shards)g.down()
  if(s.n===17&&s.phase===1)x=1.55
  if(s.n===23&&s.phase===3){x=-2;if(d>24.4)g.down()}
  g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1))
 }
 }
 const info=JSON.stringify([seed,known,probe,decisions.get(g.task()[0]),g.goal(),s.n,g.task()[0],s.phase,s.x,s.z,s.stopReason,s.lives,s.deaths,errors])
 assert(s.done&&won!==lost,info)
 assert(s.lives+s.deaths<=5,info)
 if(known)assert(won&&errors===(probe<0?0:1),info+' probe '+probe)
 if(won){assert(stage);assert.equal(solved.size,dictionary.size);assert.deepEqual(spoken,[...dictionary.keys()])}
 if(lost)assert(errors>=3,info)
 return won
}
export function fieldTrials(source){
 const tasks=source.words||source.sections.flatMap(z=>z.words)
 const dictionary=new Map(tasks.map(([word,,,points])=>[word,source.id===2?points.find(p=>p[3]!=='wrong')[2]:points.find(b=>b.move!=='miss'&&points.some(o=>o.z===b.z&&o.move==='miss')).art]))
 const layouts=new Set()
 let wins=0,losses=0
 for(let seed=1;seed<=20;seed++){
  const course=fieldCourse(source,random(977*seed))
  layouts.add(JSON.stringify(course))
  if(play(course,seed,true,dictionary))wins++
  if(!play(course,seed,false,dictionary))losses++
 }
 // Independently exercise late decoys that guessing players may never reach.
 for(let n=0;n<tasks.length;n++)play(fieldCourse(source,random(100+n)),1,true,dictionary,n)
 assert.equal(layouts.size,20)
 console.log(source.name,layouts.size,'layouts, informed wins',wins,'guessing losses',losses)
 assert.equal(wins,20);assert(losses>=18)
}
