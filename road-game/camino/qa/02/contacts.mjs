import {run,ferry} from '../../route.ts'
import {marsh} from '../../paths/01.ts'
import {pilgrimage} from '../../pilgrimage.ts'
import assert from 'node:assert/strict'
const dt=1/120
function setup(){
 const events=[],send=(...a)=>events.push(a)
 const g=run(marsh,1,send);g.s.engaged=true
 return {g,river:pilgrimage(g.s,send,()=>{}),events}
}
const {g,river}=setup()
for(const [i,p] of g.pickups.entries()){
 for(const dx of [-.27,.27,3]){
 const {g}=setup(),s=g.s
 const x=['buoyShard','raft'].includes(p.art)?ferry(Math.floor(p.z/28),p.z%28,dt):p.x
 Object.assign(s,{x:dx===3?(x>0?-2:2):x+dx,z:p.z-.08,n:Math.floor(p.z/28),y:p.h||0})
 if(p.art==='hollow')g.down()
 g.step(dt,0)
 assert.equal(g.pickups[i].taken,dx!==3,p.art+' '+p.z+' '+dx)
 }
}
for(const [i,p] of river.objects.entries()){
 for(const dx of [-.25,.25,3]){
 const {river:r,g}=setup(),s=r.s
 Object.assign(s,{z:p.z-.09,x:dx===3?(p.x>0?-2:2):p.x+dx,t:.45})
 if(p.k==='shore'&&p.z===32)s.y=1
 if(p.k==='shore'&&p.z===42)r.down()
 if(p.k==='duck'||p.k==='shore'&&[102,112].includes(p.z))s.crumbs=2
 if(p.k==='duck'||p.k==='shore'&&p.z===112)r.down()
 if(p.k==='ducklow')r.down()
 if(p.k==='branch')r.jump()
 if(p.k==='branch'||p.k==='treasure')s.y=2
 if(p.k==='snap'){s.t=1;s.y=.8}
 r.step(dt,0,false)
 if(p.k==='sink'){assert(r.objects[i].timer>0);continue}
 if(p.k==='pull'){assert(s.vx>0);continue}
 if(p.k==='bankSide'&&dx===3){assert.equal(s.z,p.z-.09);continue}
 assert.equal(r.objects[i].used,dx!==3||p.z<150&&['save','bread','branch','ducklow','duck'].includes(p.k),p.k+' '+p.z+' '+dx)
 }
}
for(const z of [32,42,91,151,161,171,181])for(const shield of [0,1]){
 const {river:r,g}=setup(),s=r.s
 Object.assign(s,{z:z-.1,t:.3,check:z>142?143:0,bank:2,gold:8})
 g.s.shield=shield
 for(let i=0;i<25;i++)r.step(dt,0,false)
 assert.equal(s.deaths,1-shield)
 if(shield)assert(s.z>z);else assert.equal(s.gold,2)
}
const {river:r}=setup()
r.s.z=101.5;r.s.crumbs=2
for(const z of [107,114]){
 for(let i=0;i<900;i++)r.step(dt,0,false)
 assert(Math.abs(r.s.z-z+2.7)<.1&&r.tip.startsWith('Dale pan'))
 r.down();r.down()
 assert(!r.tip.startsWith('Dale pan'))
}
assert.equal(r.s.gold,4);assert.equal(r.s.check,116)
console.log('river',river.objects.length,'route',g.pickups.reduce((m,p)=>(m[p.art]=(m[p.art]||0)+1,m),{}))
