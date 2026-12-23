import '../qa/23/orders.mjs'
import assert from 'node:assert/strict'
import {supperAct} from '../supper.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=supperAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 for(let i=0;i<3;i++){act(.65);act(1.62);assert.equal(s.room,0)}
 act(1.62);wait(1.22);assert.equal(s.room,1)
 act(1);act(3);wait(1.1);assert(g.innState().gate)
 s.room=2;s.art=''
 for(const x of [3.9,1,2.45]){act(x);s.x=8;wait(.08,true)}
 assert.equal(g.measure(),3);s.x=1;wait(7.72);assert(!s.done);assert.match(s.msg,/Cerrado/);s.x=9.4;wait(.05);assert(s.done);assert(!main.shield)
 console.log(hz,'supper passed')
}
