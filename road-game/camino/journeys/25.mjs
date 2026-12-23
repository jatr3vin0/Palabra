import {verdictAct} from '../verdict.ts'
import {play} from './play.mjs'
play(verdictAct,({g,s,go,step,jump,until,act})=>{
 const state=g.courtState
 go(2.22);act()
 until(()=>s.room===1,()=>{
  const c=state()
  if(!c.called){
   const x=c.bench<2.5?2.22:c.bench<6?4.15:7.24
   if(Math.abs(s.x-x)<.12&&Math.abs(s.x-c.wave)>.85)act()
   else step(Math.sign(x-s.x))
  }else{
   if(!s.y&&c.wave-s.x>.55&&c.wave-s.x<1.25)jump()
   step(s.x<c.friend+.73||c.friend>7.46?1:0)
  }
 })
 go(3.08);act();go(5.8);go(5.53);act();until(()=>state().verdict===1)
 go(3.08);act();go(4.46);act();until(()=>state().verdict===2)
 go(5.54);act();go(8);act();act();go(2);act()
 until(()=>s.room===3,()=>{
  const c=state()
  if(c.transfer){if(s.x>7.6)jump();step(1)}
  else if(c.dismounted)step(1)
  else if(s.x<1.77&&c.safe===2)step(1)
  else if(c.ready&&s.x>1.55){jump();step()}
  else step()
 })
 until(()=>state().pattern>0,()=>{
  if(!s.y&&10-(s.a-.53)*4.38-s.x<1.13)jump()
  step()
 })
 go(7.76);until(()=>state().pattern===2)
 until(()=>state().pattern===3,()=>step(s.x>5.18?-1:0))
 go(6.65);act()
})
