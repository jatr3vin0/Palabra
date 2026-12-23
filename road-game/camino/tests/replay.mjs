import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run} from '../route.ts'
import assert from 'node:assert/strict'
const results=[]
for(const a of entries){
 const events=[],g=(a.words?run:platform)(a,1,(t,v)=>{if(t==='report')events.push(v)});
 g.reveal()
 const steps=JSON.parse(gunzipSync(readFileSync('replays/'+a.id+'.gz')))
 for(let [count,x,d] of steps){
  if(count===0)g.jump();else if(count<0)g.down();else while(count-->0)g.step(1/120,x,d)
 }
 const w=a.words||a.sections.flatMap(z=>z.words)
 assert(g.s.done&&g.s.lives>0,a.id+': '+g.s.n)
 for(let i=0;i<w.length;i++){
  const r=events.filter(([n])=>n===i).map(q=>q[1])
  assert.equal(r[0],null);assert.equal(r.at(-1),true)
 }
 results.push([a.id,a.name,g.s.clock.toFixed(1),w.length,g.s.shards,g.s.pickedCoins,g.total,g.s.deaths])
 console.log(...results.at(-1))
}
if(process.env.SAVE)writeFileSync('runs.csv','index,name,seconds,words,shards,picked,available,deaths\n'+results.map(row=>row.join(',')).join('\n')+'\n')
