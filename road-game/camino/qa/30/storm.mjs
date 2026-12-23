import {rushAct} from '../../rush.ts'
import {run} from '../../route.ts'
import {meadow} from '../../paths/29.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 for(const short of [true,false])for(const shield of [0,3]){
  const m={stats:{enemySlow:.83},coins:0,shield},events=[]
  const g=rushAct(m,(key,value)=>events.push([key,value]),()=>{}),s=g.s
  let pump=-1
  for(let i=0;i<hz*45&&!s.done;i++){
   const f=g.rushState(),target=f.upcoming,distance=target?target.z-f.z:Infinity
   s.x=f.z<8?(short?2:5):5
   if(target?.key==='tree')s.x=2
   if(target?.key==='lightning')s.x=5
   if(target?.key==='wagon')s.x=f.cartX
   if(target?.key==='rescue'&&distance<4){s.x=target.x;if(distance<1.8)g.down()}
   if(target?.key==='crate'&&distance<3)s.x=target.x
   if(target?.key==='pit'&&distance<1.38&&!s.y||target?.key==='wagon'&&distance<1.65&&!s.y)g.jump()
   if(f.z>f.courseEnd-14&&s.t-pump>.31){pump=s.t;g.down()}
   g.step(1/hz,0,target?.key==='slide'&&distance<2)
  }
  const f=g.rushState()
  assert(s.done&&m.lives===4&&m.hints===+short)
  assert.equal(f.courseEnd,short?81:108)
  assert.equal(f.safeSlides,1)
  assert.equal(m.coins,14)
  assert.equal(f.greedStops,2)
  assert(events.some(e=>e[0]==='callout'&&e[1]==='¡Rayo!'))
  console.log(hz,short,shield,m.coins)
 }
 const g=run(meadow,1,()=>{}),s=g.s
 Object.assign(s,{engaged:true,n:11,z:11*28+1,x:1.6,y:.8})
 g.step(1/hz,0);assert(s.escaped)
 const coins=s.coins
 g.step(1/hz,0);assert.equal(s.coins,coins)
 for(const n of [7,16]){
  const a=run(meadow,1,()=>{}),b=a.s
  Object.assign(b,{engaged:true,n,z:n*28+16,phase:1,x:0,carry:n===7?'paper':'carrot'})
  a.down();assert(b.shot>0)
  for(let i=0;i<3*hz&&!b.awarded;i++)a.step(1/hz,0)
  assert.equal(b.awarded,1)
 }
}
