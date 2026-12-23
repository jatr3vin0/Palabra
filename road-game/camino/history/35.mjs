import '../qa/35/forks.mjs'
import assert from 'node:assert/strict'
import {flatterAct} from '../flatter.ts'

for(const hz of [30,60,120]){
 const events=[],main={coins:0,lives:3,engaged:true}
 const g=flatterAct(main,(...event)=>events.push(event),()=>{})
 const {s}=g,f=g.flatterState
 const tick=(axis=0)=>g.step(1/hz,axis,false)
 const use=x=>{s.x=x;g.down();tick()}
 s.x=3.45;tick()
 s.x=8.25;tick()
 assert(events.some(e=>e[1]==='Excelente')&&events.some(e=>e[1]==='¡Excelente!'))
 s.x=3.01;tick();assert(f().walked.includes(1))
 s.x=.85;tick();assert(f().lockBack&&s.x>=.97)
 s.x=4.63;tick()
 assert(events.some(e=>e[1]==='¡Cuidado!'))
 for(let i=0;i<hz*.57;i++)tick()
 assert(f().trapOpen)
 use(7.17);assert(f().springs===1)
 for(let i=0;i<hz*.7;i++)tick()
 use(4.24);assert(main.lives===2&&s.room===0)
 s.x=1.97;tick();s.x=9.3;tick()
 assert.equal(s.room,1)
 s.x=8.13;tick();s.x=4.72;tick()
 assert(events.some(e=>e[1]==='¡Cae!'))
 use(4.24);assert(main.lives===1&&s.room===1)
 console.log(hz,'branch locks, traps, springs and paid returns passed')
}
