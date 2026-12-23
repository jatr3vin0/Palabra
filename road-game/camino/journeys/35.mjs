import {flatterAct} from '../flatter.ts'
import {play} from './play.mjs'

play(flatterAct,({g,s,step,until,wait,go,act})=>{
 const fork=g.flatterState
 for(let i=0;i<2;i++){
  until(()=>s.room===5,()=>step(-1))
  go(5.72);act()
  if(i===0){go(7.42);act()}
  until(()=>s.room!==5,()=>step(1))
 }
 go(2.08);act()
 for(let i=0;i<3;i++){act();wait(12)}
 until(()=>fork().cable>=8.03)
 wait(56,true)
 until(()=>fork().cable>=14.03,()=>{
  if(fork().speed<2.2)act()
  step()
 })
 until(()=>Math.abs(s.x-7.85)<.07,()=>step(1))
 until(()=>s.room===4,()=>{
  if(fork().speed<4.6)act()
  step()
 })
 go(7.6)
 for(let i=0;i<3;i++){act();wait(62)}
 until(()=>s.done,()=>step(1))
})
