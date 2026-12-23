import '../qa/36/dream.mjs'
import assert from 'node:assert/strict'
import {dreamAct} from '../dream.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=dreamAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=5;wait(.42,true);s.x=6.8;wait(3.4,true);assert.match(s.score,/Aire 3/);assert(events.some(a=>a[1]==='¡Vienen!'))
 s.t=0;wait(.55);s.x=7;s.y=.58;s.v=-9;wait(.05);assert(events.some(a=>a[1]==='¡Despierta!'))
 s.room=1;s.y=0;s.x=7.6;wait(.5);assert(s.coins>=1)
 console.log(hz,'dream passed')
}
