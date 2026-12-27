// bun scripts/inspect/road-words.cjs — isolated in-memory store, no drawing.
const assert=require('node:assert/strict')
globalThis.Image=class {}
const {SPELLED}=require('../../src/quest/words')
const {rec,markSeen}=require('../../src/quest/store')
const {isNew}=require('../../src/quest/srs')
const {linkPath,lessonWords,questionRuns,distinctPictures}=require('../../src/quest/paths/link')
const {pathWords}=require('../../src/quest/paths/road.gen.mjs')
// Forty successive lesson boundaries in the same store. All six new
// cards must have a safe sign before a scored return. Verify the result
// after each individual contact rather than only after a perfect finish.
const {BY_ES}=require('../../src/quest/paths/link')
let lessons=0
for(let k=0;k<40;k++){
 const current=pathWords(k),fresh=current.map(es=>BY_ES.get(es)).filter(w=>isNew(rec(w.id))).slice(0,6)
 for(const w of fresh)markSeen(w.id)
 const chosen=lessonWords(k,current,pathWords)
 const link=linkPath(k,chosen,()=>{},pathWords),h=link.config.host
 const planned=h.runs.flat(),ids=planned.map(es=>BY_ES.get(es).id)
 assert(planned.length<=24&&planned.length>=12)
 assert(h.runs.every(group=>group.length===2||group.length===3))
 for(const w of fresh){
  assert([2,3].includes(ids.filter(id=>id===w.id).length),k+' '+w.es)
  lessons++
 }
 const asked=new Set()
 for(const [i,es] of planned.entries()){
  const id=ids[i]
  assert(!isNew(rec(id)),es)
  assert(!ids.slice(Math.max(0,i-3),i).includes(id),es)
  if(!asked.has(id)&&!h.knows(es)){
   const before={...rec(id)}
   h.report(id,null,false);h.practice(id,false,false)
   assert.deepEqual(rec(id),before,es)
  }else h.report(id,true,false)
  asked.add(id)
  const result=link.result({win:false,coins:0,wordsHeard:current})
  assert.deepEqual(new Set(result.practiced.map(w=>w.id)),asked)
  assert.equal(result.goal,asked.size)
 }
}
console.log({paths:40,lessons})
