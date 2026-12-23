
import {platform} from './support.ts';
import {clamp} from '../route.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
export function check(course,detour){
const words=fs.readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"'+course.id+'",')).map(l=>l.split('"')[9]);
assert.deepEqual(course.sections.flatMap(a=>a.words.map(w=>w[0])),words)
for(let seed=1;seed<=25;seed++){
 const g=platform(course,seed,()=>{}),s=g.s;
 g.reveal();
 let key='',at=0;
 for(let t=0;t<50000&&!s.done;t++){
  if(s.travel||s.ladder||s.boat||s.delay||s.projectile){g.step(1/120,0);continue}
  let [x,y,k,m,a]=g.goal();
  if(key!==s.n+'-'+s.phase){key=s.n+'-'+s.phase;at=t;if(process.env.LOG)console.log(t,key,s.x,s.y,s.deaths)}
  if(t-at>2400)throw Error(JSON.stringify([seed,key,s.x,s.y,s.v,s.vx,s.carry,s.shards,s.deaths,g.goal()]))
  const extra=detour(s,g,seed);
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
  const brace=g.items[s.room].some(p=>!p.taken&&Math.abs(s.y-p.y)<.6&&(
   p.art==='pendulum'&&Math.abs(s.x-g.swingX(p.x))<1.05||
   ['crate','stack','brick','cracked'].includes(p.art)&&Math.abs(s.x-p.x)<.84
  ))
  g.step(1/120,axis,m==='pull'||brace)
 }
 assert(s.done);assert.equal(s.shards,3);assert.equal(s.awarded,words.length);
 if(seed<3)console.log(seed,s.clock.toFixed(1),s.deaths,s.shards,s.coins)
}
}
