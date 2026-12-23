import {run} from '../../route.ts'
import {yard} from '../../paths/00.ts'
import {pilgrimage} from '../../pilgrimage.ts'
import assert from 'node:assert/strict'
const dt=1/120, failures=[]
function check(id,fn){try{fn()}catch(e){failures.push(id);console.error(id,e.message.slice(0,110))}}
function setup(){
 const events=[],send=(...a)=>events.push(a)
 const g=run(yard,1,send);g.s.engaged=true
 const roof=pilgrimage(g.s,send,()=>{})
 return {g,roof,events}
}
const template=setup()
for(const [i,p] of template.g.pickups.entries()){
 for(const approach of ['left','right','avoid']){
 check(p.art+'@'+p.z+' '+approach,()=>{
 const {g}=setup(),s=g.s
 const dx=approach==='avoid'?(p.x>0?-2:2):approach==='left'?-.28:.28
 Object.assign(s,{x:p.x+dx,z:p.z-.55,n:Math.floor(p.z/28),y:p.h||0,workshop:p.art==='shard'})
 if(['well','boards','chest','crate','stump'].includes(p.art))g.down()
 for(let j=0;j<3;j++)g.step(dt,0)
 assert.equal(g.pickups[i].taken,approach!=='avoid')
 })
 }
}
for(const [i,o] of template.roof.objects.entries()){
 if(['line','dye','gap'].includes(o.k))continue
 for(const a of [-1,1,0])check(o.k+'@'+o.z+' '+a,()=>{
 const {roof:g}=setup(),s=g.s
 Object.assign(s,{z:o.z-.25,x:a?o.x+.2*a:o.x>0?-2:2,y:o.y,v:0})
 if(['iron','well','stack'].includes(o.k)){s.slam=true;s.y=.1}
 if(['bounce','shell'].includes(o.k)){s.y=.48;s.v=-3}
 if(o.y)s.y+=.1
 if(['spin','wood','bank','rock','bomb'].includes(o.k))g.down()
 if(o.k==='bomb')s.z=o.z-2
 g.step(dt,0)
 assert.equal(g.objects[i].used,!!a)
 })
}
for(const o of template.roof.objects.filter(o=>o.k==='gap')){
 for(const jump of [false,true])check('gap '+o.z+' '+jump,()=>{
 const {roof:g}=setup();g.s.z=o.z-.1
 if(jump)g.jump()
 g.step(dt,0);g.step(dt,0);g.step(dt,0);g.step(dt,0)
 assert.equal(g.s.deaths,+!jump)
 })
}
check('checkpoint feathers',()=>{
 const {roof:g}=setup()
 g.s.z=147.98;g.s.y=1.1;g.s.feathers=2;g.s.check=125
 for(const o of g.objects)if(o.z<125)o.used=true
 g.step(dt,0)
 assert.equal(g.s.feathers,3)
 g.s.z=169;g.s.y=0;g.s.grace=0
 // A fall after spending the shield must retain the first two feathers.
 g.step(dt,0);g.s.grace=0;g.step(dt,0)
 assert.equal(g.s.feathers,2)
})
check('no false missed crates',()=>{
 const {roof:g}=setup()
 for(const o of g.objects)if(['wood','bank','iron','bounce','stack','bomb'].includes(o.k))o.used=true
 assert.equal(g.left(),0)
})
check('no free blast timer checkpoint',()=>{
 const {roof:g}=setup();g.s.z=48;g.step(dt,0)
 g.s.z=49.65;g.s.waitFuse=true
 for(let j=0;j<400&&!g.s.deaths;j++)g.step(dt,0)
 assert.equal(g.s.z,38)
 assert.equal(g.objects.find(o=>o.k==='bomb').timer,0)
})
console.log(template.g.pickups.length,'pickups,',template.roof.objects.length,'stage objects',failures.length,'failures')
process.exitCode=+!!failures.length
