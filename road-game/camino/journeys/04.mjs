import {recordJourney} from './trace.mjs'
import {ascent} from '../sinai-ascent.ts'
import assert from 'node:assert/strict'
for(const armor of [0,3]){
 const main={shield:armor,stats:{enemySlow:armor?.7:1},coins:0,hints:0}
 const g=recordJourney(ascent(main,()=>{},()=>{})),s=g.s
 g.down()
 let high=0,attempts=0
 for(let i=0;i<20000&&!s.done;i++){
  let axis=0,held=true
  if(s.slide){
   const d=(6-s.distance+32)%8
   if(d<1.1)g.jump()
  }else if(s.ledge===6){
   if(!s.aim&&!s.flight){g.down();attempts++}
   if(s.aim){
    held=false
    if(Math.abs(4+5*Math.cos(.66)*.51-(6.3+Math.sin((s.t+.51)*2)*1.1))<.5)g.down()
   }
  }else{
   if(!s.plate&&s.ledge===0)g.down()
   if(s.ledge>=0&&s.hold>.4){high=s.ledge+1;if(s.ledge===2&&!s.anchor)g.down();g.jump()}
   if(high)axis=Math.max(-1,Math.min(1,(g.platforms()[high][0]-s.x)*6))
  }
  g.step(1/120,axis,held)
 }
 console.log(s.done,s.t,s.ledge,s.soup,attempts,s.x,s.y,main)
 assert(s.done&&s.soup)
}
