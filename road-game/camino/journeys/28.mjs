import {brineAct} from '../brine.ts'
import {play} from './play.mjs'

play(brineAct,({g,s,act,until,step,jump})=>{
 until(()=>s.x>=7.33,()=>step(1,true))
 until(()=>s.room===1,()=>step(0,true))
 act()
 until(()=>s.x>2.53,()=>step(1))
 jump()
 until(()=>g.brineState().block>=6.52,()=>step(s.x<6.66?1:0))
 act()
 until(()=>s.room===2)
 for(const [takeoff,landing] of [[2.47,4.17],[4.65,6.85],[7.82,9.36]]){
  until(()=>s.x>=takeoff,()=>step(1))
  until(()=>s.y===0||g.brineState().standingOnCrab)
  jump()
  until(()=>s.x>=landing,()=>step(1))
 }
 until(()=>s.room===3,()=>step(1))
 for(const x of [3.02,6.82,3.38,7.08,3.17,6.72]){
  until(()=>Math.abs(s.x-x)<.33,()=>step(Math.sign(x-s.x)))
  jump()
  step()
 }
})
