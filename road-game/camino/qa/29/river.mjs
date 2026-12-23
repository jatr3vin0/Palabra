import assert from 'node:assert/strict'
import {glowAct} from '../../glow.ts'
import {platform} from '../../side.ts'
import {garden} from '../../paths/28.ts'
for(const hz of [30,60,120]){
 const events=[]
 const g=glowAct({coins:0},(...event)=>events.push(event),()=>{}),s=g.s
 const tick=(axis=0,held=false)=>g.step(1/hz,axis,held)
 for(let i=0;i<hz*5.02;i++)tick()
 assert(g.riverState().rain&&g.riverState().waterHeight>.24)
 assert(events.some(e=>e[1]==='¡Llueve!'))
 s.a=0
 for(let i=0;i<hz*1.42;i++)tick(1)
 assert(g.riverState().spin>0)
 s.room=5;s.pace=1;s.x=2.08;s.y=s.v=0
 for(const x of [2.08,3.03,4.03]){s.x=x;g.down();tick()}
 assert.equal(g.riverState().fruit,3)
 g.jump();tick();assert(s.v<5.1)
 s.x=5.95;s.y=s.v=0;tick()
 assert(g.riverState().gapFalls)
 s.x=4.73;g.down();tick();assert.equal(g.riverState().fruit,0)
 assert.equal(s.coins,9)
 s.room=1;s.a=.71;s.x=5.08;
 for(const leaf of [1,0,2]){
  for(let i=0;i<hz*4&&g.riverState().leaves[leaf].under;i++){
   s.x=.94;s.y=s.v=0;tick()
  }
  const b=g.riverState().leaves[leaf]
  s.x=b.x;s.y=b.y+.05;s.v=-.1
  tick()
  assert(g.riverState().picked.includes(leaf),JSON.stringify(s))
 }
 assert.equal(g.riverState().letterCoins,4)
 for(const [room,n,x,end] of [[1,5,27,60],[4,20,25,63]]){
  const a=platform(garden,1,()=>{}),p=a.s
  Object.assign(p,{room,index:0,n,x,y:3,phase:room===1?3:2,ground:true})
  a.down();assert(p.loop)
  a.jump();a.step(1/hz,0);assert(p.loop)
  for(let i=0;i<hz*8&&p.loop;i++){if(p.x>end-3)a.jump();a.step(1/hz,0)}
  assert(!p.loop);assert.equal(p.shards,1);assert.equal(p.awarded,1)
 }
 console.log(hz,'river passed')
}
