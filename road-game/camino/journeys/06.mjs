import {houseAct} from '../house-act.ts'
import {play} from './play.mjs'
play(houseAct,({s,go,wait,jump,act,step,until})=>{
 go(5)
 until(()=>s.room===1,()=>{if(!s.y)jump();if(s.y>1.7&&s.x>6)act();else step()})
 act();go(5);act();go(1);act();go(8);act()
 go(2);act();go(5);act();wait(250,true);go(9);act()
 until(()=>s.room===4,()=>{if(s.t%0.2<.01)act();step(-1)})
 for(let j=0;j<4;j++){go(j%2?7:3);until(()=>s.room===5||s.a>=(j+1)*1.335)}
 for(const x of [2,5,8]){go(x);until(()=>s.done||s.a<.02)}
})
