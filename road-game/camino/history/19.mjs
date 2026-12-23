import '../qa/19/clinic.mjs'
import assert from 'node:assert/strict'
import {clinicAct} from '../clinic.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=clinicAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(4);const y=s.y;wait(.5);assert.equal(s.y,y);act(4);assert.equal(s.room,1)
 s.x=7;s.a=2.2;wait(.55);assert(!s.art);assert(events.some(a=>a[0]==='wood'))
 wait(2.1);assert.equal(s.x,1);assert(s.art)
 s.room=2;s.a=0;s.x=9;wait(5.1,true);assert(events.some(a=>a[0]==='bell'));assert(!s.done)
 console.log(hz,'clinic passed')
}
