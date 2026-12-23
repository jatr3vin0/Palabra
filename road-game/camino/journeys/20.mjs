import {sealsAct} from '../seals.ts'
import {play} from './play.mjs'
play(sealsAct,({g,s,go,step,until,act})=>{
 for(const x of [5,2,8]){
  go(x);act()
  until(()=>s.tip.startsWith('¡Ahora'),()=>step(Math.abs(x-s.x)<.04?0:Math.sign(x-s.x),true))
  go(x);act()
 }
 until(()=>s.done)
})
