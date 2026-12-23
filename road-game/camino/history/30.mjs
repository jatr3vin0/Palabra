import '../qa/30/storm.mjs'
import assert from 'node:assert/strict'
import {rushAct} from '../rush.ts'

for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}}
 const events=[]
 const g=rushAct(main,(...event)=>events.push(event),()=>{})
 const {s}=g
 let pump=-1
 for(let i=0;i<50*hz&&!s.done;i++){
  const f=g.rushState(),item=f.upcoming,distance=item?item.z-f.z:Infinity
  s.x=f.closed?5:8.1
  if(item?.key==='tree')s.x=5.27
  if(item?.key==='lightning')s.x=2.11
  if(item?.key==='wagon')s.x=f.cartX
  if(item?.key==='rescue'&&distance<1.8)g.down()
  if(f.closed&&!f.retry&&s.t-pump>.26&&!f.carry){g.down();pump=s.t}
  g.step(1/hz,0,f.closed>0&&f.carry>0)
 }
 assert(s.done&&g.rushState().closed===1)
 for(const msg of ['¡Rayo!','¡Cuidado!','¡Árbol!'])assert(events.some(event=>event[1]===msg))
 assert.equal(main.coins,4)
 console.log(hz,'flood-chase injury and final retry diagnostics passed')
}
