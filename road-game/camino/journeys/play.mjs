import {recordJourney} from './trace.mjs'
import assert from 'node:assert/strict'
export function play(level,bot){
 for(const armor of [0,3]){
  const main={shield:armor,stats:{enemySlow:armor?.7:1},coins:0,hints:0,lives:3,shards:0}
  let done=0
  const g=recordJourney(level(main,()=>{},()=>done++)),{s}=g
  const step=(axis=0,held=false)=>g.step(1/120,axis,held)
  const until=(cond,move=()=>step())=>{for(let n=0;n<3600&&!cond();n++)move();assert(cond(),JSON.stringify(s))}
  const go=(x,d=1,held=false)=>until(()=>Math.abs(x-s.x)<.04,()=>step(Math.sign(x-s.x)*d,held))
  const wait=(n,held=false)=>{while(n-->0)step(0,held)}
  const act=()=>{g.down();step()}
  bot({g,s,main,step,until,go,wait,act,jump:g.jump})
  assert.equal(done,1,JSON.stringify(s))
  console.log(level.name,s.t.toFixed(2),main.coins)
 }
}
