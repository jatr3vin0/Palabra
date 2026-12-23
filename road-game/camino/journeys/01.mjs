import {recordJourney} from './trace.mjs'
import {pilgrimage} from '../pilgrimage.ts'
import assert from 'node:assert/strict'
for(const armor of [0,2]){
 const main={level:0,coins:0,shield:armor,stats:{enemySlow:armor?.7:1},shards:0}
 let finished=0
 const g=recordJourney(pilgrimage(main,()=>{},()=>finished++)),s=g.s
 const actions=[[8.7,0],[13.8,0],[20.8,0],[25.7,1],[49,0],[56,1],[57.6,0],[64.8,0],[74,1],[75.6,0],[84.8,0],[122.8,0],[137.7,1],[146.5,1],[153.8,0],[167.7,1],[178.8,0]]
 let tunnel=false
 for(let i=0;i<10000&&!s.done;i++){
  if(s.tunnel){tunnel=true;if(s.tx>=3.9&&s.tx<4.1&&!s.y)g.jump();g.step(1/120,1,false);continue}
  if(actions.length&&s.z>=actions[0][0])actions.shift()[1]?g.jump():g.down()
  const x=s.z>97&&s.z<106?1.5:s.z>112&&s.z<120?-1.5:0
  g.step(1/120,Math.max(-1,Math.min(1,(x-s.x)*5)),s.z>98&&s.z<121||s.z>127)
  if(s.deaths)break
 }
 console.log(s.z,finished,main,g.objects.filter(o=>!o.used).map(o=>o.k))
 assert(tunnel&&finished===1&&s.gem&&s.feathers===3&&main.shield===armor+1)
}
