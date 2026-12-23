import {bloomAct} from '../bloom.ts'
import {play} from './play.mjs'
play(bloomAct,({g,s,go,act,step,until})=>{
 const status=()=>g.bloomState()
 act();go(2.71);act()
 until(()=>status().climb>3,()=>step(0,true))
 until(()=>s.room===1,()=>step(1,true))
 act();go(5.89)
 until(()=>status().openByBee)
 go(7.58);until(()=>status().angle>.78)
 until(()=>s.room===2,()=>step(1))
 act();go(3.54);act();go(6.12);act()
 until(()=>s.room===3,()=>step(1))
 until(()=>s.done,()=>step(1))
})
