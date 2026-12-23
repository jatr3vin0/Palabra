import {timberAct} from '../../timber.ts'
import {platform} from '../../side.ts'
import {arbor} from '../../paths/15.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const main={lives:3,coins:0,shield:1},events=[],g=timberAct(main,k=>events.push(k),()=>{}),s=g.s
 function run(n=1,dir=0){for(let i=0;i<n;i++)g.step(1/hz,dir,false)}
 g.down();run();assert.equal(s.pace,.62)
 s.x=5+Math.sin(s.t);run();assert.equal(main.shield,0)
 s.x=9.3;run();assert.equal(s.room,1)
 s.a=4;run(hz);assert.equal(s.x,1)
 s.x=4;g.down();run(hz+1);assert(s.x>=7&&s.x<=8.11)
 s.x=9.3;run();assert.equal(s.room,2)
 s.x=2;g.down();run();g.down();run();assert.equal(main.lives,4)
 s.x=5.49;run(1,1);assert.equal(s.x,1);assert(events.includes('bad'));assert(s.msg.includes('dorada'))
 run(hz,1);g.jump();run(hz+3,1);assert(s.done);assert.equal(main.hints,undefined)
}
const p=platform(arbor,1,()=>{}),q=p.s
Object.assign(q,{engaged:true,room:3,index:2,n:17,x:39,y:0,ground:true})
p.down();assert.equal(q.chaser,35)
for(let i=0;i<180;i++)p.step(1/120,0)
assert.equal(q.phase,0);assert.equal(q.x,39);assert.equal(q.reported.at(-1),false)
p.down();assert.equal(q.phase,1)
