import assert from 'node:assert/strict'
import {hedgeRun} from '../hedge.ts'
for(const hz of [30,60,120]){
 function make(x,start={}){
 const events=[],main={engaged:true,stats:{enemySlow:1},shards:0,coins:0},g=hedgeRun(main,(...a)=>events.push(a),()=>{})
 Object.assign(g.s,{x,track:1},start)
 return {...g,events,wait(t,a=0){for(let i=0;i<Math.round(hz*t);i++)g.step(1/hz,a,false)}}
 }
 for(const t of [.1,1.2]){let g=make(4,{t,track:-1});g.down();g.wait(.04);assert.equal(g.s.arm,t<1)}
 let g=make(8.8);g.wait(.6);assert.deepEqual(g.events.filter(a=>['buzz','blast'].includes(a[0])).map(a=>a[0]),['buzz','blast'])
 g=make(17);g.wait(.3,1);assert(g.s.x<18);g.down();assert(!g.s.pack);g.down();assert(g.s.pack);g.down();g.wait(.6,1);assert(g.s.x>19)
 const before=g.s.left;g.wait(3);assert.equal(g.s.left,before)
 for(const x of [22,26,24]){g.s.x=x;g.jump();g.wait(1)}
 assert.equal(g.s.notes,3)
 for(const forward of [0,1]){g=make(12.02,{y:1,v:2});g.wait(.04);g.wait(1,forward);assert(forward?g.s.x>22:g.s.deaths===1)}
 g=make(11);g.down();g.wait(.75,1);g.down();assert(g.s.plug);g.wait(4);assert.equal(g.s.mobs,0)
 g=make(12,{left:.5});g.wait(.3);assert(g.s.closed>0&&g.s.x===0)
 g=make(14,{plug:true});g.wait(.89,-1);g.jump();assert(g.s.gem)
 g=make(29,{pack:false,notes:3,side:-1,hp:2});g.wait(.2);assert.match(g.s.tip,/Izquierda/)
 console.log(hz,'hedge passed')
}
