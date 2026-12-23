import {dreamAct} from '../dream.ts'
import {play} from './play.mjs'
play(dreamAct,({g,s,go,step,until,act})=>{
 go(2.22)
 act()
 go(5.21)
 until(()=>g.dreamState().plate,()=>step(0,true))
 go(6.17)
 go(7.28,1,true)
 until(()=>s.room===1,()=>step(1))
 go(3.53)
 until(()=>g.dreamState().dugFog,()=>step(0,true))
 until(()=>s.done,()=>step(1))
})
