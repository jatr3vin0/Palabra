import assert from 'node:assert/strict'
import {graceAct} from '../../grace.ts'
import {platform} from '../../side.ts'
import {hillCross} from '../../paths/12.ts'
for(const shield of [0,2]){
 const main={shield,coins:0},g=graceAct(main,()=>{},()=>{}),s=g.s
 const wait=(n,h=false)=>{while(n--)g.step(1/120,0,h)}
 s.x=8;wait(400);assert.equal(s.art,'sack')
 s.x=8;wait(240,true);wait(1);wait(145,true);assert(s.art);wait(250,true);assert(!s.art)
 s.room=1;s.a=1.4;s.x=8;wait(2);assert.equal(g.measure(),1)
 s.a=2.7;s.x=2;wait(2);assert.equal(g.measure(),2)
 s.a=10;s.x=9;wait(1);assert.match(s.msg,/centro/)
 s.x=5;wait(112);assert(s.done);assert.equal(main.shield,shield)
}
const g=platform(hillCross,1,()=>{}),s=g.s
Object.assign(s,{engaged:true,room:4,index:4,n:24,x:106,y:0,ground:true})
for(let j=0;j<170;j++)g.step(1/120,0)
assert(s.burden)
s.x=99;g.step(1/120,0);s.x=106
for(let j=0;j<150;j++)g.step(1/120,0)
assert(s.burden)
for(let j=0;j<100;j++)g.step(1/120,0)
assert(!s.burden)
