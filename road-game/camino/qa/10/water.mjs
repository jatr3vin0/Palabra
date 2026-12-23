import {bathAct} from '../../bath-act.ts'
import {platform} from '../../side.ts'
import {baths} from '../../paths/09.ts'
import assert from 'node:assert/strict'
for(const shield of [0,2]){
 const main={coins:0,shield,stats:{enemySlow:1}},events=[]
 const g=bathAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const step=()=>g.step(1/120,0,false)
 for(let i=0;i<1100&&!s.msg;i++)step()
 assert.equal(s.y,3);assert.match(s.msg,/Sin aire/);assert.equal(main.shield,Math.max(0,shield-1))
 const act=x=>{s.x=x;g.down();step()}
 s.y=0;act(6);assert.equal(s.art,'droplet')
 act(1);assert.equal(s.art,'droplet')
 act(7.6);s.x=9.2;s.y=4;step();assert.equal(s.room,1)
 s.y=0;act(7)
 for(let i=0;i<210;i++){s.x=4.8+Math.sin(s.a)*2;s.y=4;s.v=0;step()}
 assert.equal(g.measure(),3)
 s.x=9.2;s.t=2;step();assert.equal(s.x,2);assert.match(s.msg,/Rojo/);assert(!s.done)
 s.x=9.2;s.t=3.4;step();assert(s.done);assert.equal(events.filter(([e])=>e==='win').length,1)
}
for(const dir of [-1,1]){
 const g=platform(baths,1,()=>{}),s=g.s
 Object.assign(s,{room:4,index:4,n:24,x:115,y:3,water:3,dir})
 g.down();assert.equal(g.goal()[1],dir===1?0:3)
 s.x=124;s.y=g.goal()[1];g.down();assert.equal(s.phase,2)
}
