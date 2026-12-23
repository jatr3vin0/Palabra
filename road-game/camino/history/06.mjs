import '../qa/06/house.mjs'
import assert from 'node:assert/strict'
import {houseAct} from '../house-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,lives:3},events=[],g=houseAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,0,held)}
 s.room=1;act(1);act(5);assert.equal(main.lives,4)
 act(3);act(8);assert.equal(s.room,2)
 act(3.4);assert.equal(main.lives,5)
 act(5);wait(1,true);wait(.1);wait(1.1,true);act(9);assert.equal(s.room,2)
 s.x=5;wait(2.1,true);act(9);assert.equal(s.room,3)
 s.x=3;g.step(1/hz,1,false);assert(s.x<3)
 s.x=9;wait(.1);assert.equal(s.room,3)
 s.room=5;s.x=2;s.a=2.6;wait(.04);assert(events.some(a=>a[0]==='shatter'))
 console.log(hz,'house passed')
}
