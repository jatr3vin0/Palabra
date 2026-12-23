import {graceAct} from '../grace.ts'
import {play} from './play.mjs'
play(graceAct,({s,step,until,jump})=>{
 until(()=>s.x>7,()=>step(1))
 until(()=>!s.art,()=>step(0,true));jump()
 until(()=>s.x<3.6,()=>step(-1));jump()
 until(()=>s.x<2,()=>step(-1));until(()=>s.y===0)
 until(()=>s.x>7.6,()=>step(1));jump();until(()=>s.room===1,()=>step(1))
 until(()=>s.done,()=>step(Math.sign((s.a>6.4?5:Math.floor(s.a/1.3)%2?8:2)-s.x)))
})
