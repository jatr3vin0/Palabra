import '../qa/07/smoke.mjs'
import assert from 'node:assert/strict'
import {dustAct} from '../dust-act.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=dustAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 act(.55);wait(.6,true);assert.equal(s.coins,2)
 s.x=2;wait(.6,true);act(2);wait(.8);assert(events.some(a=>a[0]==='effect'))
 s.x=3;g.jump();wait(.8);assert(s.y>2)
 for(let i=0;i<4;i++){s.x=3.5+i*1.3;wait(.2)}
 assert.equal(main.shield,1)
 s.room=1;s.y=0;s.x=4;s.t=.49;wait(.04);assert.equal(s.x,1)
 s.x=4;wait(1,true);assert.equal(s.x,4)
 console.log(hz,'dust passed')
}
