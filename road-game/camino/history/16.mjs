import '../qa/16/timber.mjs'
import assert from 'node:assert/strict'
import {timberAct} from '../timber.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=timberAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 s.x=3.1;wait(.65);assert.equal(s.pace,.62)
 const play=timberAct(main,()=>{},()=>{});play.s.x=3;play.jump();for(let i=0;i<hz*.65;i++)play.step(1/hz,1,false)
 assert(play.s.inv>4)
 const grab=t=>{const b=timberAct(main,()=>{},()=>{});Object.assign(b.s,{room:1,x:4,t});b.down();for(let i=0;i<hz;i++)b.step(1/hz,0,false);return b.s.x}
 assert(grab(0)>grab(Math.PI/3)+.9)
 s.room=1;s.t=3;s.x=1;wait(.5);assert(events.some(a=>a[0]==='callout'))
 console.log(hz,'timber passed')
}
