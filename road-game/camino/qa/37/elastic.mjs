import {elasticAct} from '../../elastic.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const events=[]
 const g=elasticAct({coins:0,lives:3},(...args)=>events.push(args),()=>{}),{s}=g
 const state=()=>g.elasticState()
 const step=(axis=0)=>g.step(1/hz,axis,false)
 const until=(test,axis=0)=>{
  for(let n=0;n<20*hz&&!test();n++)step(axis)
  assert(test(),JSON.stringify(s))
 }
 const move=x=>until(()=>Math.abs(x-s.x)<.11,Math.sign(x-s.x))
 const action=()=>{g.down();step()}
 const launch=i=>{
  until(()=>state().mounted===i&&state().lowest&&(s.room!==2||s.a%4.65<1.24||s.a%4.65>4.06))
  g.jump()
 }
 g.jump();move(3);until(()=>state().mounted===0)
 action()
 launch(0)
 until(()=>state().keyUsed)
 until(()=>s.room===1,1)
 action()
 move(5.8)
 assert(s.y>1)
 until(()=>state().ropeDrops===1)
 assert.equal(s.x,1)
 action()
 until(()=>s.room===2,1)
 for(const [i,x] of [6.13,3.48,6.57].entries()){launch(i);move(x);until(()=>state().mounted===i+1)}
 launch(3);move(5.25);until(()=>state().onBell);action()
 assert(s.done&&state().best>=3)
 assert(events.some(([k,v])=>k==='callout'&&v==='¡Viento!'))
 console.log(hz,'elastic passed')
}
