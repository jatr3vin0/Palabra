import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../../courses.ts'
import {platform} from '../../side.ts'
import {run} from '../../route.ts'
import {stages,journeyGuide} from '../../stages.ts'
import assert from 'node:assert/strict'
const clips=JSON.parse(readFileSync('journeys/controls.json'))
let count=0
for(const a of entries.slice(23,24)){
 const events=[],g=(a.words?run:platform)(a,1,(t,v)=>{if(t==='report')events.push(v)})
 g.reveal()
 let done=false
 const test=stages[a.id](g.s,()=>{},()=>{done=true})
 function playGame(level,inputs){
  for(let [n,x,held] of inputs){
   if(!n)level.jump();else if(n<0)level.down();else while(n-->0){
    if(level===g&&!done&&g.task()[0]===journeyGuide[a.id][0])playGame(test,clips[a.id])
    level.step(1/120,x,!!held)
   }
  }
 }
 if(process.argv.includes("--first"))playGame(test,clips[a.id])

 assert(Number.isFinite(g.s.coins))
 playGame(g,JSON.parse(gunzipSync(readFileSync('replays/'+a.id+'.gz'))))
 assert(done,'unfinished '+a.id)
 assert(g.s.shards<=3)
 assert(g.s.done&&g.s.lives>0,'failed '+a.id)
 const len=(a.words||a.sections.flatMap(z=>z.words)).length
 for(let n=0;n<len;n++)assert(events.some(e=>e[0]===n&&e[1]===true))
 count+=len
 console.log(a.id+1, a.name,len,g.s.settled)
}
assert.equal(count,24)
