// Replay the physical course with the app's recovery and automatic actions.
// The glass player in road-fair.cjs checks the separate language decisions.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
let count=0
for(const c of entries){
 const rows='replays/paired/'+c.id+'.gz'
 const frames=JSON.parse(gunzipSync(readFileSync(existsSync(rows)?rows:'replays/'+c.id+'.gz')))
 const steps=c.words||c.sections.flatMap(z=>z.words)
 const finished=[]
 const g=(c.words?run:platform)(c,1,(kind,data)=>{
  if(kind==='report'&&data[1]===true)finished.push(data[0])
 })
 g.s.engaged=g.s.paired=true
 g.reveal()
 for(let [n,axis,hold] of frames){
  if(n<0)g.down()
  else if(!n)g.jump()
  else while(n-->0)g.step(1/120,axis,!!hold)
 }
 assert(g.s.done&&g.s.lives>0,c.name+' stopped at '+g.s.n+'/'+g.s.phase)
 assert.deepEqual(finished,steps.map((_,i)=>i),c.name)
 count+=finished.length
}
assert.equal(count,976)
console.log(entries.length,'paired courses,',count,'physical tasks completed in order')
