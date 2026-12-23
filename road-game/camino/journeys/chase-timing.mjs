// Check every authored chase at the moment a normal input activates it.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
let total=0
for(const course of entries){
 const tasks=course.words||course.sections.flatMap(room=>room.words)
 const expected=tasks.flatMap((w,i)=>w[3].some(p=>p[3]==='chase'||p.after==='pursuit')?[i]:[])
 if(!expected.length)continue
 const game=(course.words?run:platform)(course,1,()=>{})
 const {s}=game,seen=new Set()
 game.reveal()
 const frames=JSON.parse(gunzipSync(readFileSync('replays/'+course.id+'.gz')))
 for(const [count,axis,held] of frames){
  for(let j=0;j<Math.max(count,1);j++){
   const chasing=course.words?s.hunt>0:s.chaser>=0
   const waiting=course.words?s.huntDelay>0:s.chaseDelay>0
   const previous=course.words?s.hunt:s.chaser
   if(!count)game.jump()
   else if(count<0)game.down()
   else game.step(1/120,axis,held)
   const active=course.words?s.hunt>0:s.chaser>=0
   if(!chasing&&active){
    seen.add(s.n)
    assert((course.words?s.huntDelay:s.chaseDelay)>=1.49,game.task()[0])
   }
   if(active&&chasing&&waiting&&(course.words?s.huntDelay:s.chaseDelay)>0)
    assert.equal(course.words?s.hunt:s.chaser,previous)
  }
 }
 assert.deepEqual([...seen],expected,course.name)
 assert(s.done&&s.lives>0)
 total+=seen.size
}
console.log(total,'chase activations passed')
