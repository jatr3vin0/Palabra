import {run,length,clamp} from './support.ts';
import {gatehouse} from '../paths/04.ts';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
assert.deepEqual(gatehouse.words.map(w=>w[0]),readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"4",')).map(row=>row.split('"')[9]));
for(let seed=1;seed<=25;seed++){
 const log=[],g=run(gatehouse,seed,(type,value)=>{if(type==='report')log.push(value)}),s=g.s;
 g.reveal();
 let last='',missed=new Set(),slam='',trialDeaths=0,trialShields=0;
 for(let i=0;i<60000&&!s.done;i++){
  const b=g.goal(),d=s.z-length*s.n;
  const fail=seed===2&&!missed.has(s.n);
  let x=b?.x||0;
  // Miss the route in empty space. Choosing actual decoys on every
  // stretch now ends the run (tested separately in field-test.mjs).
  if(fail)x=s.n===10?-2.5:0;
  if(seed===3&&s.n===6)x=0;
  if(s.delay){if(missed.has(s.n)&&last!=='reset')throw Error(JSON.stringify([seed,s.n,s.z,s.x,s.phase,log.slice(-3)]));missed.add(s.n);last='reset'}
  if(s.stopReason?.includes('Cofre'))g.down();
  let id=s.n+'-'+s.phase;
  if(b&&!fail&&!s.delay&&last!==id&&b.z-d<(['slam','jump'].includes(b.move)?1.75:b.move==='heal'?1.6:.73)){
   if(['slam','jump'].includes(b.move))g.jump();
   if(['duck','press','heal'].includes(b.move))g.down();
   last=id
  }
  if(!fail&&b?.move==='slam'&&b.z-d<.72&&slam!==id){g.down();slam=id}
  if(!fail&&!s.delay){
   if(s.n===1&&s.phase===2&&d>20&&!s.shards)g.down();
   if(s.n===17&&s.phase===1)x=1.55;
   if(s.n===23&&s.phase===3){x=-2;if(d>24.4)g.down()}
  }
  const trial=seed===3&&s.n===6&&!s.practice
  const deaths=s.deaths,shield=s.shield
  g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1));
  if(trial&&s.practice){trialDeaths+=s.deaths-deaths;trialShields+=Math.max(0,shield-s.shield)}
 }
 assert(s.done,JSON.stringify([g.task(),s.n,s.z,s.phase,log.length]));
 assert.equal(log.filter(l=>l[1]===true).length,seed===2||seed===3?24:25);
 assert.equal(log.filter(l=>l[1]===null).length,25);
 if(seed===2){
  assert.equal(missed.size,24);
  assert(log.some(([word,value])=>word===6&&value===false));
 }
 if(seed===3){
  assert.equal(trialDeaths,1)
  assert.equal(trialShields,0)
 }
 if(seed===1)console.log('base run',s.clock,'s,',log.length,'events',s.shards);
 if(s.shards<3)console.log(seed,g.pickups.filter(p=>['stairGem','shard','hidden'].includes(p.art)))
 assert.equal(s.shards,3)
}
