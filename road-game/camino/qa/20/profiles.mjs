import {run,clamp} from '../../route.ts'
import {valley} from '../../paths/19.ts'
import assert from 'node:assert/strict'
const equipped={crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}}
for(const profile of ['beginner','skilled','straight','random','wrong','explorer','speed','armored','base','distracted']){
 let hits=0,stops=0
 const g=run(valley,1,k=>{if(k==='impact')hits++},profile==='armored'?equipped:{}),s=g.s
 s.engaged=true;g.reveal()
 const tried=new Set(),late=new Set()
 let rng=42
 function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296}
 for(let tick=0;!s.done&&tick<65000;tick++){
  const b=g.goal(),key=s.n+'-'+s.phase,d=s.z-s.n*28
  if(profile==='straight'&&tick<1200){
   g.step(1/120,0)
   if(tick===1199)assert(s.stopReason&&s.z<16&&!s.awarded)
   continue
  }
  if(profile==='random'&&tick<2400){
   if(random()<.04)g.jump()
   if(random()<.04)g.down()
   g.step(1/120,random()*2-1,random()<.3);assert(Number.isFinite(s.z+s.x+s.y))
   continue
  }
  if(profile==='distracted'&&tick%320===0){stops++;continue}
  let x=b?.x||0
   if(s.arena){x=s.arena<2?-1.6:g.seal();if((s.arena>2&&!s.crossed||s.counters===1&&s.arena>1.22&&s.arena<1.52)&&!s.y)g.jump();g.step(1/120,clamp((x-s.x)*3-s.vx*.07,-1,1),s.counters===2&&s.arena<2);continue}
  const wrong=profile==='wrong'&&b&&!tried.has(key)
  if(wrong)x=x>0?-2.35:2.35
  if(profile==='explorer'){
   if(s.n===5&&d<5)x=-1.7
   if(s.n===8&&d>23&&d<26)g.down()
  }
  if(s.stopReason){
   if(/Cofre|Obstáculo/.test(s.stopReason))g.down()
   else if(b&&b.z-d<1.25){tried.add(key);late.add(key)}
  }
  if(b&&!wrong&&Math.abs(s.x-b.x)<.85&&b.z-d<(profile==='beginner'?.87:1.7)){
   if(['surface','jump','toss'].includes(b.move)&&!s.y&&!s.jumps)g.jump()
   if(['press','duck','heal'].includes(b.move))g.down()
   if(b.move==='slam'){if(!s.y&&!s.slamTime)g.jump();if(s.y>.08&&b.z-d<.72)g.down()}
  }
  const input=profile==='speed'?Math.sign(x-s.x):clamp((x-s.x)*3-s.vx*.07,-1,1)
  g.step(1/120,input)
 }
 assert(s.done&&s.awarded===24,JSON.stringify([profile,s.n,s.phase,s.z,s.stopReason]))
 if(profile==='wrong')assert.equal(tried.size,valley.words.flatMap(w=>w[3].filter(b=>b.move!=='miss')).length)
 
 if(profile==='armored')assert.equal(s.lives>=7,true)
 console.log(profile,s.awarded,hits,stops,s.shards,s.settled)
}
