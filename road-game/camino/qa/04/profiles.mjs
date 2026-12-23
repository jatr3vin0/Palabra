import {platform} from '../../side.ts';
import {sinai} from '../../paths/03.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=sinai;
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
 if(profile==='wrong'){s.x=8;s.y=0;g.down();assert.equal(s.reported.at(-1),false)}
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();

 let key='',at=0,via=false;
 for(let t=0;t<48000&&!s.done;t++){
  if(profile==='distracted'&&t%320===0)continue
  if(profile==='beginner'&&t<60){g.step(1/120,0);continue}
  if(s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;via=false;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2200||s.deaths>5)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  if(s.n===0&&s.phase===1&&!s.shards){x=13;y=6.7;m='gem'}
  if(s.n===6&&s.shards<2){x=3;y=2.1;m='gem'}
  if(s.n===23&&s.shards<3){x=33;y=16.8;m='gem'}
  if(s.n===11&&s.phase===0&&s.y<9){x=seed%2?28:36;y=2.2;m='chain'}
  if(s.n===8&&s.phase===0&&s.y<12){x=15;y=12.6;m='gem'}
  if(m==='toss')x=a;
  if(m==='push')x=s.x>=x+s.pushed-.1&&Math.abs(y-s.y)<.7?a:x+1.5;
  const dx=x-s.x,dy=y-s.y,dist=Math.abs(dx);
  let axis=clamp(dx*2-s.vx*.05,-1,1),hold=false;
  if(s.n===0&&s.phase===1&&s.y<.1&&s.ground){
   if(s.boost<.62){hold=true;axis=0}else g.jump()
  }else if(s.ground&&dist<(m==='bounce'||m==='smash'?2.3:6.6)&&(dy>.6||['echo','bounce','smash','paint'].includes(m)&&dist<(m==='echo'?1:2.3)))g.jump();
  if(s.jumps===1&&s.v<1&&dy>.05)g.jump();
  if(s.ground&&dist<.57){
   if(dy< -1)g.down();
   else if(Math.abs(dy)<.7&&!['echo','bounce','smash','paint','land','walk','gem','wait','dash','push','attract'].includes(m))g.down()
  }
  if(profile==='speed'&&Math.abs(dx)>2)axis=Math.sign(axis)
  g.step(1/120,axis,hold)
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,24);
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
