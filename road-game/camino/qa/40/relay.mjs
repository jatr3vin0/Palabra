import assert from 'node:assert/strict'
import {relayAct} from '../../relay.ts'

for(const hz of [30,60,120]){
 const events=[]
 const g=relayAct({coins:0,lives:3},(...event)=>events.push(event),()=>{}),{s}=g
 const city=()=>g.relayState()
 const step=(axis=0,held=false)=>g.step(1/hz,axis,held)
 const until=(test,axis=0,held=false)=>{
  for(let i=0;i<hz*14&&!test();i++)step(axis,held)
  assert(test(),JSON.stringify(s))
 }
 const go=x=>until(()=>Math.abs(x-s.x)<.13,Math.sign(x-s.x))
 const action=()=>{g.down();step()}
 go(3.24)
 assert(city().key)
 until(()=>city().heatLoss===1)
 assert(!city().message)
 until(()=>city().mailFly===0)
 action()
 assert(city().message&&city().recovered===1)
 go(5.07)
 until(()=>city().heat>.39)
 until(()=>city().cooled>.26,0,true)
 assert(city().heat<.2)
 go(8.76);action()
 assert.equal(s.room,1)
 assert(city().stamps===1&&city().rivals[0]===-1&&!city().shortcut)
 assert(events.some(([k,v])=>k==='callout'&&v==='Sello 1'))
 console.log(hz,'relay passed')
}
