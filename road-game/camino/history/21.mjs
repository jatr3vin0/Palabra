import '../qa/21/water.mjs'
import assert from 'node:assert/strict'
import {nightAct} from '../night.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=nightAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(4.1);wait(3.8);assert(events.some(a=>a[1]==='¡izquierda!'))
 act(2);assert(events.some(a=>a[1]==='¿Dónde?'));wait(2.9)
 s.x=5;wait(.65);assert.match(s.tip,/Barro/)
 for(let i=0;i<3;i++){g.jump();wait(.06)}
 assert.match(s.score,/55%/);s.x=2;wait(14,true);assert(events.some(a=>a[1]==='¡Viene el agua!'))
 const before=main.lives;const b=nightAct(main,()=>{},()=>{})
 for(let i=0;i<hz*23+2;i++){b.s.x=2;b.step(1/hz,0,true)}
 assert.equal(main.lives,before-1)
 console.log(hz,'night passed')
}
