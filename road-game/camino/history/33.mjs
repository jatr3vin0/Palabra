import {cliffFixture} from '../qa/33/clock.mjs'
import assert from 'node:assert/strict'

for(const hz of [30,60,120]){
 const {g,s,tick,stepFor,until,go,view}=cliffFixture(hz)
 go(1.51);g.jump();go(3.04);until(()=>view().support===1)
 until(()=>view().ropeTime>.34)
 until(()=>view().grabs===1,()=>tick(1))
 until(()=>view().support===2)
 until(()=>view().tries===1)
 assert.equal(view().grabs,1)
 s.room=1;s.x=5.07;s.y=s.v=0
 for(let i=0;i<8&&!view().clockHits;i++){
  go(5.04+(view().hourTip.x-5.04)*.20);g.jump();stepFor(.89)
 }
 assert(view().clockHits>0&&s.x<3)
 console.log(hz,'rope and red-hand diagnostics passed')
}
