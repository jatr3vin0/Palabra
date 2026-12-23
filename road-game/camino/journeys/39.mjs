import {lockAct} from '../locks.ts'
import {play} from './play.mjs'
play(lockAct,({g,s,act,until,step})=>{
 const river=()=>g.lockState()
 const go=x=>{
  const axis=Math.sign(x-s.x)
  until(()=>(s.x+s.vx*.08-x)*axis>=-.02,()=>step(axis))
 }
 for(const [i,x] of [3.02,1.31,2.19].entries()){
  go(x);act()
  go(5.82);act()
  until(()=>river().gate>i,()=>step(1))
  until(()=>river().backwash===0)
 }
 go(3.14);act()
 until(()=>river().atDock,()=>step(1,true))
 act()
 until(()=>s.room===2,()=>step(1))
 until(()=>river().fork===1,()=>step(1))
 until(()=>s.room===3,()=>step(.62))
 go(2.02);act();go(7.94)
 until(()=>river().lockStep===2,()=>step(0,true))
 go(5.05)
 until(()=>river().lockDepth>1.53)
 act()
 until(()=>s.done,()=>step(1))
})
