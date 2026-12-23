import {nightAct} from '../../night.ts'
import assert from 'node:assert/strict'
import {run} from '../../route.ts'
import {shadow} from '../../paths/20.ts'
for(const hz of [30,60,120]){
 const main={coins:0,shield:0,lives:3,engaged:true},g=nightAct(main,()=>{},()=>{}),s=g.s
 const step=(dir=0)=>g.step(1/hz,dir,false)
 function tap(x){s.x=x;g.jump();step()}
 s.room=1
 step(1)
 assert.equal(s.x,2.25)
 for(let i=0;i<hz*4&&!s.tip.startsWith('¡Ahora!');i++)step()
 assert.equal(s.x,5)
 for(let i=0;i<hz&&s.room===1;i++)step(1)
 assert.equal(s.room,2)
 tap(8);assert.equal(g.measure(),0)
 tap(2);assert.equal(s.coins,2)
 for(let i=0;i<hz*6&&g.measure();i++)step()
 assert.equal(g.measure(),0);assert(s.a<.02)
 tap(2);assert.equal(s.coins,2);tap(8);tap(2);tap(8)
 assert(s.done);assert.equal(main.coins,8)
}
for(let n=15;n<20;n++){
 const g=run(shadow,1,()=>{}),s=g.s
 Object.assign(s,{n,z:n*28+3.5,clock:3,engaged:true})
 g.step(1/120,0);assert(s.hit>0)
}
for(let n=11;n<=13;n++){
 const events=[],g=run(shadow,1,k=>events.push(k)),s=g.s
 Object.assign(s,{n,z:n*28+1,wave:6,engaged:true})
 g.step(1/120,0);assert.equal(s.z,n*28);assert.equal(s.wave,0);assert(events.includes('impact'))
}
for(const n of [10,12]){
 const g=run(shadow,1,()=>{}),s=g.s
 Object.assign(s,{n,phase:1,mask:.1,z:n*28+10,x:-2,engaged:true})
 for(let t=0;t<490;t++)g.step(1/120,0)
 assert.equal(s.phase,1);assert(s.mask>0)
 s.x=g.goal().x
 for(let t=0;t<30&&s.phase===1;t++)g.step(1/120,0)
 assert.equal(s.phase,2)
}
