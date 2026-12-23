import {run} from '../../route.ts'
import {valley} from '../../paths/19.ts'
import {sealsAct} from '../../seals.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const dt=1/hz
 for(const counters of [0,1,2]){
  const log=[],g=run(valley,1,k=>log.push(k)),s=g.s
  Object.assign(s,{engaged:true,n:15+2*counters,z:(15+2*counters)*28+23,counters,arena:1.499,phase:valley.words[15+2*counters][3].filter(b=>b.move!=='miss').length})
  g.step(dt,0);assert(s.arena<.1&&log.includes('impact'))
  s.arena=5.999;s.tested=true;s.crossed=true;s.x=g.seal()
  g.step(dt,0);assert.equal(s.counters,counters+1);assert.equal(s.arena,0)
 }
 for(const armor of [0,1]){
  const main={shield:armor,coins:0,stats:{enemySlow:1}},g=sealsAct(main,()=>{},()=>{}),s=g.s
  s.x=2;g.down();g.step(dt,0,false)
  for(let i=0;i<hz*2;i++){s.x=3;g.step(dt,0,true);if(s.inv>0)break}
  assert(s.inv>0);assert.equal(main.shield,0)
  s.x=5;for(let i=0;i<hz*5&&!s.score.includes('100%');i++)g.step(dt,0,true)
  assert(s.score.includes('100%'))
  for(let i=0;i<7*hz;i++){s.x=5+3*Math.cos((s.t+dt)*3);s.y=1;s.v=-1;g.step(dt,0,true)}
  assert.equal(s.coins,2)
 }
}
