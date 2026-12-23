import {platform} from '../../side.ts';
import {market} from '../../paths/02.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=market;
const words=course.sections.flatMap(x=>x.words)
for(const [i,profile] of ['beginner','skilled','straight','random','wrong','explorer','speed','armored','base','distracted'].entries()){
 const seed=i+1
 const log=[],g=platform(course,seed,(a,b)=>{if(a==='report')log.push(b)},profile==='armored'?{crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}}:{}),s=g.s;
 s.engaged=true
 if(profile==='straight'||profile==='random'){
  for(let j=0;j<925;j++){
   if(profile==='random'&&j%107===0)g.jump()
   if(profile==='random'&&j%63===0)g.down()
   g.step(1/120,profile==='straight'?1:Math.sin(j*.69),false)
  }
  assert(!s.awarded)
 }
 if(profile==='wrong'){s.x=14;s.y=1.7;g.down();assert.equal(s.reported.at(-1),false)}
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();
 let last='',t0=0,detours=new Set(),target,hold=false;
 for(let t=0;t<55000&&!s.done;t++){
  if(profile==='distracted'&&t%290===0)continue;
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
  let axis=clamp(dx*2-s.vx*.05,-1,1);if(profile==="beginner"&&t-t0<30&&s.ground&&s.n<2){g.step(1/120,0);continue}if(profile==="speed"&&Math.abs(dx)>1)axis=Math.sign(dx);
  const pit=g.zone().pits?.some(([a,b])=>s.x<a&&s.x>a-1.3&&x>a);
  if(op==='throw'){
    if(dx<=3)axis=-1;if(s.carry&&dx>1&&dx<9&&s.ground)g.down();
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
 console.log(profile,s.awarded,s.shards,s.deaths)
}
