import '../qa/13/light.mjs'
import assert from 'node:assert/strict'
import {graceAct} from '../grace.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=graceAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=5;s.y=.6;s.v=-2;wait(.04);assert.equal(s.coins,5);wait(.4);act(5);assert.equal(main.hints,1)
 s.x=8;s.v=s.y=0;wait(3.2,true);assert(!s.art)
 s.x=2;s.y=2.4;s.v=1;wait(.05);assert.equal(s.coins,12)
 s.room=1;for(let i=0;i<5;i++){s.a=i*1.3+.03;s.x=i%2?8:2;wait(.04)}
 s.a=7;s.x=5;wait(.92);assert(s.done);assert.equal(main.shield,1);assert(main.coins>=28)
 console.log(hz,'grace passed')
}
