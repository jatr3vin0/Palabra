import {run} from '../../route.ts'
import {lions} from '../../paths/17.ts'
import {chainAct} from '../../chain-act.ts'
import assert from 'node:assert/strict'
for(const [i,p] of run(lions,1,()=>{}).prides.entries()){
 for(const mode of ['contact','far','jump','guard']){
  const g=run(lions,1,()=>{}),s=g.s
  Object.assign(s,{engaged:true,n:Math.floor(p.z/28),z:p.z-.1,x:p.side*(mode==='far'?-1:1),y:mode==='jump'?1:0,quiet:mode==='guard'?1:0,enemyTime:(Math.PI*60+Math.PI/2-p.side*1.86-p.z*.38-.05)/2.26})
  g.step(1/120,0)
  assert.equal(!!s.hit,mode==='contact',JSON.stringify([p,mode,s.hit]))
  assert.equal(g.prides[i].spent,mode==='contact'||mode==='guard')
 }
}
for(const hz of [30,60,120]){
 const main={stats:{enemySlow:1},lives:3,coins:0,shield:0}
 const g=chainAct(main,()=>{},()=>{}),s=g.s
 function move(x){s.x=x;g.step(1/hz,0,false)}
 function use(x){g.down();move(x)}
 move(3);move(5.1);assert.equal(s.coins,5);move(7);assert.equal(s.room,1)
 move(9.25);assert(!s.done)
 for(let i=0;i<hz*8.65;i++)move(1)
 assert(s.a>=8);assert.equal(s.y,0)
 use(1);assert(s.art);use(3);assert(!s.art);use(3);assert(s.art)
 use(4);for(let i=0;i<hz;i++){g.jump();g.step(1/hz,0,false);assert(s.y<1.1)}
 while(s.y)move(4);s.inv=0;move(6);assert.equal(s.x,4);move(9.25);assert(s.done);assert.equal(main.shield,1);assert.equal(main.lives,4)
}
for(const n of [1,6,11,15]){
 const g=run(lions,1,()=>{}),s=g.s
 Object.assign(s,{engaged:true,n,phase:1,mask:.2,z:n*28+12,x:-2})
 for(let i=0;i<660;i++)g.step(1/120,0)
 assert(s.mask>0&&s.stopReason)
 const b=g.goal();s.x=b.x
 for(let i=0;i<40&&s.phase===1;i++)g.step(1/120,0)
 assert.equal(s.phase,2)
}
