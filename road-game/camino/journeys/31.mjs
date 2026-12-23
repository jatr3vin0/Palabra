import {promiseAct} from '../promise-act.ts'
import {play} from './play.mjs'

play(promiseAct,({g,s,go,until,step,act,jump})=>{
 const castle=g.castleState
 go(1.9);act()
 go(7.71);act()
 until(()=>s.x<1.27,()=>step(-1))
 act()
 go(2.85);act()
 until(()=>castle().heat<.18)
 act()
 go(9.12);act()
 until(()=>castle().wallOpen,()=>step(1,true))
 go(9.12);act()
 until(()=>s.done,()=>{
  const f=castle()
  const lane=[8.05,2.03,5.08,8.09][Math.min(3,f.passed)]
  if(f.passed===2&&f.escapeZ>51.12&&!s.y)jump()
  step(Math.abs(s.x-lane)<.055?0:Math.sign(lane-s.x))
 })
})
