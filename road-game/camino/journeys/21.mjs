import {nightAct} from '../night.ts'
import {play} from './play.mjs'
play(nightAct,({g,s,go,jump,act,step,until})=>{
 const run=()=>{
  const x=[2,8,5,2,8,2][g.nightState().cell]
  if(s.tip.includes('Barro'))jump()
  step(Math.abs(x-s.x)>.04?Math.sign(x-s.x):0)
 }
 act()
 until(()=>g.nightState().z>=18,run)
 until(()=>s.room===1,run)
 until(()=>s.tip.startsWith('¡Ahora!'));until(()=>s.room===2,()=>step(1))
 for(const x of [2,8,2,8]){go(x);jump();step()}
})
