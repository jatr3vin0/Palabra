import {forgeAct} from '../forge-act.ts'
import {play} from './play.mjs'
play(forgeAct,({s,step,until,go,wait,jump,act})=>{
 act();go(6);wait(180,true);until(()=>s.room===1,()=>step(1))
 for(const x of [5,2,8]){go(x);jump();step();wait(102)}
 go(5,1,true);act();jump();go(7,1,true);act();go(5,1,true);wait(80)
 until(()=>s.room===3,()=>step(1,true));go(4);act();until(()=>s.done,()=>step(1))
})
