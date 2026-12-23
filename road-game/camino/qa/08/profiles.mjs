import {platform} from '../../side.ts';
import {twins} from '../../paths/07.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=twins;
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
 if(profile==='wrong'){s.x=11;s.y=0;g.down();assert.equal(s.reported.at(-1),false)}
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();
 let key='',at=0;
 for(let t=0;t<50000&&!s.done;t++){
  if(profile==="beginner"&&t<64){g.step(1/120,0);continue}
  if(profile==="distracted"&&t%300===0)continue
  if(s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  if(s.n===1&&s.phase===2&&s.shards===0){x=29;y=0;m='gem'}
  if(s.n===12&&s.shards===1){x=57;y=6;m='gem'}
  if(m==='rush'&&s.shards===2){x=61;y=4;m='gem'}
  if(m==='push')x=s.x<x+s.pushed+.2&&Math.abs(y-s.y)<.7?a:x-1.5;
  let dx=x-s.x,dy=y-s.y,dist=Math.abs(dx),axis=clamp(dx*2-s.vx*.05,-1,1);
  if(m==='echo'&&s.ground&&dist<1)g.jump()
  if(s.ground&&dist<(['bounce','smash'].includes(m)?2.3:5.4)&&(dy>.6||['bounce','smash'].includes(m)))g.jump();
  if(s.jumps===1&&s.v<1&&dy>.05)g.jump();
  if(s.ground&&dist<.57){
   if(dy< -1)g.down();
   else if(Math.abs(dy)<.7&&!['smash','echo','guard','push','crush','crawl','bounce','land','walk','gem','wait','dash'].includes(m))g.down()
  }
  g.step(1/120,axis,m==='pull')
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,24);
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
