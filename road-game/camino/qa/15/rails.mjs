import {spiralAct} from '../../spiral.ts'
import {platform} from '../../side.ts'
import {difficulty} from '../../paths/14.ts'
import assert from 'node:assert/strict'
const main={stats:{enemySlow:1},lives:3,coins:0,shield:0},g=spiralAct(main,()=>{},()=>{}),s=g.s
const step=()=>g.step(1/120,0,false)
g.down();step();s.x=8;step();assert.equal(s.coins,0)
s.x=9.15;step();assert.equal(s.room,1);assert.equal(main.lives,4)
s.room=3;s.free=false
function lane(x){s.x=x;s.a=1.85;step()}
lane(2);const reward=s.coins;lane(2);lane(2);assert.equal(s.coins,reward);assert.equal(g.measure(),1)
for(const x of [8,2,2,8])lane(x)
assert.equal(s.room,4)
for(const x of [5,8,2,2,8])lane(x)
assert(s.done);assert.equal(main.shield,0)
for(const [room,index,n,phase] of [[2,2,12,0],[2,2,12,1]]){
 const p=platform(difficulty,1,()=>{}),q=p.s
 Object.assign(q,{room,index,n,phase,clock:3})
 const [x,y]=p.goal();Object.assign(q,{x,y})
 p.step(1/120,-1);assert.equal(q.phase,phase)
 q.clock=4;p.step(1/120,-1);assert(q.phase>phase||q.awarded)
}
const events=[],p=platform(difficulty,1,k=>events.push(k)),q=p.s
Object.assign(q,{room:3,index:1,n:16,x:25,y:8,ground:true})
p.down();assert(q.cart)
for(const x of q.rails){q.x=x;q.y=8;p.step(1/120,0);assert.equal(q.x,q.depart)}
assert.equal(events.filter(k=>k==='impact').length,2)
