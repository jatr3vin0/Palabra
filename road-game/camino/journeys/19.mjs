import {clinicAct} from '../clinic.ts'
import {play} from './play.mjs'
play(clinicAct,({s,act,go,jump,step,until})=>{
 go(4);until(()=>s.y>2.65);act()
 go(3.55);jump();until(()=>s.room===2,()=>step(1))
 go(4);until(()=>s.coins===5,act);go(9,1,true);until(()=>s.done,()=>step(0,true))
})
