import {relayAct} from '../relay.ts'
import {play} from './play.mjs'
play(relayAct,({g,s,go,step,until,act,jump})=>{
 const city=()=>g.relayState()
 function stamp(n){go(8.78);until(()=>s.y<.35);act();until(()=>s.room===n)}
 stamp(1)
 go(2.38);until(()=>city().bounceWindow);jump();step()
 go(5.70);until(()=>city().bounceWindow&&s.y<.03);jump();step()
 stamp(2)
 go(4.60);jump();go(6.75);stamp(3)
 go(2.13);act();go(7.06);act();stamp(4)
 go(3.79);until(()=>city().safeGust>.7);until(()=>!city().warned);stamp(5)
 go(3.05);until(()=>city().ride===1&&city().cabWindow&&Math.abs(city().leftCab-city().rightCab)<.37)
 jump();go(6.07);until(()=>city().ride===2);until(()=>s.room===6,()=>step(1))
 const begin=city().shortcut?1:0
 if(begin)act()
 for(let i=begin;i<3;i++){
  until(()=>((s.a-(i*.94+.13))%2.82+2.82)%2.82<.085)
  jump();go([2.53,4.98,7.43][i]);until(()=>city().bellFlight>=i+1)
  if(i<2)go([3.67,6.11][i])
  else until(()=>s.room===7,()=>step(1))
 }
 until(()=>s.room===8,()=>step(1))
 for(const [i,x] of [2.69,7.31,5,2.69,7.31].entries()){
  go(x);until(()=>city().finalIndex>i)
 }
 until(()=>s.done)
})
