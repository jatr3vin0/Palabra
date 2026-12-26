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

// A side-view course now ends in the air. Reaching its last prop earns
// the flight, never the win. A second exit must not pay twice.
const village=entries.find(c=>c.id===2)
const file=existsSync('replays/paired/2.gz')?'replays/paired/2.gz':'replays/2.gz'
let wins=0
const market=platform(village,1,kind=>{if(kind==='win')wins++})
market.s.engaged=market.s.paired=market.s.finishAfterFlight=true
market.reveal()
const total=village.sections.flatMap(s=>s.words).length
for(let [n,axis,hold] of JSON.parse(gunzipSync(readFileSync(file)))){
 if(n<0)market.down()
 else if(!n)market.jump()
 else while(n-->0&&market.s.awarded<total)market.step(1/120,axis,!!hold)
 if(market.s.awarded===total)break
}
assert.equal(market.s.awarded,total)
assert.equal(market.s.done,false)
assert.equal(wins,0)
market.finish()
const reward=market.s.settled
assert(reward>0)
market.finish()
assert.equal(market.s.settled,reward)
assert.equal(wins,1)

// The barrel and the escape from the dragon need a reliable run-up.
// Vary the actual wind phase separately from the randomized word signs.
{
 const course=entries.find(c=>c.id===6)
 const frames=JSON.parse(gunzipSync(readFileSync('replays/paired/6.gz')))
 for(let seed=1;seed<=25;seed++){
  const g=platform(course,seed,()=>{})
  g.s.paired=g.s.engaged=true
  g.reveal()
  const lives=g.s.lives
  for(let [n,axis,hold] of frames){
   if(n<0)g.down()
   else if(!n)g.jump()
   else while(n-->0)g.step(1/120,axis,!!hold)
   if(g.s.n>=3)break
  }
  assert.equal(g.s.n,3,'opening gust '+seed)
  assert(g.s.lives>=lives)
 }
}
