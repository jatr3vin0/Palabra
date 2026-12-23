import {maulAct} from '../maul-act.ts'
import {play} from './play.mjs'
play(maulAct,({s,go,step,act,jump,until})=>{
 for(let i=0;i<3;i++){if(i)until(()=>s.x<1.4,()=>{if(!s.y)jump();step(-1)});act();jump();until(()=>s.x>=8.7,()=>{if(!s.y)jump();step(1)})
 act();go(5);act()}act()
 until(()=>s.done,()=>{if(s.x>4&&!s.y)jump();step(1)})
})
