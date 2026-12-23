import {houseAct} from '../../house-act.ts'
import assert from 'node:assert/strict'
for(const shield of [0,3]){
 const main={shield,lives:3,coins:0,hints:0}, events=[]
 const g=houseAct(main,(k,v)=>events.push([k,v]),()=>events.push(['win'])),s=g.s
 const wait=(n=1,h=false)=>{while(n--)g.step(1/120,0,h)}
 const act=x=>{s.x=x;g.down();wait()}
 act(7);assert.equal(s.room,0)
 s.room=1;act(2);assert(!s.art);act(3);assert(s.art);wait(244);assert(!s.art);assert.match(s.msg,/acabó/);assert.equal(main.shield,Math.max(0,shield-1))
 act(1);act(3);assert.match(s.msg,/otra/)
 act(1);act(8);assert.equal(s.room,2)
 act(9);assert.match(s.msg,/músico/);act(3.4);assert.equal(main.lives,4);act(2);assert.equal(s.coins,2)
 act(5);wait(1202);assert.match(s.msg,/segundos/);s.x=5;wait(245,true);act(9);assert.equal(s.room,3)
 s.x=5;wait(150);s.x=5+4*Math.sin((s.a+1/120)*2);s.inv=0;wait();assert(s.inv>0)
 s.room=5;s.x=8;s.a=2.6;wait();assert.match(s.msg,/casa/);assert.equal(g.measure(),0)
 for(const x of [2,5,8]){s.x=x;s.a=2.6;wait()}
 assert(s.done);assert.equal(main.hints,0);assert.equal(events.filter(([k])=>k==='win').length,1)
}
