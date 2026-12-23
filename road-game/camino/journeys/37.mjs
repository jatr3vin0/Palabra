import {elasticAct} from '../elastic.ts'
import {play} from './play.mjs'
play(elasticAct,({g,s,go,step,until,act,jump})=>{
 const pad=()=>g.elasticState()
 const ready=(i,window=()=>true)=>until(()=>pad().mounted===i&&pad().lowest&&window())
 jump();go(3)
 until(()=>pad().mounted===0)
 act()
 ready(0)
 jump()
 until(()=>pad().keyUsed)
 until(()=>s.room===1,()=>step(1))
 act()
 until(()=>s.room===2,()=>step(1))
 const high=[3,6.13,3.48,6.57]
 for(let i=0;i<3;i++){
  ready(i,()=>s.a%4.65<1.22||s.a%4.65>4.06)
  jump()
  go(high[i+1])
  until(()=>pad().mounted===i+1)
 }
 ready(3,()=>s.a%4.65<1.45||s.a%4.65>4.06)
 jump();go(5.25)
 until(()=>pad().onBell)
 act()
})
