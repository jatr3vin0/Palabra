import {run,length,clamp} from './support.ts';
import {marsh} from '../paths/01.ts';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const words=JSON.parse(readFileSync('../data/words-1000.json')).filter(w=>w.tier===1&&(w.rank-1)%4===0);
assert.deepEqual(marsh.words.map(w=>w[0]),readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').slice(26,51).map(row=>row.split('"')[9]));
for(let seed=1;seed<=25;seed++){
 let log=[];
 const g=run(marsh,seed,(type,value)=>{if(type==='report')log.push(value)});
 const s=g.s;g.reveal();
 let last='',missed=new Set();
 for(let i=0;i<60000&&!s.done;i++){
  const b=g.goal(),d=s.z-length*s.n;
  // The first lesson waits for a correction instead of charging a life.
  if(seed===2&&!s.n&&!missed.has(0)&&d>=8.73){
   assert.equal(s.phase,0);assert.equal(s.delay,0);assert(s.x>1)
   g.step(1/120,0);assert.equal(s.z,8.74);missed.add(0)
  }
  const fail=seed===2&&!missed.has(s.n);
  let x=b?.x||0;
  if(fail)x=x>0?-2.5:2.5;
  if(s.delay){if(log.length>85)throw Error(JSON.stringify([s.n,s.phase,g.task()]));missed.add(s.n);last=''}
  if(b&&!fail&&!s.delay&&last!==s.n+':'+s.phase&&b.z-d<(b.move==='surface'?.58:b.move==='jump'?1.85:1.05)){
   if(['toss','surface','jump'].includes(b.move))g.jump();
   if(['dive','press'].includes(b.move))g.down();
   last=s.n+':'+s.phase
  }
  g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1));
 }
 assert(s.done,JSON.stringify([g.task(),s.n,s.z,s.phase,log.length]));
 assert.equal(log.filter(l=>l[1]===true).length,25);
 assert.equal(log.filter(l=>l[1]===null).length,25);
 if(seed===2)assert.equal(missed.size,25);
 if(seed===1)console.log('base run',s.clock,'s,',log.length,'events');
}
for(let seed=1;seed<=25;seed++){
 const g=run(marsh,seed,()=>{}),s=g.s;
 let last='';
 for(let i=0;i<35000&&!s.done;i++){
  const b=g.goal(),d=s.z-length*s.n;
  let x=b?.x||0;
  if(s.n===0&&!b||s.n===1&&d<4)x=1.45;
  if(s.n===1&&d>1.9&&d<2.4&&!s.brake)g.down();
  if(s.n===11&&!b||s.n===12&&d<6.8)x=-1.55*Math.sin(s.clock*1.35+12);
  if(s.n===15&&!b||s.n===16&&d<5)x=-1.6;
  if(b&&!s.delay&&last!==s.n+':'+s.phase&&b.z-d<(b.move==='surface'?.58:b.move==='jump'?1.85:1.05)){
   if(['toss','surface','jump'].includes(b.move))g.jump();
   if(['dive','press'].includes(b.move))g.down();
   last=s.n+':'+s.phase
  }
  g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1));
  if(s.delay)last=''
 }
 assert(s.done);assert.equal(s.shards,3,JSON.stringify(g.pickups.filter(p=>p.art==='hollow'||p.art==='island'||p.art==='buoyShard')));
}
console.log('marsh · all shards collected');
