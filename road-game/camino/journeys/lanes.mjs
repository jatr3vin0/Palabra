import {yard} from '../paths/00.ts'
import {laneAxis} from '../touch.ts'
import {run,length} from '../route.ts'
import assert from 'node:assert/strict'
for(let seed=1;seed<=25;seed++){
 const g=run(yard,seed,()=>{}),s=g.s
 g.reveal()
 let last=''
 for(let step=0;!s.done&&step<60000;step++){
  const b=g.goal(),d=s.z-length*s.n
  const lane=Math.round((b?.x||0)/1.66)
  if(s.delay)last=''
  if(b&&!s.delay&&last!==s.n+':'+s.phase&&b.z-d<(b.move==='jump'?1.85:1.05)){
   if(b.move==='jump')g.jump()
   if(b.move==='press')g.down()
   last=s.n+':'+s.phase
  }
  g.step(1/120,laneAxis(lane,s.x,s.vx))
 }
 assert(s.done&&s.lives>0&&s.awarded===25,JSON.stringify({seed,n:s.n,awarded:s.awarded,x:s.x}))
}
console.log('All 25 path objectives reached using the thumb lanes across 25 seeds')
