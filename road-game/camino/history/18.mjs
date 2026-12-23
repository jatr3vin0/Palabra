import '../qa/18/rescue.mjs'
import assert from 'node:assert/strict'
import {chainAct} from '../chain-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=chainAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(1);assert(s.pace<1);act(1);s.x=4;wait(4.8);assert.match(s.score,/Carne/);wait(.66);assert(events.some(a=>a[0]==='callout'))
 s.x=5.4;wait(.1);assert.equal(s.coins,5);s.x=7;wait(.1)
 act(1);act(5);assert(s.art);act(8.56);assert(!s.art);act(8.56)
 for(let i=0;i<hz*6&&!g.chainState().jam;i++)wait(1/hz)
 assert.match(s.msg,/trabada/);s.x=9.5;wait(.1);assert(s.done&&main.hints===1)
 console.log(hz,'chain passed')
}
