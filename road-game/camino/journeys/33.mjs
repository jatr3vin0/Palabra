import {hourAct} from '../hour.ts'
import {play} from './play.mjs'

play(hourAct,({g,s,step,jump,until})=>{
 const view=g.precipiceState
 function go(x){until(()=>Math.abs(s.x-x)<.054,()=>step(Math.sign(x-s.x)))}
 function landOn(x,index){
  jump();go(x);until(()=>view().support===index)
 }
 go(1.51)
 landOn(3.04,1)
 landOn(5.26,2)
 go(5.66)
 landOn(7.75,3)
 jump()
 until(()=>s.room===1,()=>step(1))
 until(()=>view().ride,()=>{
  const p=view(),m=p.minute
  if(p.support>=0&&m.y<1.66&&Math.abs(s.x-m.x)<.66)jump()
  step(Math.abs(m.x-s.x)<.085?0:Math.sign(m.x-s.x))
 })
 until(()=>view().ride&&s.x>6.81&&s.y<2.17)
 jump();go(7.57)
 until(()=>view().marker)
 until(()=>s.room===2,()=>step(1))
 go(4.19);jump()
 until(()=>s.done,()=>step(s.x<9.47?1:0))
})
