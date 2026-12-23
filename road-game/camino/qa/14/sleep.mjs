import assert from 'node:assert/strict'
import {slumberAct} from '../../slumber.ts'
import {platform} from '../../side.ts'
import {sleepers} from '../../paths/13.ts'
for(const [room,index,n,phase] of [[1,3,8,2],[3,0,15,1],[3,0,15,2]]){
 const e=[],g=platform(sleepers,1,(...a)=>e.push(a)),s=g.s
 Object.assign(s,{room,index,n,phase,engaged:true,ghost:.001})
 g.step(1/120,0)
 assert.equal(g.goal()[2],'mask')
 assert(e.some(([k])=>k==='impact'))
 function here(){const [x,y]=g.goal();Object.assign(s,{x,y,ground:true,v:0})}
 here();g.down();assert(s.ghost>0)
 for(let i=0;i<3&&s.awarded===0;i++){here();g.step(1/120,0)}
 assert.equal(s.awarded,1)
}
for(const give of [false,true]){
 const main={coins:0,shield:0},g=slumberAct(main,()=>{},()=>{}),s=g.s
 const step=(d=0,h=false)=>g.step(1/120,d,h)
 s.x=4;for(let j=0;j<365;j++)step(1)
 assert.match(s.score,/Despierto/)
 for(let j=0;j<1080;j++)step(0,true)
  assert.match(s.score,/Despierto/);for(let j=0;j<135;j++)step(0,true);assert.match(s.score,/Ruido/)
 s.room=1;s.a=1.61;s.x=5;g.down();step();assert.equal(s.art,'acorn')
 s.x=give?7:9.5;if(give)g.down();step();if(give)for(let i=0;i<16;i++)step()
 assert.equal(s.room,2);assert(!s.art);assert.equal(s.coins,give?5:3)
 s.y=1.7;g.jump();step();step();g.jump();step();assert.match(s.msg,/pronto/)
}
