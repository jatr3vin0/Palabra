import {stages,challengeMeter} from '../stages.ts'
import {entries} from '../courses.ts'
import {readFileSync} from 'node:fs'
import {run} from '../route.ts'
import {platform} from '../side.ts'
import assert from 'node:assert/strict'
const inputs=JSON.parse(readFileSync('journeys/controls.json'))
for(const a of entries){
 const {s}=(a.words?run:platform)(a,1,()=>{})
 s.engaged=true
 let done=false
 const g=stages[a.id](s,()=>{},()=>done=true)
 const get=()=>challengeMeter(a.id,g),m=get()
 let peak=m.value
 for(let [n,x,k] of inputs[a.id]){
  if(!n)g.jump();else if(n<0)g.down();else while(n-->0){
   g.step(1/120,x,!!k)
   peak=Math.max(peak,get().value)
  }
 }
 console.log(a.id+1,m.name,m.value,peak,m.total,done)
 assert(done&&Number.isFinite(peak))
}
