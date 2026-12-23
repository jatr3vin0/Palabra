import assert from 'node:assert/strict'
import {silverAct} from '../../silver.ts'
import {run} from '../../route.ts'
import {mine} from '../../paths/26.ts'
for(const hz of [30,60,120]){
 for(const x of [0,1.6]){
  const g=run(mine,1,()=>{}),s=g.s
  Object.assign(s,{engaged:true,x,n:15,z:15*28+8,clock:2.6})
  for(let j=0;j<hz;j++)g.step(1/hz,0)
  assert.equal(s.phase,0)
  for(let j=0;j<hz;j++)g.step(1/hz,0)
  assert.equal(s.racing,x>0)
  assert.equal(s.phase,1)
 }
 for(const [n,phase,x,cost] of [[3,2,1.6,5],[13,0,-1.6,2]]){
  const g=run(mine,1,()=>{}),s=g.s
  Object.assign(s,{n,phase,x,coins:20,z:n*28+(n===3?23:8)-.25,engaged:true})
  for(let i=0;i<hz;i++)g.step(1/hz,0,true)
  assert.equal(s.coins,20-cost+(n===3?1:0))
 }
 for(const mode of ['damage','shield','load','shortcut']){
  const m={coins:0,stats:{enemySlow:1},shield:mode==='shield'?2:0},g=silverAct(m,()=>{},()=>{}),s=g.s,notes=new Set()
  let switched=false,jumped=false
  for(let j=0;j<60*hz&&!s.done;j++){
   const z=g.mineState().z
   s.x=z<19?5:z<28?2:z<66&&mode==='shortcut'?8:z>69&&mode==='load'?2:5
   if(z>=20&&z<22&&!switched&&mode!=='damage'){g.down();switched=true}
   if(mode==='shortcut'&&z>60&&z<65)s.t=.6
   if(z>=42.68&&z<43.4&&mode==='shortcut'&&!jumped){g.jump();jumped=true}
   g.step(1/hz,0,mode==='shortcut'&&z>51&&z<57)
   notes.add(s.msg)
  }
  assert(s.done)
  const msgs=[...notes].join('/')
  if(mode==='shortcut'){assert.match(msgs,/Atajo/);assert.equal(parseInt(s.score),94)}
  if(mode==='damage')assert.match(msgs,/palanca.*saltar.*Tronco/i)
  if(mode==='shield')assert.match(msgs,/Escudo/)
  if(mode==='load')assert.match(msgs,/Más plata.*Ruedas reparadas/)
  assert(m.coins>=8)
  console.log(hz,mode,s.score,m.coins)
 }
}
