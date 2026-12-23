import assert from 'node:assert/strict'
import {clinicAct} from '../../clinic.ts'
import {platform} from '../../side.ts'
import {palace} from '../../paths/18.ts'
for(const hz of [30,60,120]){
 const main={coins:0,lives:3},g=clinicAct(main,()=>{},()=>{}),s=g.s
 const wait=(n=1,hold=false)=>{while(n--)g.step(1/hz,0,hold)}
 const act=x=>{s.x=x;g.down();wait()}
 act(6.6);assert.equal(s.room,0)
 for(let i=0;i<2;i++){
  s.x=4;while(s.y<2.65)wait();act(4)
  assert.equal(s.room,1);assert.equal(s.coins,3)
  wait(hz*3+3);assert.equal(s.room,0)
 }
 act(1);act(8);assert.equal(s.room,1)
 s.x=7;s.a=2.7;wait();assert(s.art);assert(s.inv>0)
 s.a=2.7;s.inv=0;wait();assert(!s.art)
 s.x=6;wait(Math.ceil(hz*.3));assert(s.art)
 s.x=9.2;wait();assert.equal(s.room,2)
 s.x=9;wait(hz*14,true);assert(!s.done)
 const phase=(s.a+1/hz)*2
 act(5+2*Math.sin(phase)-Math.sign(Math.cos(phase)));assert.equal(s.coins,5)
 s.x=9;wait(Math.ceil(hz*.96),true);assert(s.done);assert.equal(main.lives,4)
}
for(const [room,index,n,phase] of [[0,3,3,1],[4,1,21,1]]){
 const e=[],p=platform(palace,1,k=>e.push(k)),s=p.s
 Object.assign(s,{room,index,n,phase,engaged:true})
 const [x,y]=p.goal();Object.assign(s,{x,y,ground:true});p.down()
 for(const rail of s.rails){s.x=rail;s.y=y;p.step(1/120,0);assert.equal(s.x,x)}
 assert.equal(e.filter(k=>k==='impact').length,2)
}
