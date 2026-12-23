import {twinsAct} from '../twins-act.ts'
import {play} from './play.mjs'
play(twinsAct,({g,s,go,step,act,wait,until,jump})=>{
 act();go(7.15);jump();until(()=>s.room===1,()=>step(1))
 until(()=>s.x>=7.95,()=>{if(s.x>2)jump();step(1)})
 until(()=>s.room===2)
 go(4.2);jump();go(6);wait(240);until(()=>s.room===3,()=>step(1))
 act();go(8);act();for(let i=0;i<65;i++)step(-1);act();until(()=>s.done)
})
