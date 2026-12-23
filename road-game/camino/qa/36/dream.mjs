import assert from 'node:assert/strict'
import {dreamAct} from '../../dream.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=dreamAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const step=(v=0,held=false)=>g.step(1/hz,v,held)
 const until=(condition,axis=0,held=false)=>{
  for(let i=0;i<hz*18&&!condition();i++)step(axis,held)
  assert(condition())
 }
 const go=(x,held=false)=>until(()=>Math.abs(s.x-x)<.14,Math.sign(x-s.x),held)
 until(()=>g.dreamState().sleep>.63)
 g.down()
 step()
 assert.equal(s.room,2)
 const start=s.t,x=s.x
 for(let i=0;i<hz*.5;i++)step(1)
 assert(s.x<x)
 until(()=>s.room===0)
 assert(s.t-start>=10-1/hz&&g.dreamState().dreamWon===1)
 go(2.22)
 g.down()
 step()
 assert(g.dreamState().alarm)
 assert(g.dreamState().giantAwake)
 go(5.21)
 until(()=>g.dreamState().plate,0,true)
 assert(g.dreamState().boxY<0)
 go(6.15)
 go(7.24,true)
 until(()=>s.room===1,1)
 go(3.53)
 until(()=>g.dreamState().dugFog,0,true)
 until(()=>s.done,1)
 assert(main.coins>=17)
 assert(events.some(a=>a[1]==='¡Despierta!'))
 console.log(hz,'dream passed')
}
