import '../qa/10/water.mjs'
import assert from 'node:assert/strict'
import {bathAct} from '../bath-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=bathAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=.3;wait(.1);act(.3);g.jump();wait(.4);assert.equal(s.coins,0);wait(.6);act(.3);g.jump();wait(.35);assert.equal(s.coins,3)
 s.y=s.v=0;act(6);act(6.3);assert(!s.art);wait(.9);assert.equal(s.art,'droplet')
 act(7.6);s.x=8.8;wait(.1);assert.equal(s.coins,3)
 act(7.6);s.x=8.8;wait(.1);assert.equal(s.coins,8)
 s.x=3;wait(.2);assert.match(s.score,/Aire 9/)
 console.log(hz,'bath passed')
}
