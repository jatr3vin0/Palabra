import {lockAct} from '../../locks.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const g=lockAct({coins:0,lives:3,stats:{enemySlow:1}},()=>{},()=>{}),{s}=g
 const river=()=>g.lockState()
 const step=(axis=0,held=false)=>g.step(1/hz,axis,held)
 const until=(test,axis=0,held=false)=>{
  for(let i=0;i<16*hz&&!test();i++)step(axis,held)
  assert(test(),JSON.stringify(s))
 }
 const go=x=>{
  const axis=Math.sign(x-s.x)
  until(()=>(s.x+s.vx*.08-x)*axis>=-.03,axis)
 }
 const act=()=>{g.down();step()}
 for(const [i,x] of [3.02,1.31,2.19].entries()){
  go(x);act();go(5.82);act()
  until(()=>river().gate>i,1)
  until(()=>river().backwash===0)
 }
 go(3.14);act()
 until(()=>river().atDock,1,true)
 act()
 until(()=>s.room===2,1)
 until(()=>river().fork===1,1)
 until(()=>s.room===3,.62)
 go(7.94);act();assert.equal(river().lockDepth,0)
 go(2.02);act();go(7.94)
 until(()=>river().lockStep===2,0,true)
 go(5.05);until(()=>river().lockDepth>1.53);act()
 until(()=>s.done,1)
 assert.equal(river().exit,true)
 assert.equal(g.main.lives,4)
 console.log(hz,'lock passed')
}
