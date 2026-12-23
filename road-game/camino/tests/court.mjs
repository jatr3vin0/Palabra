import {interpreter} from '../paths/05.ts';
import {platform} from './support.ts';
import {clamp} from '../route.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const words=fs.readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"5",')).map(l=>l.split('"')[9]);
assert.deepEqual(interpreter.sections.flatMap(a=>a.words.map(w=>w[0])),words)
for(let seed=1;seed<=25;seed++){
 const g=platform(interpreter,seed,()=>{}),s=g.s;
 g.reveal();
 let key='',at=0;
 for(let t=0;t<50000&&!s.done;t++){
  if(s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  if(s.n===0&&!s.shards){x=3;y=0;m='gem'}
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
  g.step(1/120,axis,m==='pull'||g.items[s.room].some(p=>!p.taken&&['crate','stack','brick','cracked'].includes(p.art)&&Math.abs(s.x-p.x)<.84&&Math.abs(s.y-p.y)<.6))
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,25);assert.equal(s.locks,127);assert(s.freed)
 if(seed<3)console.log(seed,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
