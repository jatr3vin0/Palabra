import {axleAct} from '../axle.ts'
import {play} from './play.mjs'
play(axleAct,({s,go,step,wait,until,act,jump})=>{
 act();go(6);act();until(()=>s.room===1,()=>step(1));go(3.5);wait(155,true);until(()=>s.room===2,()=>step(1))
 go(4);wait(120);jump();go(8);wait(400,true)
})
