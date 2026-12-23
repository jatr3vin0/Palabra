import {chainAct} from '../chain-act.ts'
import {play} from './play.mjs'
play(chainAct,({s,step,until,act,jump})=>{
 act();act();until(()=>s.room===1,()=>step(1,true))
 act();until(()=>s.x>=4,()=>step(1));act();until(()=>s.x>5.25,()=>step(1));jump();until(()=>s.done,()=>step(1))
})
