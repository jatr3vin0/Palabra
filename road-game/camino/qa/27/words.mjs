import assert from 'node:assert/strict'
import {run,clamp} from '../../route.ts'
import {mine} from '../../paths/26.ts'
import {pathCall} from '../../feedback.ts'
const dt=1/120
const records=[]
for(const [n,[word,prompt,correction,beats]] of mine.words.entries()){
 const row={word,prompt,correction,actions:[],alternatives:[]}
 for(const [i,b] of beats.filter(x=>x.move!=='miss').entries()){
  const opts=beats.filter(x=>x.move==='miss'&&x.z===b.z)
  const other=opts[0]?.x??(b.x>0?-2:2)
  const events=[]
  const g=run(mine,1,(k,v)=>events.push([k,v])),s=g.s
  Object.assign(s,{n,phase:i,z:n*28+b.z-1.3,x:other,engaged:true,sprint:b.move==='dash'?2:0,tiny:b.move==="small",mask:3,carry:b.move==='toss'?'bread':i?'item':''})
  for(let j=0;j<65;j++)g.step(dt,0)
  assert.equal(s.phase,i,word);assert.equal(s.awarded,0)
  assert(s.stopReason&&s.z<n*28+b.z,word+' unblocked '+i)
  assert(events.some(([k])=>k==='impact'),word)
  if(opts.length){
   assert.equal(events.filter(([k,v])=>k==='report'&&v[1]===false).length,1,word)
   row.alternatives.push(opts[0].art)
   for(const extra of opts.slice(1)){
    s.x=extra.x
    for(let j=0;j<20;j++)g.step(dt,0)
    assert.equal(s.awarded,0)
    assert.equal(s.deaths,1)
    assert.equal(events.filter(([k,v])=>k==='report'&&v[1]===false).length,2)
    row.alternatives.push(extra.art)
   }
  }
  const recovery=s.stopReason
  for(let j=0;j<500&&s.phase===i;j++){
   if(Math.abs(s.x-b.x)<.8){
    if(['press','duck','heal'].includes(b.move))g.down()
    if(b.move==='slam'){if(!s.y&&!s.slamTime)g.jump();if(s.y>.08)g.down()}
    if(['jump','surface','toss'].includes(b.move)&&!s.jumps)g.jump()
   }
   g.step(dt,clamp((b.x-s.x)*4-s.vx*.1,-1,1))
  }
  assert.equal(s.phase,i+1,word+' could not recover '+i)
  assert.equal(s.awarded,+!g.goal(),word)
  row.actions.push({art:b.art,move:b.move,recovery})
 }
 records.push(row)
}
assert.equal(records.flatMap(r=>r.actions).length,mine.words.flatMap(w=>w[3].filter(b=>b.move!=='miss')).length)
console.log(JSON.stringify(records,null,2))
