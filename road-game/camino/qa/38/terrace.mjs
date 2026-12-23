import {bloomAct} from '../../bloom.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const g=bloomAct({coins:0,lives:3,stats:{enemySlow:1}},()=>{},()=>{}),{s}=g
 const state=()=>g.bloomState()
 const step=(axis=0,held=false)=>g.step(1/hz,axis,held)
 const until=(test,axis=0,held=false)=>{
  for(let n=0;n<14*hz&&!test();n++)step(axis,held)
  assert(test(),JSON.stringify(s))
 }
 const move=x=>until(()=>Math.abs(s.x-x)<.10,Math.sign(x-s.x))
 const action=()=>{g.down();step()}
 action();move(2.71);action()
 until(()=>state().climb>3.04,0,true)
 until(()=>s.room===1,1,true)
 action();move(5.91);until(()=>state().openByBee)
 move(6.75);until(()=>state().angle<-.7)
 move(7.58);until(()=>state().angle>.77)
 until(()=>s.room===2,1)
 action();move(3.56);action();move(6.10);action()
 until(()=>s.room===3,1)
 move(2.15)
 until(()=>state().lower)
 assert.equal(s.room,3)
 until(()=>!state().lower,-1)
 until(()=>s.done,1)
 assert.equal(state().best,4)
 assert.equal(g.main.coins,17)
 console.log(hz,'bloom passed')
}
