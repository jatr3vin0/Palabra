import {recordJourney} from './trace.mjs'
import assert from 'node:assert/strict'
import {hedgeRun} from '../hedge.ts'
for(const armor of [0,3])for(const path of [-1,1]){
 const main={shield:armor,stats:{enemySlow:armor?.7:1},coins:0,hints:0,shards:0}
 const g=recordJourney(hedgeRun(main,()=>{},()=>{})),s=g.s
 function go(x){
  for(let n=0;n<1800&&Math.abs(x-s.x)>.04;n++)g.step(1/120,Math.sign(x-s.x)*(s.x<10?path:1),false)
  assert(Math.abs(x-s.x)<.05,[x,s.x])
 }
 function wait(n){while(n-->0)g.step(1/120,0,false)}
 if(path===1){go(1.8);g.jump()}else{go(3.6);while(!s.arm){g.down();wait(2)}}
 go(5.8);g.down();g.jump();go(8.7);g.jump();go(11);g.down();go(14);g.down();go(17);g.down()
 go(20);wait(300)
 for(const k of [22,26,24]){go(k);g.jump();wait(115)}
 go(29)
 for(let n=0;n<2000&&!s.done;n++){
  if(s.round>1.7)g.down()
  g.step(1/120,Math.sign(30.5-s.side*1.6-s.x),false)
 }
 console.log(path,s.done,s.gold,s.hp,main)
 assert(s.done&&s.plug&&main.shield===armor)
}
