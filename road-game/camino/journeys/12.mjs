import {parapetAct} from '../parapet.ts'
import {play} from './play.mjs'
play(parapetAct,({g,s,until,step,jump,act})=>{
 jump();until(()=>s.y>.6);act()
 until(()=>s.done,()=>{
 const t=s.a
 if(t>=8.83&&t<9||t>=11.58&&t<11.69)jump()
 const dest=t<7?8:t<18?5:t<24?[2,8,5][Math.floor((t-18)/2)]:10
 step(Math.sign(dest-s.x),t>10&&t<12)
 })
})
