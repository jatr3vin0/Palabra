import {rushAct} from '../rush.ts'
import {play} from './play.mjs'

play(rushAct,({g,s,step,until,jump,act})=>{
 let lastPump=-1
 until(()=>s.done,()=>{
  const f=g.rushState(),event=f.upcoming
  const distance=event?event.z-f.z:Infinity
  let x=5
  if(event?.key==='tree'&&distance<7)x=2.1
  if(event?.key==='lightning'&&distance<7)x=6.04
  if(event?.key==='wagon'&&distance<7){
   const eta=s.t+distance/Math.max(3,f.speed)
   x=5+Math.sin(eta*2.28+.42)*2.39
  }
  if(event?.key==='pit'&&distance<1.43&&!s.y||event?.key==='wagon'&&distance<1.71&&!s.y)jump()
  if(f.z>=f.courseEnd-14&&s.t-lastPump>.25){lastPump=s.t;act()}
  const motion=Math.abs(x-s.x)>.055?Math.sign(x-s.x):0
  step(motion,event?.key==='slide'&&distance<2.25)
 })
})
