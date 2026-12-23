import assert from 'node:assert/strict'
import {windowsAct} from '../../windows.ts'
for(const hz of [30,60,120]){
 const m={coins:0},g=windowsAct(m,()=>{},()=>{}),s=g.s
 const tick=(x,act=false,held=false,axis=0)=>{s.x=x;if(act)g.down();g.step(1/hz,axis,held)}
 s.t=1.55;tick(3.48,true);assert.equal(s.room,0);assert.match(s.msg,/mordió/)
 s.t=.2;tick(3.48,true);assert.equal(s.room,4)
 tick(5.03,true);tick(6.56,true);assert(g.houseNetwork().lowerLatch)
 tick(1.2,true);tick(1.88,true);assert.equal(s.room,4)
 tick(8.5,true);tick(1,true);assert.equal(s.art,'medicine')
 s.t=.2;tick(5.35,true);assert.equal(s.room,1)
 tick(3.18,true);assert(g.houseNetwork().usedFirst&&!g.houseNetwork().lowerLatch)
 tick(4.36,false,false,1);tick(8.26,true);assert.equal(s.room,1);assert(g.houseNetwork().wake>0)
 for(let i=0;i<hz*3;i++)tick(7.4)
 tick(6.78,true);tick(8.26,true);assert.equal(s.room,5)
 tick(6.95,true);assert.equal(s.room,2)
 tick(9,false,true);assert(s.x<=1.8);assert.equal(g.measure(),0)
 s.inv=0;tick(1.37,true);tick(4.04);assert(s.x<1.5);assert.match(s.msg,/Sábana baja/)
 s.inv=0;tick(1.37,true);s.y=.66;s.v=1;tick(4.04);assert(s.x>4)
 s.y=0;s.v=0;tick(5.57,false,true);tick(6.8);assert(g.houseNetwork().lined)
 s.a=2.43;s.inv=0;tick(7.67);assert(s.x<7);assert.match(s.msg,/Maceta/)
 s.a=2.43;s.inv=0;tick(7.67,false,true);assert(s.x>7.6&&s.pace<.45)
 tick(8.58,true);assert(g.houseNetwork().roofKey)
 for(let i=0;i<hz+2;i++)tick(9.04,false,true)
 assert.equal(s.art,'');tick(9.26,true);assert.equal(s.room,3)
 s.inv=0;tick(5);assert.equal(s.x,3.31)
 g.jump();tick(4.15,false,true);assert(s.y>0);tick(9.3,false,false,1);assert(s.done)
 assert.equal(m.shield,0);assert.equal(m.hints,1);assert(Number.isFinite(m.coins))
 console.log(hz,'roof retries passed')
}
