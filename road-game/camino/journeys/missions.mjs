import {trailRace} from '../engagement.ts'
import {entries} from '../courses.ts'
import {journeyStars} from '../atlas.ts'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let total=0,spoken=0
for(const a of entries){
 const words=a.words||a.sections.flatMap(s=>s.words),n=words.length
 const make=storage=>trailRace(a.id,n,storage,0,false,()=>{})
 const covered=new Set(),db=new Map()
 for(let visit=0;visit<Math.ceil(n/5);visit++){
  const r=make({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)})
  r.s.focus.forEach(i=>covered.add(i));r.save()
 }
 assert.equal(covered.size,n);total+=n
 for(const count of [0,3,5]){
  const r=make(),b={coins:0,seals:0,engaged:true,shield:3}
  for(const [i,[word]] of words.entries()){
   r.hit('J',b);r.hit('A',b)
   if(b.seals<count){r.mission(i,word,b);r.mission(i,word,b)}
   r.passed(i,word,b)
  }
  r.tick(1.1)
  assert.equal(r.s.points,60*count)
  assert.equal(b.coins,count*6+(count===5?20:0))
  assert.equal(b.shield,3)
  assert.equal(journeyStars(b,n),count===5?3:count===3?2:1)
 }
 const r=make(),b={coins:0,shield:3}
 for(const i of r.s.focus.slice(0,3))r.mission(i,words[i][0],b)
 const next=r.s.focus[3]
 r.passed(next,words[next][0],b)
 assert.equal(r.s.focus[3],next+1)
 for(const i of r.s.focus.slice(3))r.mission(i,words[i][0],b)
 assert.equal(b.coins,50);assert.equal(b.shield,3)
 const {auto}=JSON.parse(readFileSync('journeys/verification/'+(a.id+1)+'.json'))
 assert(auto.length>0)
 for(const [i,t] of auto.entries()){
  if(i&&t<auto[i-1])break
  if(i)assert(t-auto[i-1]>=16)
  spoken++
 }
}
console.log(entries.length,'games,',total,'words,',spoken,'automatic instructions. Rewards, rotation and pacing passed.')
