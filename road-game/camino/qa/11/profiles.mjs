import {platform} from '../../side.ts';
import {rakeShop} from '../../paths/10.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=rakeShop;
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
 if(profile==='wrong'){const wrong=words[0][3].find(b=>b[3]==='wrong');if(wrong){s.x=wrong[0];s.y=wrong[1];g.down();assert.equal(s.reported.at(-1),false)}}
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();
 let key='',at=0;
 for(let t=0;t<80000&&!s.done;t++){
  if(s.travel||s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(profile==='beginner'||profile==='distracted'&&s.phase===0){for(let j=0;j<(profile==='beginner'?55:110);j++)g.step(1/120,0);continue}if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  if(s.n===5&&s.phase===2&&!s.shards){x=41;y=6.2;m='gem'}
  if(s.n===15&&s.phase===4&&s.shards===2){x=65;y=4;m='gem'}
  if(m==='push')x=s.x<x+s.pushed+.2&&Math.abs(y-s.y)<.7?a:x-1.5;
  let dx=x-s.x,dy=y-s.y,dist=Math.abs(dx),axis=clamp(dx*2-s.vx*.05,-1,1);
  if(m==='bump'&&Math.abs(dy)<.1&&s.ground&&dist<.6)g.jump();
  if(m==='echo'&&s.ground&&dist<1)g.jump()
  if(s.ground&&dist<(m==='bounce'?2.3:5.4)&&(dy>.6||m==='bounce'))g.jump();
  if(s.jumps===1&&s.v<1&&dy>.05)g.jump();
  if(s.ground&&dist<.57){
   if(dy< -1)g.down();
   else if(Math.abs(dy)<.7&&!['bump','echo','guard','push','crush','crawl','bounce','land','walk','gem','wait','dash'].includes(m))g.down()
  }
  g.step(1/120,axis,m==='pull')
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,24);
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
