import {supperAct} from '../../supper.ts'
import assert from 'node:assert/strict'
import {inn} from '../../paths/22.ts'
import {platform} from '../../side.ts'
for(const hz of [30,60,120]){
 const main={coins:0},g=supperAct(main,()=>{},()=>{}),s=g.s
 function step(x=0,h=false){g.step(1/hz,x,h)}
 function act(x){s.x=x;g.down();step()}
 act(2.75);act(4.15);act(3.47);act(4.15)
 s.x=4.15;s.y=1.16;s.v=-.2;step()
 assert.equal(g.innState().support,2)
 for(let j=0;j<hz*.6;j++)step(0,true)
 g.jump();for(let j=0;j<hz*2&&s.room===0;j++)step(s.x<6?1:0)
 assert.equal(s.room,1)
 act(1);assert.equal(s.art,'ball');act(3.08)
 for(let j=0;j<hz;j++)step()
 assert(g.innState().gate)
 act(g.innState().ball);assert.equal(s.art,'ball')
 s.x=5.2;g.jump()
 for(let j=0;j<hz*.12;j++)step()
 act(5.2)
 for(let j=0;j<hz*1.1;j++)step()
 assert(g.innState().scored)
 s.x=8.1
 for(let j=0;j<hz*5&&s.room===1;j++)step(1)
 assert.equal(s.room,2)
 act(2.45);assert.equal(s.art,'soup');s.x=8;step();assert.equal(g.measure(),1)
 act(1);assert(s.art)
 for(let i=0;i<2*hz&&s.art;i++)step(1)
 assert(!s.art);assert.equal(g.measure(),1)
 const spill=g.innState().spill
 assert(spill>0);act(Math.abs(spill-5.02)<.56?spill+.58:spill);assert.equal(g.innState().spill,spill)
 act(.38);assert.equal(s.art,'sack');s.dir=1;act(.38)
 for(let j=0;j<hz*2&&g.innState().spill>=0;j++)step()
 assert.equal(g.innState().spill,-1)
 for(const x of [1,3.83]){act(x);for(let i=0;i<hz*5&&s.art;i++)step(1,true)}
 assert.equal(g.measure(),3)
 s.x=9.4;step();assert(s.done)
}
const p=platform(inn,1,()=>{}),s=p.s
Object.assign(s,{room:3,index:1,n:16,phase:1,engaged:true})
const [x,y]=p.goal();Object.assign(s,{x,y,ground:true});p.down();assert(s.cart)
for(const rail of s.rails){s.x=rail;s.y=y;p.step(1/120,0);assert.equal(s.x,x)}
