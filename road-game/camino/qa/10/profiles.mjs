import {platform} from '../../side.ts';
import {baths} from '../../paths/09.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=baths;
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
 if(profile==='wrong'){s.x=10;s.y=0;g.down();assert.equal(s.reported.at(-1),false)}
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
  if(s.n===12&&s.phase===2&&s.shards===0){x=82;y=4;m='gem'}
  if(s.n===18&&s.shards===1){x=102;y=6;m='gem'}
  if(s.n===22&&!s.phase&&s.shards===2){x=69;y=0;m='gem'}
  let dx=x-s.x,dy=y-s.y,dist=Math.abs(dx),axis=clamp(dx*2-s.vx*.05,-1,1);
  if(s.water){
   if(m==='route'&&seed%2===0&&dist<.6)axis=-1;
   if(y===0&&dist<4&&s.y>.4&&!s.dive)g.down();
   if(y>=3&&dist<2&&(s.dive||y===4)&&s.y<y-.45)g.jump();
   if(dist<.64&&Math.abs(dy)<.82&&!['gem','wait','walk'].includes(m))g.down();
   g.step(1/120,axis);continue
  }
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
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,25);
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
