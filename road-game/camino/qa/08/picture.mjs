import {twinsAct} from '../../twins-act.ts'
import {platform} from '../../side.ts'
import {twins} from '../../paths/07.ts'
import assert from 'node:assert/strict'
for(const shield of [0,3]){
 const main={shield,coins:0},events=[]
 const g=twinsAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const wait=(n,d=0)=>{while(n--)g.step(1/120,d,false)}
 const act=x=>{s.x=x;g.down();wait(1)}
 s.x=8;wait(1);assert.equal(s.x,6.5)
 s.x=1;wait(252,1);assert.equal(s.room,1)
 s.x=8;wait(300);wait(1,1);wait(302);assert.equal(s.room,1);wait(300);assert.equal(s.room,2)
 wait(215);assert.match(s.msg,/Calor/);assert.equal(main.shield,Math.max(0,shield-1))
 const stomp=()=>{s.x=6;s.y=.8;s.v=-1;wait(1)}
 for(let i=0;i<3;i++)stomp()
 wait(220);assert(!s.ttl||s.ttl<0);s.x=9.5;wait(1)
 assert.equal(s.room,3);act(1);assert.equal(s.art,'picture');act(5);assert.equal(s.art,'');act(5);assert.equal(s.art,'picture');act(8);act(8)
 assert.equal(s.room,2);assert.equal(s.scale,1.5);assert.equal(s.art,'')
 stomp();s.x=9.4;wait(1);act(1);act(8);wait(66,-1);act(8);wait(116);assert(s.done);assert.equal(main.hints,1)
 assert.equal(events.filter(([k])=>k==='win').length,1)
}
const events=[],p=platform(twins,1,(...e)=>events.push(e))
Object.assign(p.s,{room:3,index:1,n:16,phase:3,x:69,y:2,ground:true,wallTime:0})
p.step(1/120,0)
assert.equal(p.s.phase,2);assert(events.some(([k])=>k==='impact'))
