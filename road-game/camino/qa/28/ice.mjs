import assert from 'node:assert/strict'
import {brineAct} from '../../brine.ts'
import {run} from '../../route.ts'
import {saltRoad} from '../../paths/27.ts'

export function saltFixture(hz, overrides={}){
 const main={coins:0,shield:0,hints:0,lives:3,shards:0,stats:{enemySlow:1},...overrides}
 const events=[]
 const g=brineAct(main,(...event)=>events.push(event),()=>{})
 const {s}=g
 function advance(seconds,axis=0,held=false){
  for(let i=0;i<Math.round(hz*seconds);i++)g.step(1/hz,axis,held)
 }
 function action(x){s.x=x;g.down();advance(1/hz)}
 return {main,events,g,s,advance,action}
}

for(const hz of [30,60,120]){
 const {g,s,advance,action}=saltFixture(hz)
 s.x=3.74;advance(.83,0,true)
 assert.equal(s.x,1);assert.match(s.msg,/Frágil/)
 s.inv=0;s.x=9.1;advance(1/hz)
 assert.equal(s.x,1);assert.match(s.msg,/Espinas/)
 s.x=7.32;advance(1/hz,0,true)
 assert.equal(s.room,1)
 g.down();advance(.82,0,true)
 assert.equal(g.brineState().push,'fuerte')
 advance(1.05)
 assert(g.brineState().plateBroken>0)
 advance(.63)
 assert.equal(g.brineState().block,2.12)
 action(1.65)
 while(g.brineState().block<6.6)advance(1/hz)
 action(6.83)
 assert.equal(s.room,2)
 assert(g.brineState().intercepted)

 const a=run(saltRoad,1,()=>{}),b=a.s
 Object.assign(b,{engaged:true,n:9,phase:1,x:0,z:9*28+18.7,pushing:true})
 for(let i=0;i<hz/3;i++)a.step(1/hz,0)
 assert(!b.pushing&&b.awarded===1)
 console.log(hz,'salt controls and path push passed')
}
