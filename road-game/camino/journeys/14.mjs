import {slumberAct} from '../slumber.ts'
import {play} from './play.mjs'
play(slumberAct,({s,go,jump,step,wait,until})=>{
 go(8,1,true);wait(130);jump();until(()=>s.room===1,()=>step(1))
 until(()=>s.room===2,()=>step(1,true))
 wait(114,true);jump();step();until(()=>s.x>5.4);jump();until(()=>s.done,()=>step(1))
})
