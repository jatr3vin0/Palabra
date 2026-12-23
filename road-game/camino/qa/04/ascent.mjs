import {ascent} from '../../sinai-ascent.ts'
import assert from 'node:assert/strict'
const signals=[],main={stats:{enemySlow:1},coins:0,shield:1,hints:0}
let wins=0
const g=ascent(main,(...a)=>signals.push(a),()=>wins++),s=g.s
const next=()=>g.step(1/120,0,false)
g.down();assert.equal(s.soup,3)
Object.assign(s,{ledge:2,x:4,y:3.6});g.down();g.down()
assert.equal(s.coins,1);assert.equal(s.anchor,2)
Object.assign(s,{ledge:3,x:5.8,y:5.4});g.down();next();assert(s.chain)
g.jump();assert(!s.chain&&s.v>0)
Object.assign(s,{ledge:4,x:4,y:7.2,crumble:1.5});next()
assert.equal(s.ledge,2);assert(signals.at(-2)[1].includes('cornisa'))
Object.assign(s,{rock:4,x:4,fall:s.y+.62,warning:0,grace:0});next()
assert.equal(main.shield,0)
Object.assign(s,{ledge:6,x:4,y:10.8,hold:3})
g.down();assert(s.aim&&!s.hold)
g.down();s.px=50;s.py=9;next()
assert(!s.aim&&!s.flight&&!s.plate&&!s.soup&&s.ledge===0)
g.down();assert.equal(s.soup,3)
Object.assign(s,{slide:true,distance:6,x:2,y:0});next();assert.equal(s.distance,3)
for(const j of [0,1,2]){
 Object.assign(s,{distance:6+8*j,y:1,x:j===1?6:2});next()
}
s.distance=29;next();assert.equal(main.shield,1);assert.equal(wins,1)
const final=JSON.stringify(s);g.jump();g.down();next();assert.equal(JSON.stringify(s),final)
console.log('ascent recovery passed')
