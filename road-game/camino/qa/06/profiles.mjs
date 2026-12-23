import {platform} from '../../side.ts';
import {interpreter} from '../../paths/05.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=interpreter;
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
 if(profile==='wrong'){s.x=14;s.y=0;g.down();assert.equal(s.reported.at(-1),false)}
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();

 let key='',at=0;
 for(let t=0;t<50000&&!s.done;t++){
  if(profile==='distracted'&&t%320===0)continue
  if(profile==='beginner'&&t<60){g.step(1/120,0);continue}
  if(s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  if(s.n===0&&!s.shards&&s.x>7&&s.x<9&&s.ground)g.jump();if(s.n===0&&!s.shards){x=3;y=0;m='gem'}
  if(s.n===7&&!s.phase&&seed%2===0){x=4;m='climb'}
  if(s.n===12&&s.phase===3&&s.shards<2){x=35;y=10.2;m='gem'}
  if(s.n===21&&s.shards<3){x=63;y=10.2;m='gem'}
  let dx=x-s.x,dy=y-s.y,dist=Math.abs(dx),axis=clamp(dx*2-s.vx*.05,-1,1);
  if(s.ground&&dist<(m==='bounce'?2.3:5.4)&&(dy>.6||m==='bounce'))g.jump();
  if(s.jumps===1&&s.v<1&&dy>.05)g.jump();
  if(s.ground&&dist<.57){
   if(dy< -1)g.down();
   else if(Math.abs(dy)<.7&&!['guard','bounce','land','walk','gem','wait','dash'].includes(m))g.down()
  }
  if(profile==='speed'&&dist>2)axis=Math.sign(axis)
  g.step(1/120,axis,m==='pull'||g.items[s.room].some(p=>!p.taken&&['crate','stack','brick','cracked'].includes(p.art)&&Math.abs(s.x-p.x)<.84&&Math.abs(s.y-p.y)<.6))
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,25);assert.equal(s.locks,127);assert(s.freed)
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
