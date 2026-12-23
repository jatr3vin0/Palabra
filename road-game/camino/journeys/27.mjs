import {silverAct} from '../silver.ts'
import {play} from './play.mjs'
play(silverAct,({g,s,go,step,until,jump,act})=>{
 const mine=g.mineState
 const at=z=>until(()=>mine().z>=z)
 at(15);go(2.03);at(20.1);act()
 at(42.64);jump()
 at(50.2);until(()=>mine().z>=54.12,()=>step(0,true))
 go(5.15)
 at(75);go(7.66)
 at(90);act()
 until(()=>s.done)
})
