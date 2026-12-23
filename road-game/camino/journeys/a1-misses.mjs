import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run,length} from '../route.ts'
import {trailRace} from '../engagement.ts'
import assert from 'node:assert/strict'
for(const a of entries){
 let fails=0
 for(let i=0;i<5;i++){
  const g=(a.words?run:platform)(a,1,k=>{if(k==='bad')fails++})
  g.s.engaged=true;g.reveal()
  if(!a.words)g.retry()
  else{
   const goal=g.goal()
   g.s.z=goal.z+.7
   g.s.x=goal.x>=0?-2.2:2.2
   g.step(1/120,0)
  }
  assert(!g.s.done&&!g.s.delay,'unexpected lockout')
  g.jump()
  assert(g.s.v||g.s.buffer||g.s.jumps,'ignored input '+a.name)
 }
 assert.equal(fails,5,a.name)
 const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 const make=()=>trailRace(a.id,25,store,0,false,()=>{})
 const r=make()
 r.earn('hoy');r.tick(1.1);r.finish()
 const second=make()
 for(let n=0;n<20;n++)second.earn('hoy')
 second.tick(1.1);assert(second.s.personal);second.finish()
 assert.equal(second.s.record.words.length,1)
 console.log(a.id+1,fails,'immediate retries, personal record, unique collection')
}
