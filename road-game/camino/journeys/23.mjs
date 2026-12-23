import {supperAct} from '../supper.ts'
import {play} from './play.mjs'
play(supperAct,({g,s,act,step,go,until,jump})=>{
 for(let i=0;i<3;i++){go(.65);act();go(1.62);act()}
 act();until(()=>s.room===1)
 act();go(3.08);act()
 until(()=>g.innState().gate)
 go(3.57)
 until(()=>Math.abs(g.innState().ball-s.x)<.45)
 act();go(5.2);jump();until(()=>s.y>.54);act()
 until(()=>g.innState().scored)
 until(()=>s.room===2,()=>step(1))
 for(const x of [1.04,2.42,3.83]){go(x,1,true);act();until(()=>!s.art,()=>step(1,true))}
 until(()=>s.done,()=>{if(!s.y)jump();step(1)})
})
