import {spiralAct} from '../spiral.ts'
import {play} from './play.mjs'
play(spiralAct,({s,go,jump,until,step,wait})=>{
 until(()=>s.room===1,()=>{if(!s.y)jump();step(1)})
 until(()=>s.room===2,()=>{jump();step()})
 go(7);jump();until(()=>s.room===3)
 until(()=>s.room===4,()=>step(Math.sign((s.tip.includes('izquierda')?2:8)-s.x)))
 until(()=>s.done)
})
