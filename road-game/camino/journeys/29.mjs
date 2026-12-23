import {glowAct} from '../glow.ts'
import {play} from './play.mjs'

play(glowAct,({g,s,step,jump,until,wait})=>{
 const river=g.riverState
 for(let i=0;i<4&&s.room===0;i++){
  for(let n=0;n<104&&s.room===0;n++)step(1)
  if(s.room===0)wait(78)
 }
 for(const letter of [0,1,2]){
  until(()=>river().picked.includes(letter),()=>{
   const state=river(),b=state.leaves[letter],dx=b.x-s.x
   if(s.y===0&&Math.abs(dx)<3.08&&!b.under||state.leafRide>=0&&state.leafRide!==letter&&Math.abs(dx)<3.1)jump()
   step(Math.abs(dx)>.095?Math.sign(dx):0)
  })
 }
 until(()=>s.room===2,()=>{if(!s.y)jump();step(1)})
 until(()=>river().landed,()=>step(1))
 until(()=>s.room===3,()=>step(1))
 until(()=>s.room===4,()=>step(s.x<8.92?1:0))
 until(()=>s.done,()=>{
  const f=river().fish
  if(f.clock>1.39&&f.clock<1.57&&!s.y)jump()
  step(s.x<7.97?1:s.x>8.14?-1:0,true)
 })
})
