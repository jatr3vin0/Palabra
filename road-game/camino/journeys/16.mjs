import {timberAct} from '../timber.ts'
import {play} from './play.mjs'
play(timberAct,({s,step,until,jump})=>{
 until(()=>s.room===2,()=>step(1,true))
 until(()=>s.x>5,()=>step(1));jump();until(()=>s.done,()=>step(1))
})
