import {dustAct} from '../dust-act.ts'
import {play} from './play.mjs'
play(dustAct,({s,go,wait,act,step,until,jump})=>{
 go(2);wait(70,true);act();go(5);act();until(()=>s.room===1,()=>step(1))
 act();until(()=>s.room===2,()=>step(1,true))
 for(let j=0;j<3;j++){go(7.9-j*2,1,true);jump();wait(48,true);go(7-2*j,1,true);wait(60,true)}
 until(()=>s.done,()=>step(-1,true))
})
