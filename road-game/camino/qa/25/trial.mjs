import {verdictAct} from '../../verdict.ts'
import {platform} from '../../side.ts'
import {trial} from '../../paths/24.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const main={stats:{enemySlow:1},coins:0},g=verdictAct(main,()=>{},()=>{}),s=g.s
 const step=()=>g.step(1/hz,0,false)
 function act(x){s.x=x;g.down();step()}
 function throwBook(x,dir){act(3.08);s.dir=dir;act(x);for(let i=0;i<hz*.64;i++)step()}
 s.room=1
 throwBook(4.46,1);assert.equal(g.courtState().verdict,0);assert(s.msg.includes('rechazada'))
 throwBook(5.53,-1);assert.equal(g.courtState().verdict,1)
 throwBook(4.46,1);assert.equal(g.courtState().verdict,2)
 act(5.54);act(8);act(8);assert.equal(g.measure(),1);act(2);assert.equal(s.room,2)
 s.room=3;s.x=5;s.a=1.67;step();assert(g.courtState().fault)
 s.a=2.73;step();assert.equal(g.courtState().pattern,0)
 s.x=5;s.y=1;s.a=2.73;step();assert.equal(g.courtState().pattern,1)
 s.x=5;s.y=0;s.a=1.55;step();assert(g.courtState().fault)
 s.a=2.73;step();s.x=8;s.a=2.73;step();assert.equal(g.courtState().pattern,2)
 s.x=8;s.a=2.73;step();assert.equal(g.courtState().pattern,2)
 s.x=5;s.a=2.73;step();assert.equal(g.courtState().pattern,3);assert(!s.done)
 act(6.65);assert(s.done);assert.equal(main.shield,1);assert(!main.hints)
}
for(const [index,n,phase] of [[0,15,3],[1,16,2],[3,18,2]]){
 const p=platform(trial,1,()=>{}),s=p.s
 Object.assign(s,{room:3,index,n,phase,engaged:true})
 const [x,y]=p.goal();Object.assign(s,{x,y,ground:true,shock:1.659});p.step(1/120,0);assert.equal(s.phase,phase)
 Object.assign(s,{y:y+1,ground:false,shock:1.659});p.step(1/120,0);assert.equal(s.phase,phase+1)
}
for(const x of [8.8,9.2]){
 const p=platform(trial,1,()=>{}),s=p.s
 Object.assign(s,{x,y:0,ground:true,engaged:true});p.down()
 for(let j=0;j<300&&s.phase===0;j++)p.step(1/120,0)
 assert.equal(s.phase,1);assert.equal(s.y,9)
}
