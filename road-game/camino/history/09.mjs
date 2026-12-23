import '../qa/09/failures.mjs'
import assert from 'node:assert/strict'
import {forgeAct} from '../forge-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=forgeAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=3;wait(3);assert(!events.some(a=>a[0]==='bad'))
 act(1);s.x=6;wait(.9,true);wait(.1);assert.match(s.msg,/Presión/);wait(.8,true);s.x=9.3;wait(.04);assert(!s.room)
 s.room=2;s.x=4;wait(.3,false,1);assert(s.x<4);wait(.3,true,1);assert(s.x>4)
 act(5);act(8);assert.equal(s.x,5);act(7);s.x=5;wait(1.2,true);assert(events.filter(a=>a[0]==='shatter').length===2)
 s.room=3;s.x=6;s.y=1.5;wait(.04);assert.equal(s.coins,9)
 console.log(hz,'forge passed')
}
