import '../qa/20/seals.mjs'
import assert from 'node:assert/strict'
import {sealsAct} from '../seals.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=sealsAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=5;wait(2.1,true);assert.match(s.score,/Cura 0%/)
 act(8);s.x=5;wait(.8,true);s.x=6.7;wait(.2,true);const a=s.score;wait(.25,true);assert.equal(s.score,a)
 s.x=5;wait(1.65,true);assert.match(s.score,/100%/);assert(events.some(a=>a[0]==='hiss'))
 s.x=8;s.inv=0;act(8);assert.equal(g.measure(),0);assert.match(s.msg,/Espera/)
 wait(1.38,true);act(8);assert.equal(g.measure(),1)
 console.log(hz,'seals passed')
}
