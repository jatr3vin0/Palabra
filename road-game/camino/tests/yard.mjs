import {run,length,clamp} from './support.ts';
import {yard} from '../paths/00.ts';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const words=JSON.parse(readFileSync('../data/words-1000.json')).filter(w=>w.tier===1&&(w.rank-1)%4===0);
assert.deepEqual(yard.words.map(w=>w[0]),readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').slice(1,26).map(row=>row.split('"')[9]));
for(let seed=1;seed<=25;seed++){
 let log=[];
 const g=run(yard,seed,(type,value)=>{if(type==='report')log.push(value)});
 const s=g.s;g.reveal();
 let last='',missed=new Set();
 for(let i=0;i<60000&&!s.done;i++){
  const b=g.goal(),d=s.z-length*s.n;
  const fail=seed===2&&!missed.has(s.n);
  let x=b?.x||0;
  if(s.stopReason?.includes('Obstáculo')||s.stopReason?.includes('Cofre'))g.down();if(fail)x=x>0?-2.5:2.5;
  if(s.stopReason&&fail&&b.z-d<1.2){missed.add(s.n);last=''}
  if(b&&Math.abs(s.x-b.x)<.85&&!fail&&!s.delay&&last!==s.n+':'+s.phase&&b.z-d<(b.move==='jump'?1.85:1.05)){
   if(b.move==='jump')g.jump();
   if(b.move==='press')g.down();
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
 const g=run(yard,seed,()=>{}),s=g.s;
 let last='';
 for(let i=0;i<30000&&!s.done;i++){
  const b=g.goal(),d=s.z-length*s.n;
  let x=b?.x||0;
  if(s.n===0&&!b||s.n===1&&d<6.6)x=-1.6;
  if(s.n===5&&!b)x=1.5;
  if(s.n===16&&!b)x=-1.45;
  if(s.well)g.down();
  if(s.n===5&&d>19.1&&d<19.42&&!s.brake)g.down();
  if(s.n===16&&d>22.9&&!s.brake)g.down();
  if(b&&!s.delay&&last!==s.n+':'+s.phase&&b.z-d<(b.move==='jump'?1.85:1.05)){
   if(b.move==='jump')g.jump();
   if(b.move==='press')g.down();
   last=s.n+':'+s.phase
  }
  g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1));
  if(s.delay)last=''
 }
 assert(s.done);assert.equal(s.shards,3,JSON.stringify(g.pickups.filter(p=>p.art==='shard'||p.art==='well')));
}
console.log('25 seeds · 25 retries · 3 shards');
