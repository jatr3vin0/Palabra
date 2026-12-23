import {paradeAct} from '../../parade.ts'
import {run} from '../../route.ts'
import {fair} from '../../paths/23.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const main={coins:0},g=paradeAct(main,()=>{},()=>{}),s=g.s
 const step=()=>g.step(1/hz,0,false)
 s.room=1;s.art='ball'
 function fire(x){s.x=x;g.down();for(let i=0;i<=hz*.86;i++)step()}
 fire(.3);assert(s.msg.includes('Corto'));fire(9);assert(s.msg.includes('Largo'))
 while(Math.abs(.14-.72*Math.sin((s.t+.8)*2))>.49)step()
 fire(3+Math.cos((s.t+.8)*2)*1.3);assert.equal(s.room,2)
 s.x=8;for(let i=0;i<hz*1.48;i++)step()
 assert.equal(g.measure(),0);assert(s.msg.includes('izquierda'))
 for(const x of [2,5,8,5,2]){s.x=x;const old=g.measure();for(let i=0;i<hz*2&&g.measure()===old;i++)step();assert.equal(g.measure(),old+1)}
 assert(s.done);assert(!main.hints)
}
for(const n of [0,1,2,3,4,10,11,12,13,14]){
 for(const mode of ['hit','jump','far']){
  const g=run(fair,1,()=>{}),s=g.s
  Object.assign(s,{engaged:true,n,z:n*28+3.5,x:mode==='far'?2:0,enemyTime:(Math.PI*8-n)/1.76,y:mode==='jump'?1:0})
  g.step(1/120,0);assert.equal(s.hit>0,mode==='hit')
 }
}
