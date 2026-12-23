import '../qa/12/failures.mjs'
import assert from 'node:assert/strict'
import {parapetAct} from '../parapet.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=parapetAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.a=10.1;act(2);wait(2.6);assert(s.a>=12.65&&s.x>7)
 s.a=14;s.x=5;wait(.9,false,1);assert(events.some(a=>a[0]==='bad'));assert.equal(main.lives,3)
 s.a=18;s.x=2;wait(1.98);assert.equal(g.measure(),1)
 s.a=20;s.x=8;wait(1.97);assert.equal(g.measure(),2)
 s.a=22;s.x=5;wait(1.97);assert.equal(g.measure(),3)
 console.log(hz,'parapet passed')
}
