import {cavernAct} from '../cavern-act.ts'
import {play} from './play.mjs'
play(cavernAct,({g,s,act,go,wait,until,step,jump})=>{
 act();go(2);act();wait(90);go(3);act();go(5.8);act();wait(90)
 until(()=>s.room===1,()=>step(1))
 go(3.78)
 until(()=>s.room===2)
 go(2);act();until(()=>s.room===3,()=>step(1))
 act();go(2.42);jump();go(3.8)
 until(()=>g.cavernState().ledge);act();until(()=>s.done,()=>step(1))
})
