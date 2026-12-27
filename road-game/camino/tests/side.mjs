import {platform,standaloneSide} from './support.ts';
import {market} from '../paths/02.ts';
import {clamp} from '../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=market;
const words=readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"'+course.id+'",')).map(l=>l.split('"')[9]);
assert.deepEqual(course.sections.flatMap(a=>a.words.map(w=>w[0])),words);
function play(seed){
 const log=[],g=platform(course,seed,(a,b)=>{if(a==='report')log.push(b)}),s=g.s;
 g.reveal();
 let last='',t0=0,detours=new Set(),target,hold=false;
 for(let t=0;t<55000&&!s.done;t++){
  let [x,y,k,op,arg]=g.goal();
  const key=s.n+'-'+s.phase;
  if(key!==last){last=key;t0=t;}
  if(t-t0>2400)throw Error(JSON.stringify([seed,g.task(),s.phase,s.x,s.y,s.vx,s.v,s.carry,s.pushed,s.checkpoint,s.delay,s.charge,s.shards]));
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
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,words.length);
 if(seed===1)console.log(course.name,s.clock,s.shards,log.length,s.coins)
}
for(let i=1;i<=25;i++)play(i)
for(let i=0;i<course.sections.length;i++)for(const [n,word] of course.sections[i].words.entries()){
 // Only the standalone game grades wrong props. In the app the sign
 // already graded the answer, so the same prop must not charge twice.
 const g=standaloneSide(course,1,()=>{}),s=g.s;s.room=i;s.index=n;
 for(const [x,y,k,op] of word[3])if(op==='wrong'){
  const lives=s.lives
  s.x=x;s.y=y;g.down()
  assert.equal(s.reported.at(-1),false,k)
  assert.equal(s.lives,lives-1,k)
  assert.equal(s.phase,0)
  const app=standaloneSide(course,1,()=>{})
  Object.assign(app.s,{room:i,index:n,x,y,engaged:true,paired:true})
  app.down()
  assert(!app.s.reported.includes(false),k)
  assert.equal(app.s.lives,lives,k)
 }
}
