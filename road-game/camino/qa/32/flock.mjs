import {flockAct} from '../../flock.ts'
import assert from 'node:assert/strict'

export function makeFlockFixture(hz){
 const main={coins:0,shield:0,stats:{enemySlow:1}}
 const events=[],g=flockAct(main,(...event)=>events.push(event),()=>{})
 const {s}=g
 function advance(seconds,axis=0,held=false){
  for(let i=0;i<Math.round(hz*seconds);i++)g.step(1/hz,axis,held)
 }
 function use(x,y=0){s.x=x;s.y=y;s.v=0;g.down();advance(1/hz)}
 return {g,s,main,events,advance,use}
}

for(const hz of [30,60,120]){
 const {g,s,events,advance,use}=makeFlockFixture(hz)
 use(1.67,.82)
 assert(!g.shepherdState().lamb&&s.msg.startsWith('Primero'))
 use(7.06)
 assert(g.shepherdState().gate>6)
 advance(6.95)
 assert(g.shepherdState().gate===0)
 use(8.83)
 assert(g.shepherdState().openedRight===1)
 use(4.16)
 assert(g.shepherdState().scare>4.9)
 assert(events.some(e=>e[1]==='La campana'))
 use(3.42);assert(g.shepherdState().dogCommand==='aquí')
 use(6.38);assert(g.shepherdState().dogCommand==='allá')
 console.log(hz,'sheep gate and dog diagnostics passed')
}
