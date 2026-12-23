import '../qa/25/trial.mjs'
import assert from 'node:assert/strict'
import {verdictAct} from '../verdict.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=verdictAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(6);assert.equal(main.lives,2)
 s.room=1;s.a=0
 act(3.08);s.dir=-1;act(5.53);wait(.64);assert.equal(g.courtState().verdict,1)
 act(3.08);s.dir=1;act(4.46);wait(.64);assert.equal(g.courtState().verdict,2)
 act(5.54);assert(s.art&&s.pace<=1);act(8);assert(!s.art)
 act(8);assert.equal(g.measure(),1);s.a=10;wait(.05);assert.equal(g.measure(),1)
 act(2);assert.equal(s.room,2);s.x=2;s.a=0;g.jump();wait(.05);assert(g.courtState().transfer)
 assert(events.some(a=>a[0]==='bell'))
 console.log(hz,'verdict passed')
}
