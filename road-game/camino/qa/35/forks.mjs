import {flatterAct} from '../../flatter.ts'
import {run} from '../../route.ts'
import {ravine} from '../../paths/34.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 for(const paid of [true,false]){
  const main={coins:0,lives:3,engaged:true},events=[]
  const g=flatterAct(main,(...event)=>events.push(event),()=>{}),s=g.s
  const view=g.flatterState
  const tick=(axis=0,held=false)=>g.step(1/hz,axis,held)
  const use=x=>{s.x=x;g.down();tick()}
  for(let i=0;i<2;i++){
   s.x=1.97;tick();assert(s.room===5&&view().safe)
   use(5.71)
   if(i===0)use(7.43)
   s.x=9.27;tick()
  }
  assert.equal(s.room,2)
  assert.equal(s.coins,8)
  if(paid){use(2.06);assert.equal(s.coins,5)}
  else{
   s.x=8.52;tick();assert.equal(s.room,6)
   for(let i=0;i<5*hz&&s.room===6;i++)tick(1)
   assert.equal(s.coins,8)
  }
  assert.equal(s.room,3)
  let stopped=false,last=-1
  for(let i=0;i<25*hz&&s.room===3;i++){
   const f=view()
   if(!stopped&&f.cable>7.86){
    for(let k=0;k<Math.round(.48*hz);k++)tick(0,true)
    stopped=true
   }
   if((f.cable<7.65||f.cable>14||f.speed<2.17)&&f.speed<5.1&&s.t-last>.28){g.down();last=s.t}
   s.x=7.82
   tick()
  }
  assert(stopped&&s.room===4&&view().hangingClear===1)
  assert.equal(view().curveHits,0)
  assert.equal(view().keyUses,1)
  for(let k=2;k>=0;k--){
   use(7.68)
   assert.equal(view().offers,k)
   for(let i=0;i<.51*hz;i++)tick()
  }
  s.x=9.32;tick()
  assert(s.done&&main.shield===0&&main.coins===(paid?11:14))
 }
 for(const n of [5,6,7,8,9,20,21,22,23])for(const x of [-1,1.6]){
  const g=run(ravine,1,()=>{}),s=g.s
  Object.assign(s,{n,z:n*28+3.1,x,engaged:true})
  g.step(1/hz,0);assert.equal(s.snare>0,x<0)
  g.down();g.step(1/hz,0,true);assert(!s.snare)
 }
 console.log(hz,'forks passed')
}
