import {windowsAct} from '../windows.ts'
import {play} from './play.mjs'
play(windowsAct,({g,s,go,step,until,jump,act})=>{
 const house=g.houseNetwork
 act();go(3.48);until(()=>house().open[0]);act()
 go(5.03);act();go(8.5);act()
 go(5.35);until(()=>house().open[1]);act()
 go(3.18);act();go(6.78,1,true);act();go(8.26,1,true);act()
 go(6.95);act()
 act();until(()=>s.x>=3.31);jump();until(()=>s.x>=4.37)
 until(()=>house().lined,()=>step(0,true))
 go(8.58,1,true);act();go(9.08,1,true)
 until(()=>house().health===1,()=>step(0,true))
 go(9.21,1,true);act()
 go(4.04,1,true);jump();until(()=>s.done,()=>step(1))
})
