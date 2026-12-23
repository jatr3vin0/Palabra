import '../qa/26/roof.mjs'
import assert from 'node:assert/strict'
import {windowsAct} from '../windows.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3},events=[],g=windowsAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.t=1.94;act(7.33);assert.equal(s.room,5)
 act(6.95);assert.match(s.msg,/llave del segundo/)
 assert(events.some(e=>e[1]==='¡Aquí! Lejos'))
 act(1.27);assert.equal(s.room,0);assert.equal(s.x,7.33)
 act(1);act(9.05);assert(g.houseNetwork().stairs)
 wait(1.5);assert.equal(s.room,1)
 s.room=2;s.a=1.1;act(1.35);s.x=6.86;wait(.08);assert(g.houseNetwork().lined)
 assert(events.some(e=>e[1]==='¡Cuidado, arriba!'))
 console.log(hz,'windows passed')
}
