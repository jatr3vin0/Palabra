import {run} from '../../route.ts'
import {gatehouse} from '../../paths/04.ts'
import {hedgeRun} from '../../hedge.ts'
import assert from 'node:assert/strict'
const dt=1/120,make=()=>run(gatehouse,1,()=>{})
const props=make().pickups
for(const [i,p] of props.entries())for(const a of [-.21,.21,3]){
 const g=make(),s=g.s
 const pulse=p.art==='pulse'
 const x=pulse?0:p.x
 Object.assign(s,{engaged:true,n:Math.floor(p.z/28),z:p.z-.09,x:a===3?(x>0?-2:2):x+a,y:p.h||0})
 if(pulse)s.clock=(Math.ceil(p.z/Math.PI)*Math.PI-p.z)/2.2-dt
 if(['stairGem','hidden','chest'].includes(p.art))g.down()
 g.step(dt,0)
 assert.equal(g.pickups[i].taken,a!==3,JSON.stringify([p,a]))
}
const main={engaged:true,stats:{enemySlow:1},shield:1,coins:0,shards:0}
const log=[],g=hedgeRun(main,(...a)=>log.push(a),()=>{}),s=g.s
const wait=(n,axis=0)=>{while(n-->0)g.step(dt,axis,false)}
s.track=1;s.x=3;wait(1);assert.equal(main.shield,0);assert(log.some(x=>x[0]==='guarded'))
s.shield=0;s.x=7;wait(1);assert.equal(s.x,5.5)
s.x=8.8;s.shield=0;wait(38);assert.equal(s.x,6)
s.x=12.1;s.y=.9;wait(1);assert(s.cut)
wait(120);assert(!s.cut&&s.x===10)
s.x=14;wait(1);s.x=10.5;g.jump();assert.equal(main.shards,1)
wait(150);s.x=17.9;g.down();g.down();assert(!s.pack)
wait(400,1);assert.equal(s.x,27);g.down();wait(300)
assert.deepEqual(log.filter(a=>a[0]==='pitch').slice(-3).map(a=>a[1]),[1,3,2])
s.x=24;g.jump();assert.equal(s.notes,0);wait(130)
for(const x of [22,26,24]){s.x=x;g.jump();wait(130)}
assert.equal(s.notes,3)
s.x=29;wait(1);assert.match(s.tip,/Izquierda/)
wait(250);assert.match(s.tip,/Derecha/)
console.log(props.length,'pickups and hazard, barrier, music, boss recovery passed')
