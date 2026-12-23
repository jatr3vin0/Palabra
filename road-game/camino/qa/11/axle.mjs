import {axleAct} from '../../axle.ts'
import assert from 'node:assert/strict'
for(const shield of [0,3]){
 const main={shield,coins:0},events=[]
 const g=axleAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const wait=(n,d=0,h=false)=>{while(n--)g.step(1/120,d,h)}
 const act=x=>{s.x=x;g.down();wait(1)}
 s.x=9.5;wait(1);assert.equal(s.room,0);assert.match(s.msg,/lavar/)
 act(1);s.x=9.5;wait(1);assert.match(s.msg,/estatua/)
 s.x=1;wait(150,1);act(6);wait(104,1);assert.equal(s.room,1)
 s.x=3.5;wait(242,0,true);assert.match(s.msg,/Vapor/)
 s.x=3.5;wait(145,0,true);wait(270,1);assert.equal(s.room,2)
 const art=()=>{const all=[];g.paint({icon:k=>all.push(k),at(){},rect(){},line(){},label(){},X:x=>x,Y:y=>y});return all}
 act(1);assert(!art().includes('rock'));act(2.6);assert(art().includes('rock'))
 s.x=8;wait(155,0,true);wait(2);assert.equal(g.measure(),0);assert.match(s.msg,/Mantén/)
 wait(470,0,true);assert(s.done);assert.equal(main.hints,1);assert.equal(events.filter(([k])=>k==='win').length,1)
}
