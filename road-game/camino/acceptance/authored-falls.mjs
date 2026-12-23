import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'

const rows=[]
for(const entry of entries.filter(entry=>!entry.words))for(const [room,section] of entry.sections.entries()){
 for(const [left,right,art] of section.pits??[]){
  const evidence=[]
  for(const protectedFall of [false,true]){
   const events=[]
   const g=platform(entry,1,(kind,data)=>events.push({kind,data}),{crossStoryComplete:true,help:{revive:protectedFall?1:0}})
   const checkpoint=[section.spawn[0],section.spawn[1]]
   const safe=[left-.45,0]
   const s=g.s
   Object.assign(s,{room,n:entry.sections.slice(0,room).reduce((count,zone)=>count+zone.words.length,0),checkpoint,safe,x:(left+right)/2,y:-1.98,v:-8,ground:false})
   g.step(1/120,0,false)
   assert.equal(s.lives,protectedFall?3:2)
   assert.equal(s.revive,0)
   assert.deepEqual([s.x,s.y],protectedFall?safe:checkpoint)
   assert(events.some(event=>protectedFall?event.kind==='guarded'&&event.data==='Rescate':event.kind==='heartHit'))
   evidence.push({protectedFall,lives:s.lives,recovery:[s.x,s.y],events})
  }
  rows.push({game:entry.id+1,level:room+1,art,left,right,evidence})
 }
}
writeFileSync(process.argv[2]??'acceptance/authored-falls.json',JSON.stringify(rows,null,2))
console.log(rows.length,'explicit path pits passed heart, helmet rescue and recovery checks')
