import {entries} from '../courses.ts'
import {run} from '../route.ts'
import {platform} from '../side.ts'
import {stages} from '../stages.ts'
import {trailRace} from '../engagement.ts'
import assert from 'node:assert/strict'
const get=(id)=>{
 const a=entries[id],main=(a.words?run:platform)(a,1,()=>{}).s
 main.engaged=true
 const events=[]
 const stage=stages[id](main,(e,v)=>events.push([e,v]),()=>{})
 return {stage,main,events}
}
{
 const {stage,events}=get(4),s=stage.s
 Object.assign(s,{track:1,x:22,pack:false,gold:4})
 stage.jump()
 assert.equal(s.notes,1)
 s.y=0;s.v=0;s.x=24
 stage.jump()
 assert.equal(s.notes,1);assert.equal(s.gold,5)
 assert(events.some(e=>e[0]==='bad'))
 s.left=.001;stage.step(1/120,1,false)
 assert.equal(s.gold,5);assert.equal(s.notes,1)
 s.x=26.99;stage.step(1/120,1,false);assert(s.x>27)
 console.log('05 violin keeps correct notes, gold and progress through error, timeout and exit')
}
{
 const {main,stage,events}=get(34),lives=main.lives
 stage.s.x=9;stage.step(1/120,0,false)
 stage.down();stage.step(1/120,0,false)
 assert.equal(main.lives,lives);assert(events.some(e=>e[0]==='bad'))
 console.log('35 wrong fork keeps life and returns control')
}
for(const course of entries){
 const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 const race=who=>trailRace(course.id,25,store,who,false,()=>{})
 const a=race(0)
 for(let i=0;i<25;i++){
  a.progress(i);a.tick(i<10?3:5);a.earn('test'+i)
 }
 a.milestone({name:course.name,total:2,value:2});a.tick(1.1);a.finish()
 const rival=race(1)
 assert.equal(rival.rival.name,'Alba');assert.equal(rival.rival.badge,course.name)
 assert.equal(rival.rival.words.length,25)
 rival.tick(30);assert.equal(rival.progress(0),.4)
 const check=race(0)
 assert(check.s.record.complete&&check.s.record.gold.length>0)
 assert.equal(check.s.record.badge,course.name)
 assert.equal(mem.size,2)
 console.log(course.id+1,'family badge, recorded ghost split, gold, profile separation')
}
