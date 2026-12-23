import {parapetAct} from '../../parapet.ts'
import {run} from '../../route.ts'
import {rampart} from '../../paths/11.ts'
import assert from 'node:assert/strict'
for(const shield of [0,3]){
 const main={coins:0,shield},events=[]
 const g=parapetAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const wait=(n,d=0)=>{while(n--)g.step(1/120,d,false)}
 s.x=1;wait(111);assert.match(s.msg,/Borde/)
 s.a=6.15;s.x=8;wait(1);assert.equal(s.coins,3)
 s.a=9;wait(1);assert.match(s.msg,/Grieta/)
 s.a=10.5;s.x=2;g.down();wait(1);s.x=2;g.down();wait(1);assert.equal(s.coins,5)
 s.a=19.96;s.x=8;wait(1);assert.match(s.msg,/arco uno/)
 s.a=24.1;s.x=1;wait(60);assert.match(s.msg,/Derrumbe/);assert(s.x<=1);wait(260,1);assert(s.done)
}
for(const n of [12,13])for(const input of ['jump','down']){
 const e=[],g=run(rampart,1,k=>e.push(k)),s=g.s
 Object.assign(s,{n,phase:1,engaged:true,carry:n===12?'jug':'dirty'})
 const b=g.goal()
 s.z=n*28+b.z-1;s.x=b.x
 for(let j=0;j<240;j++)g.step(1/120,0)
 assert.equal(s.awarded,0);assert.match(s.stopReason,/Lanza/)
 g[input]();for(let j=0;j<100;j++)g.step(1/120,0)
 assert.equal(s.awarded,1);assert(e.includes('pop'))
}
