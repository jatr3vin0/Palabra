import '../qa/03/market.mjs'
import assert from 'node:assert/strict'
import {village} from '../village.ts'
for(const hz of [30,60,120]){
 const events=[],g=village({level:2,lives:3,coins:0,stats:{enemySlow:1}},(...p)=>events.push(p),()=>{}),s=g.s
 function wait(n,axis=0,held=false){for(let i=0;i<Math.round(hz*n);i++)g.step(1/hz,axis,held)}
 Object.assign(s,{gate:true,x:8});g.down();g.jump();assert.equal(s.v,5);wait(.7)
 g.down();assert(!s.carry);g.down();assert.equal(s.carry,'jug')
 wait(15);assert.equal(s.fire.length,2);s.x=10;g.down();assert.equal(s.flames,15)
 s.x=8;g.down();s.x=9;g.down();assert(!s.fire.length)
 s.x=12;g.down();g.down();wait(.1);g.down();const x=s.ghost;wait(.3);assert.equal(s.ghost,x);g.down();assert.equal(s.carry,'key')
 s.x=20.6;g.down();s.x=24;g.jump();wait(.6);assert(!s.onRoof);wait(.4);wait(.7,0,true);g.jump();wait(1.16);assert(s.onRoof);g.down();assert.equal(s.x,21.5)
 Object.assign(s,{x:14,y:0,v:0});g.down();g.down();wait(.25);assert(s.mirror);wait(1.4,1);assert(s.secret&&s.mirrorCoins===7)
 s.x=18;g.down();assert(!s.mirror)
 s.x=g.vendor();s.y=1.12;s.v=-3;wait(.04);assert(s.ride>0);g.down();assert(s.stack);wait(2.1);assert(s.high&&events.some(a=>a[1]==='¡Fuera!'))
 s.x=4;s.dir=1;g.down();g.down();wait(1.6);assert(s.stun>0);wait(5.1);s.x=g.vendor();g.down();assert.equal(s.carry,'guard');g.down();assert.equal(s.shot,'guard');wait(.3)
 assert.equal(s.shot,'guard')
 assert(Math.abs(s.sx-s.x)>2)
 wait(2);assert(!s.shot)
 s.x=30;wait(.1);assert(events.some(a=>a[1]==='¡Fuego!'))
 console.log(hz,'market passed')
}
