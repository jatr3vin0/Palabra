import '../qa/14/sleep.mjs'
import assert from 'node:assert/strict'
import {slumberAct} from '../slumber.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=slumberAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=2;s.t=.5;s.y=.55;s.v=-1;wait(.04);assert(s.v>8)
 s.room=1;s.x=4;s.y=0;wait(.4,true);assert.equal(s.x,4);wait(.3);assert(s.x<4)
 s.room=2;s.x=2;s.y=0;s.free=true;wait(.67,true);wait(.6);assert.match(s.score,/3.0/);wait(.35,true)
 s.t=0;g.jump();wait(.65);assert(s.x>5);g.jump();wait(.7,false,1);assert(s.done)
 console.log(hz,'slumber passed')
}
