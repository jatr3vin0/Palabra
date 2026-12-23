import assert from 'node:assert/strict'
import {pilgrimage} from '../pilgrimage.ts'
for(const hz of [30,60,120]){
 const dt=1/hz
 function start(z,extra={}){
  const g=pilgrimage({level:1,coins:0,shield:0,shards:0},()=>{},()=>{})
  Object.assign(g.s,{z},extra);return g
 }
 function tick(g,t=dt,a=0){for(let i=0;i<Math.round(t*hz);i++)g.step(dt,a,false)}
 const fast=start(4),slow=start(4,{x:2});tick(fast,.4);tick(slow,.4);assert(fast.s.z>slow.s.z)
 const g=start(7.9,{x:-1.65});tick(g,dt,1);tick(g);assert(g.s.lean>0&&g.s.boost>0)
 const pad=start(28.9);tick(pad);assert(pad.s.v===9)
 for(let i=0;i<hz*2&&pad.s.z<36;i++)pad.step(dt,Math.max(-1,Math.min(1,(-1.6-pad.s.x)*5)),false)
 assert(pad.objects.find(o=>o.k==='pad').used);assert(!pad.s.deaths)
 for(const z of [49,58]){
 const log=start(z,{waitFuse:true});tick(log);assert.equal(Math.round(log.s.logTime*10),z===49?20:13);tick(log,2.1);assert.equal(log.s.deaths,1)
 }
 const whirl=start(75);tick(whirl,.4);assert(whirl.s.x>0)
 for(let i=0;i<2*hz;i++){if(i%5===0)whirl.down();tick(whirl,dt,-1)}
 assert(whirl.objects.find(o=>o.k==='bankSide').used)
 const turtle=start(91,{t:1});tick(turtle);assert(turtle.s.v===9)
 const bite=start(91,{t:.2});tick(bite);assert.equal(bite.s.deaths,1)
 const bread=start(104);tick(bread);assert.equal(bread.s.z,98)
 tick(bread,.8);assert.equal(bread.s.crumbs,2);bread.down();assert.equal(bread.s.crumbs,1)
 const lift=start(129.8,{t:1.5});tick(lift);assert.equal(lift.s.z,129.8)
 tick(lift,.93);assert(lift.s.y>0&&!lift.s.deaths)
 const trial=start(122);tick(trial);tick(trial,.9);assert(trial.s.elapsed<.05)
 for(const elapsed of [35,37]){const finish=start(187.99,{elapsed});tick(finish);assert.equal(finish.s.relic,elapsed<36)}
 const logs=start(144),first=logs.objects.find(o=>o.z===151);tick(logs);const from=first.z;tick(logs,.4);assert(first.z<from)
 console.log('02',hz,'passed')
}
