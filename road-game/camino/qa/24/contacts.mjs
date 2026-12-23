import {run} from '../../route.ts'
import {fair} from '../../paths/23.ts'
import {hedgeRun} from '../../hedge.ts'
import assert from 'node:assert/strict'
const dt=1/120,make=()=>run(fair,1,()=>{})
const props=make().pickups
for(const [i,p] of props.entries())for(const a of [-.21,.21,3]){
 const g=make(),s=g.s
 const pulse=p.art==='roller'
 const x=pulse?0:p.x
 Object.assign(s,{engaged:true,n:Math.floor(p.z/28),z:p.z-.09,x:a===3?(x>0?-2:2):x+a,y:p.art==='capGem'?1.5:p.h||0,coins:15,hit:1})
 if(pulse)s.clock=(Math.ceil(p.z/Math.PI)*Math.PI-p.z-.3)/2.8-dt
 if(['heartShop','bayGem','hidden','chest'].includes(p.art))g.down()
 g.step(dt,0)
 assert.equal(g.pickups[i].taken,a!==3,JSON.stringify([p,a]))
}
