import '../qa/17/bells.mjs'
import assert from 'node:assert/strict'
import {maulAct} from '../maul-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=maulAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=5;wait(2.42);s.x=3;s.inv=0;g.jump();wait(.4);assert.equal(main.lives,2)
 s.x=3;wait(8,true);assert(events.some(e=>e[0]==='shatter'))
 s.y=0;g.jump();wait(.25);g.jump();assert.equal(s.v,8)
 act(1);act(9);assert(events.some(e=>e[0]==='pitch'&&e[1]===3))
 console.log(hz,'maul passed')
}
