import {platform} from '../../side.ts';
import {maul} from '../../paths/16.ts';
import {clamp} from '../../route.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const course=maul;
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
 if(profile==='explorer'){
  const item=g.items[0].find(p=>p.art==='chest'||p.art==='coin')
  if(item){const initial=[s.x,s.y];s.x=item.x;s.y=item.y;if(item.art==='chest')g.down();else g.step(1/120,0);assert(item.taken);[s.x,s.y]=initial}
 }
 let testedWrong=false
 if(profile==='armored')assert(s.lives>=7)
 g.reveal();
 let key='',at=0;
 for(let t=0;t<80000&&!s.done;t++){
  if(s.travel||s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  if(profile==='wrong'&&!testedWrong&&s.phase===0){
   const bad=words[s.n][3].find(b=>b[3]==='wrong')
   if(bad){const saved=[s.x,s.y];s.x=bad[0];s.y=bad[1];g.down();assert.equal(s.reported.at(-1),false);[s.x,s.y]=saved;testedWrong=true}
  }
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(profile==='beginner'||profile==='distracted'&&s.phase===0){for(let j=0;j<(profile==='beginner'?55:110);j++)g.step(1/120,0);continue}if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  const extra=((s,g)=>{
 if(!s.shards&&s.n===0&&s.phase===2)return [19,0]
 if(s.n===6&&s.shards<2)return [42,7]
 if(s.n===22&&s.shards<3)return [38,7]
 const [x,y,k,m,a]=g.goal()
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 if(m==='toss')return [a,y,m]
 if(m==='waveJump'&&s.shock>s.x&&s.shock-s.x<2.5&&s.ground)g.jump()
 if(m==='bossLatch')return [x,y,'bounce']
})(s,g,seed);
  if(extra){[x,y,m='gem']=extra}
  if(m==='push')x=s.x<x+s.pushed+.2&&Math.abs(y-s.y)<.7?a:x-1.5;
  if(s.arbor&&s.ground&&s.y===y&&x>s.x+2&&!g.shelves().some(([l,r,h])=>h===y&&l<=s.x&&r>s.x+1.6)&&y>0)g.jump();
  let dx=x-s.x,dy=y-s.y,dist=Math.abs(dx),axis=clamp(dx*2-s.vx*.05,-1,1);
  if(extra&&s.ground&&Math.abs(g.goal()[0]-s.x)<.62&&dy>1)g.jump()
  if(m==='bump'&&Math.abs(dy)<.1&&s.ground&&dist<.6)g.jump();
  if(m==='echo'&&s.ground&&dist<1)g.jump()
  if(s.ground&&dist<(['bounce','smash'].includes(m)?2.3:5.4)&&(dy>.6||['bounce','smash'].includes(m)))g.jump();
  if(s.jumps===1&&s.v<1&&dy>.05)g.jump();
  if(s.ground&&dist<.57){
   if(dy< -1)g.down();
   else if(Math.abs(dy)<.7&&!['bump','echo','smash','release','guard','push','crush','crawl','bounce','land','walk','gem','wait','dash'].includes(m))g.down()
  }
  if(profile==='speed'&&dist>1.5)axis=Math.sign(dx)
  if(profile==='skilled'&&dist>1.5&&dy>0&&s.ground&&dist<4)g.jump()
  g.step(1/120,axis,m==='pull'||g.items[s.room].some(p=>!p.taken&&['crate','stack','brick','cracked'].includes(p.art)&&Math.abs(s.x-p.x)<.84&&Math.abs(s.y-p.y)<.6))
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,words.length);
 console.log(profile,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
