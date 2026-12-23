import assert from 'node:assert/strict'
import {village} from '../../village.ts'
const main={level:2,engaged:true,coins:0,shield:0,stats:{enemySlow:1},lives:3}
const g=village(main,()=>{},()=>{}),s=g.s
const wait=n=>{for(let i=0;i<n;i++)g.step(1/120,0,false)}
s.x=4;g.down();g.down();wait(30)
assert(!s.gate&&s.msg.includes('barril'))
s.x=2;s.dir=-1;g.down();g.down();wait(30)
assert(!g.items[0].taken)
s.dir=1;g.down();g.down();g.down();wait(60)
assert(s.gate)
wait(1801);assert.equal(s.fire.length,2)
while(s.fire.length){s.x=8;g.down();s.x=s.fire[0];g.down()}
assert.equal(main.shield,0)
s.x=12;g.down();g.down();assert.equal(s.carry,'key')
s.ghost=12;wait(1);assert(!s.carry);assert.equal(s.gold,5)
g.down();assert.equal(s.carry,'key')
s.x=21;g.down();assert(s.door)
s.x=12;g.down();assert(s.cellar&&s.y>0)
s.x=15;wait(48);assert.equal(s.y,0);g.jump();wait(41);g.down();assert(!s.cellar)
s.x=14;g.down();g.down();wait(24);assert(s.mirror)
s.x=11;wait(3);assert.equal(main.lives,4);s.x=18;g.down();assert(!s.mirror)
s.x=22;g.down();assert.equal(s.carry,'bread')
s.x=24;g.down();wait(150);assert(!s.loaf)
s.x=30;wait(1);assert(s.ball)
console.log('Wrong throw, recovery, spread, key loss, cellar, mirror, foot route passed')
