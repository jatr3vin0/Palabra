import '../qa/15/rails.mjs'
import assert from 'node:assert/strict'
import {spiralAct} from '../spiral.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=spiralAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=5;s.a=1.18;wait(.25,true);assert.equal(s.x,5)
 s.x=9.3;wait(.04);s.x=3;s.a=7/5.4;wait(.04);assert.equal(s.x,6)
 s.room=1;s.free=true;s.t=.35;g.jump();wait(.05);assert.equal(s.y,0)
 s.t=1;g.jump();wait(.8);assert(s.y>.8);wait(1.36);assert.equal(s.y,0)
 s.room=2;s.free=false;s.x=7;s.y=3.6;s.v=8;wait(.06);assert.match(s.msg,/Techo/)
 console.log(hz,'spiral passed')
}
