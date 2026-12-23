import '../qa/22/stones.mjs'
import assert from 'node:assert/strict'
import {cavernAct} from '../cavern-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=cavernAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(1);act(2);wait(1);act(3);act(6);wait(1);act(7);assert(s.art);s.x=9;wait(.6);assert.equal(s.room,0)
 act(7);s.x=9;wait(.55);assert.equal(s.room,1);act(1);assert.match(s.msg,/recuperada/)
 wait(1.4,true);g.jump();wait(.46);assert.match(s.msg,/Estalactita/)
 s.x=4;s.y=s.v=0;wait(2.9);assert(events.some(a=>a[0]==='callout'))
 act(1);act(2);assert.equal(s.art,'key');act(3);assert(!s.art);s.x=6;wait(.72);assert(events.some(a=>a[0]==='shatter'))
 console.log(hz,'cavern passed')
}
