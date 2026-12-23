import assert from 'node:assert/strict'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'

let checked=0
for(const entry of entries.filter(e=>!e.words)){
 let n=0
 for(const [room,section] of entry.sections.entries())for(const [index,[word,,,points]] of section.words.entries()){
  const goals=points.filter(point=>!['wrong','other','falseBlock'].includes(point[3]))
  for(const [phase,[x,y,art,action]] of goals.entries()){
   if(art!=='crate'||action!=='smash')continue
   for(const shield of [0,1]){
    const hits=[]
    const game=platform(entry,1,(kind,data)=>hits.push([kind,data]),{crossStoryComplete:true,help:{shield}})
    const s=game.s
    const priorPower=goals.slice(0,phase).findLast(point=>point[3]==='power')?.[2]??'bread'
    Object.assign(s,{n,room,index,phase,x:x-.66,y,ground:true,vx:4,carry:priorPower==='egg'?'meal':priorPower})
    for(let i=0;i<10;i++)game.step(1/120,1,false)
    assert.equal(s.lives,shield?3:2,word+' box')
    assert.equal(s.shield,0,word+' box')
    assert.deepEqual(hits.filter(([k])=>k==='heartHit'),shield?[]:[['heartHit',{lives:2}]])
    assert.equal(s.phase,phase)
    Object.assign(s,{x,y:y+.38,ground:false,v:-2})
    game.step(1/120,0,false)
    assert(s.n>n||s.phase===phase+1,word+' powered smash')
   }
   checked++
  }
  n++
 }
}
console.log(checked,'authored powered crates passed collision, shield and correct stomp checks')
