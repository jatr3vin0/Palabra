import {run} from '../../route.ts'
import {yard} from '../../paths/00.ts'
import {pilgrimage} from '../../pilgrimage.ts'
import assert from 'node:assert/strict'
const dt=1/120
for(const [art,y,held,taken] of [['boards',0,true,true],['skylight',1,false,false],['chest',.25,false,false],['ramp',0,false,true]]){
 const g=run(yard,1,()=>{}),obj=g.pickups.find(p=>p.art===art)
 Object.assign(g.s,{x:obj.x,y,v:19*dt,z:obj.z-.35,n:Math.floor(obj.z/28)})
 g.step(dt,0,held)
 assert.equal(obj.taken,taken,art)
 if(art==='ramp')assert(g.s.v>6)
 if(art==='chest')assert(g.s.stopReason.includes('Cofre'))
}
const main={level:0,shield:0,coins:0,engaged:true}
const g=pilgrimage(main,()=>{},()=>{}),s=g.s
for(const o of g.objects)if(o.z<125)o.used=true
Object.assign(s,{z:148,y:1.2,check:125,bank:13,gold:16,feathers:2})
g.step(dt,0)
assert.equal(main.shield,1)
main.shield=0
Object.assign(s,{z:169,y:0,spin:.4,cool:.5,double:true,boost:1})
g.step(dt,0)
assert.deepEqual([s.gold,s.z,s.feathers,s.cool,s.spin,s.double,s.boost],[13,125,2,0,0,false,0])
s.z=148;s.y=1.2
g.step(dt,0)
assert.equal(s.feathers,3)
assert.equal(main.shield,0)
console.log('Pickup boundaries, post-fall recovery, anti-farming passed')
