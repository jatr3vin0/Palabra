import {run,clamp,length} from './support.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
export function drive(course){
 const words=fs.readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').filter(l=>l.startsWith('"'+course.id+'",')).map(l=>l.split('"')[9]);
 assert.deepEqual(course.words.map(w=>w[0]),words)
 let best=999,worst=0;
 for(let seed=1;seed<=25;seed++){
  const log=[],g=run(course,seed,(a,b)=>{if(a==='report')log.push(b)}),s=g.s;
  g.reveal();let last='',was=false;const missed=new Set()
  for(let i=0;i<65000&&!s.done;i++){
   const b=g.goal(),d=s.z-length*s.n,id=s.n+'-'+s.phase;
   if(s.delay){
    if(!was&&missed.has(s.n))throw Error(JSON.stringify([seed,id,b,log.slice(-3)]));
    missed.add(s.n);was=true;last='';g.step(1/120,0);continue
   }
   was=false;
   // In the app a deliberate wrong lane stops at the prop. It never
   // enters the standalone restart delay. Check that exact recovery.
   if(seed===2&&s.paired&&!missed.has(s.n)&&b&&b.z-d<1.1&&s.stopReason&&Math.abs(s.x-b.x)>=1){
    assert.equal(s.phase,0)
    assert(!log.some(r=>r[0]===s.n&&r[1]===false))
    missed.add(s.n)
   }
   const fail=seed===2&&!missed.has(s.n);
   let x=b?.x??0;
   if(s.arena){x=s.arena<2?-1.6:g.seal();if((s.arena>2&&!s.crossed||s.counters===1&&s.arena>1.22&&s.arena<1.52)&&!s.y)g.jump();g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1),s.counters===2&&s.arena<2);continue}
   if(fail)x=x>=0?-2.5:2.5;
   const movingHazard=s.fair&&(s.n<5||s.cart)||s.mine&&(s.racing||s.paired&&s.n>=5&&s.n<=9)
   const lionApproach=s.lions&&(d>=2.6&&d<3.8||d>=10.6&&d<11.8)
   if((movingHazard&&d>=2.55&&d<3.75||lionApproach)&&!s.y&&!s.jumps)g.jump();
   if(b&&!fail&&(seed!==2||!s.paired||Math.abs(s.x-b.x)<.7)&&last!==id&&b.z-d<(b.move==='jump'?(s.cart?2.3:1.52):b.move==='toss'?1.6:.91)){
    if(['jump','toss'].includes(b.move))g.jump();
    if(b.move==='press'||b.move==='heal')g.down();
    last=id
   }
   g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1))
  }
  assert(s.done,JSON.stringify([seed,s.n,s.phase,s.x,s.z-length*s.n,s.stopReason,g.goal(),missed.size]));assert.equal(s.shards,3);assert.equal(s.awarded,words.length);
  assert.equal(log.filter(r=>r[1]===null).length,words.length)
  if(seed===2)assert.equal(missed.size,words.length);
  else{best=Math.min(best,s.clock);worst=Math.max(worst,s.clock)}
 }
 console.log(course.id,best.toFixed(1),worst.toFixed(1))
}
