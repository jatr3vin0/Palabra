import '../qa/24/hoop.mjs'
import assert from 'node:assert/strict'
import {paradeAct} from '../parade.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,hints:0,lives:3,stats:{enemySlow:1}},events=[],g=paradeAct(main,(...a)=>events.push(a),()=>{}),s=g.s
 const act=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 const wait=(t,held=false,d=0)=>{for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,d,held)}
 main.coins=6;wait(1);assert.equal(main.coins,4);assert.equal(g.fairState().purse,5)
 s.a=1.6;s.x=g.fairState().cart;s.y=.86;s.v=-1;wait(.16);assert(g.fairState().ride)
 g.jump();wait(.1);assert(s.y>1)
 s.a=2.1;for(let i=0;i<2;i++){s.x=4.72;s.y=.68;s.v=-1;wait(.04)}
 assert(events.some(a=>a[0]==='shatter'))
 s.a=4.26;s.x=2.1;s.y=s.v=0;wait(.49,false,1);wait(1.56)
 assert(g.fairState().confettiBonus)
 console.log(hz,'parade passed')
}
