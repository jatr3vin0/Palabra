import '../qa/11/axle.mjs'
import assert from 'node:assert/strict'
import {axleAct} from '../axle.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=axleAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 wait(.25,false,1);const x=s.x;wait(.1);assert(s.x>x);act(1);wait(.15);assert.equal(s.x,1)
 act(6);wait(3.1);for(const w of ['tres','dos','uno'])assert(events.some(e=>e[1]===w))
 s.room=1;s.x=4.2;wait(.7,true);assert(s.y>.6);s.y=0;s.x=6;wait(.1);g.jump();wait(.04);assert(s.v<5)
 s.room=2;s.x=6;s.a=1.22;s.y=s.v=0;wait(.05);assert.equal(main.lives,2)
 act(1);s.x=5.84;wait(.05,false,1);assert(s.x>7)
 s.x=8;wait(.5,true);wait(.08);assert.equal(g.measure(),0)
 console.log(hz,'axle passed')
}
