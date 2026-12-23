import {village} from '../village.ts'
import assert from 'node:assert/strict'
for(const slow of [1,.7]){
 const main={stats:{enemySlow:slow},lives:3,shield:0,hints:0,coins:0}
 const g=village(main,()=>{},()=>{}),s=g.s
 const wait=n=>{for(let i=0;i<n;i++)g.step(1/120,0,false)}
 function walk(x){
  for(let i=0;i<1200&&Math.abs(s.x-x)>.05;i++)g.step(1/120,Math.sign(x-s.x),false)
  assert(Math.abs(s.x-x)<.05)
 }
 walk(2);g.down();g.down();wait(60);walk(8);g.down();walk(10);g.down()
 walk(12);g.down();g.down()
 assert.equal(s.carry,'key')
 const start=s.ghost
 wait(288)
 assert(s.guardDelay>0&&s.ghost===start)
 g.down();assert.equal(s.carry,'')
 g.down();wait(288)
 assert(s.guardDelay>0&&s.ghost===start)
 wait(96)
 assert(s.ghost>start&&s.carry==='key')
 const lives=main.lives
 assert.equal(main.shield,1)
 wait(100)
 assert.equal(main.shield,0)
 assert.equal(main.lives,lives)
 assert.equal(s.carry,"")
 g.down();wait(470)
 assert.equal(main.lives,lives-1)
 assert.equal(s.carry,'')
 g.down();wait(240)
 assert(s.guardDelay>0)
 walk(20.6);g.down()
 assert(s.door&&main.lives===lives-1)
 console.log('Market key: initial grace, drop, retry, damage and escape passed',slow)
}
