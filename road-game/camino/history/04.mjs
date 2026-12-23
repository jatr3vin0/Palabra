import '../qa/04/ascent.mjs'
import {ascent} from '../sinai-ascent.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const main={coins:0,stats:{enemySlow:1}},calls=[],g=ascent(main,(...a)=>calls.push(a),()=>{}),s=g.s
 const tick=(held=false)=>g.step(1/hz,0,held)
 tick();assert(calls.some(a=>a[1]==='¡Cae!'));assert(s.warning>.95)
 for(const p of [1,2])for(const plate of [true,false]){
 Object.assign(s,{ledge:p,x:p*2,plate,weight:0});tick();assert.equal(s.weight>0,p===1?plate:!plate)
 }
 Object.assign(s,{ledge:1,x:2});g.down();assert.equal(s.ledge,2)
 Object.assign(s,{ledge:3,x:5.8,power:2,hold:.5});g.jump();assert.equal(s.power,1)
 Object.assign(s,{ledge:5,x:2.2,y:9});tick();assert.equal(s.power,3)
 Object.assign(s,{ledge:3,x:5.8,t:Math.PI/4});g.down();g.jump();assert.equal(s.kick,-4)
 for(const held of [false,true]){
 Object.assign(s,{ledge:-1,x:4,y:7.21,v:-9,kick:0,soup:3});tick(held);assert.equal(s.soup,held?3:2)
 }
 Object.assign(s,{ledge:6,x:4,y:10.8});g.down();g.step(.35,1,true);assert(s.force>0&&s.angle<.66)
 Object.assign(s,{slide:true,distance:0});tick(true);assert.equal(s.distance,3/hz)
 s.distance=30;tick();assert.equal(main.coins,17)
 console.log(hz,'ascent passed')
}
