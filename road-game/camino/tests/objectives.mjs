import assert from 'node:assert/strict'
import {platform} from '../side.ts'

// Visit every side task in order. Reproduce a late arrival one step
// before the deadline without requiring an inventory from earlier rooms.
let tasks=0,races=0
for(let k=0;k<40;k++){
 const [course]=Object.values(await import('../paths/'+String(k).padStart(2,'0')+'.ts'))
 if(course.words)continue
 const game=platform(course,1,()=>{}),{s}=game
 s.engaged=s.paired=true
 for(const room of course.sections)for(const word of room.words){
  assert.equal(game.task()[0],word[0])
  tasks++
  const steps=word[3].filter(p=>!['wrong','falseBlock','other'].includes(p[3]))
  for(let i=0;i<steps.length;i++){
   const [x,y,,op]=steps[i]
   if(!['dash','rush'].includes(op))continue
   const id=[k+1,word[0],op].join(' ')
   s.phase=i-1
   assert(game.raceStart(),id)
   s.phase=i
   assert(!game.raceStart(),id)
   // Wait at the destination's end of the room until the timer runs out.
   Object.assign(s,{x,y,v:0,vx:0,ground:true,delay:0})
   s[op==='dash'?'race':'wallTime']=.001
   game.step(1/120,0)
   assert(game.raceStart(),id+' did not return to the guide')
   const dx=steps[i-1][0]-x
   if(Math.abs(dx)>1)assert(game.padCues().includes(dx<0?'left':'right'),id+' return direction')
   races++
  }
  game.bypass()
 }
}
assert(races>=14)
console.log(tasks,'side tasks,',races,'timed returns')
