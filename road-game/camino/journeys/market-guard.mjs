import assert from 'node:assert/strict'
import {village} from '../village.ts'
for(const slow of [1,.7])for(const miss of [false,true]){
 const main={stats:{enemySlow:slow},lives:3,shield:0,coins:0,hints:0}
 const calls=[]
 let won=0
 const g=village(main,(kind,text)=>{if(kind==='callout')calls.push(text)},()=>won++),s=g.s
 const step=(axis=0)=>g.step(1/120,axis,false)
 function until(condition,axis=0){
  for(let i=0;i<1200&&!condition();i++)step(axis)
  assert(condition(),JSON.stringify(s))
 }
 const walk=x=>until(()=>s.x>=x-.04,1)
 walk(2);g.down();g.down();until(()=>s.gate)
 walk(8);g.down();walk(10);g.down();walk(12);g.down();g.down()
 walk(20.6);g.down();assert(s.door);walk(30.5)
 assert(s.arena&&s.windup>0)
 for(let i=0;i<2;i++){
  if(miss&&!i){
   g.down();until(()=>s.retry,1)
   assert.equal(main.shield,0)
   const count=calls.length
   for(let t=0;t<960;t++)step(1)
   assert.equal(calls.length,count)
   assert.equal(main.lives,3)
  }
  g.jump()
  until(()=>s.egg&&s.windup>0,1)
  assert.equal(s.actionLabel,'Atrapa')
  if(miss&&!i){
   g.jump();until(()=>s.retry)
   assert.equal(main.lives,2)
   for(let t=0;t<960;t++)step()
   assert.equal(main.lives,2)
  }
  g.down();until(()=>s.carry==='egg')
  assert.equal(s.actionLabel,'Lanza')
  for(let t=0;t<240;t++)step(-1)
  g.down();until(()=>s.hp===1-i)
 }
 assert.equal(won,1);assert.equal(main.lives,miss?2:3)
 console.log('Guard cleared',slow,miss?'shield, heart and retry':'early taps')
}
