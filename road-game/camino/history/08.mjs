import '../qa/08/picture.mjs'
import assert from 'node:assert/strict'
import {twinsAct} from '../twins-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=twinsAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(1);assert(s.scale>1);act(1);assert(s.scale>1)
 wait(10.1);act(1);assert(s.scale<1)
 wait(10.1);act(1);act(4);assert.equal(s.coins,2);assert(!events.some(a=>a[0]==='callout'))
 act(6);assert(events.some(a=>a[0]==='callout'));act(9.2);assert.equal(s.room,1);assert(s.scale<1)
 s.scale=1.6;act(3);assert.equal(s.x,1.8)
 s.room=3;act(1);act(4);assert(!s.art);act(4);assert(s.art)
 act(8);act(8);assert.equal(s.room,2)
 console.log(hz,'twins passed')
}
