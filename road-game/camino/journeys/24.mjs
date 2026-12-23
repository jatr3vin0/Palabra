import {paradeAct} from '../parade.ts'
import {play} from './play.mjs'
play(paradeAct,({g,s,until,step,act,go})=>{
 act()
 for(const [i,x] of [2.75,5.02,7.28].entries()){
  go(x-.34)
  until(()=>g.fairState().alleyGates[i]&&(s.a+i*.59)%1.55<.72)
  go(x+.31)
 }
 until(()=>s.room===1,()=>step(1))
 go(3.03)
 until(()=>s.room===2,()=>{
  const t=s.t+.8
  const x=7+1.3*Math.cos(t*2),y=2.22+.72*Math.sin(t*2)
  if(s.art&&Math.abs(s.x+4-x)<.49&&Math.abs(2.36-y)<.53)act()
  else step()
 })
 until(()=>s.done,()=>step(Math.sign((s.tip.includes('izquierda')?2:s.tip.includes('derecha')?8:5)-s.x)))
})
