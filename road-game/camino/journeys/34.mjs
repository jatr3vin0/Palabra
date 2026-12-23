import {mirrorsAct} from '../mirrors.ts'
import {play} from './play.mjs'

play(mirrorsAct,({g,s,act,until,go,step,jump})=>{
 const tomb=g.tombState
 go(4.17);act();act()
 until(()=>tomb().seal)
 until(()=>tomb().stoneLatch,()=>step(1))
 jump()
 go(8.25);act()
 go(3.32);act()
 go(5.27);act()
 until(()=>tomb().secondLatch)
 go(6.9);act()
 until(()=>tomb().slotOpen)
 go(9.38);act()
 until(()=>s.done,()=>{
  if(tomb().ready&&tomb().flashes<3)act()
  else step()
 })
})
