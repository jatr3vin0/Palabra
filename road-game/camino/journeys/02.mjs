import {recordJourney} from './trace.mjs'
import {pilgrimage} from '../pilgrimage.ts'
import assert from 'node:assert/strict'
for(const armor of [0,2]){
 const main={level:1,coins:0,shield:armor,stats:{enemySlow:armor?.7:1},shards:0}
 let finished=0
 const g=recordJourney(pilgrimage(main,()=>{},()=>finished++)),s=g.s
 const actions=[[40,0],[89,1],[104,0],[111,0],[149,0],[159,1],[169,0],[179,1]]
 for(let i=0;i<10000&&!s.done;i++){
  let z=s.z
  if(actions.length&&z>=actions[0][0])actions.shift()[1]?g.jump():g.down()
  if(z>72&&z<81&&i%19===0)g.down()
  const x=z>4&&z<9?-1.6:z>16&&z<21?1.6:z>71&&z<82?-2:z>130&&z<135?1.7:0
  g.step(1/120,Math.max(-1,Math.min(1,(x-s.x)*5)),false)
  if(s.deaths)break
 }
 console.log(s.z,s.elapsed,finished,main,g.objects.filter(o=>o.used).map(o=>o.k))
 assert(finished===1&&s.gem&&s.gates===2&&main.shield===armor&&g.objects.find(o=>o.k==='treasure').used)
}
