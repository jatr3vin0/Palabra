import {rakeShop} from '../paths/10.ts';
import {platform} from './support.ts';
import {clamp} from '../route.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const words=fs.readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"10",')).map(l=>l.split('"')[9]);
assert.deepEqual(rakeShop.sections.flatMap(a=>a.words.map(w=>w[0])),words)
for(let seed=1;seed<=25;seed++){
 const g=platform(rakeShop,seed,()=>{}),s=g.s;
 g.reveal();
 let key='',at=0;
 for(let t=0;t<50000&&!s.done;t++){
  if(s.travel||s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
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
 if(seed<3)console.log(seed,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
