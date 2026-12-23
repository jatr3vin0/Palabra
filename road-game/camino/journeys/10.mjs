import {bathAct} from '../bath-act.ts'
import {play} from './play.mjs'
play(bathAct,({g,s,act,until,step,jump})=>{
 act();until(()=>s.x>7.5,()=>step(1));act()
 until(()=>s.room===1,()=>{if(s.v<1)jump();step(1)})
 until(()=>s.score.includes('3/3'),()=>{if(s.v<1)jump();step(Math.sign(4.8+Math.sin(s.a)-s.x))})
 until(()=>s.y<1);until(()=>s.x>6.8,()=>step(1));act()
 until(()=>s.done,()=>{if(s.v<1)jump();step(1)})
})
