import assert from 'node:assert/strict'
import {run} from '../route.ts'
import {marsh} from '../paths/01.ts'
import {pilgrimage} from '../pilgrimage.ts'
import {touchInput} from '../touch.ts'
const touch=touchInput()
touch.begin(1,195,500,0,0)
assert.equal(touch.direction(150,390,true),0)
assert(touch.driving())
touch.end(1,900)
assert(!touch.driving())
const g=run(marsh,1,()=>{})
g.reveal()
const step=(axis=0,n=1)=>{for(let j=0;j<n;j++)g.step(1/120,axis,false)}
step(1,1200)
assert(g.s.z<9&&!g.s.delay)
for(let j=0;j<600&&!g.s.phase;j++)step(-1)
assert.equal(g.s.carry,'bread')
step(0,1400)
assert(g.s.z<21&&!g.s.delay)
g.down();step(0,240)
assert.equal(g.s.awarded,0)
for(let j=0;j<300&&Math.abs(g.s.x)>.15;j++)step(-Math.sign(g.s.x))
g.down();step(0,40)
assert.equal(g.s.awarded,1)
assert(!g.s.reported.includes(false))
const raft=pilgrimage({level:1,shield:0,coins:0,shards:0},()=>{},()=>{})
Object.assign(raft.s,{z:98,crumbs:0,x:2.4})
for(const name of ['primer','segundo']){
 for(let n=0;n<1200;n++)raft.step(1/120,0,false)
 assert(raft.tip.includes(name))
 const z=raft.s.z
 for(let n=0;n<1200;n++)raft.step(1/120,0,false)
 assert.equal(raft.s.z,z);assert.equal(raft.s.deaths,0)
 raft.down()
}
assert(raft.objects.filter(o=>o.k==='duck').every(o=>o.used))
console.log('Center hold and release, missed bread, late throw and two delayed feeds passed.')
for(const assist of [false,true]){
 const bank=pilgrimage({level:1,shield:0,coins:0,shards:0},()=>{},()=>{})
 Object.assign(bank.s,{z:73,x:2.4,vx:4})
 for(let i=0;i<720&&bank.s.z<82;i++)bank.step(1/120,assist?0:-1,assist)
 assert(bank.s.z>=82&&bank.s.deaths===0&&bank.objects.find(o=>o.k==='bankSide').used)
}
console.log('Cross-current recovery with left steering and with action passed.')
