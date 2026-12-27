// bun scripts/inspect/road-words.cjs — isolated in-memory store, no drawing.
const assert=require('node:assert/strict')
globalThis.Image=class {}
const {SPELLED}=require('../../src/quest/words')
const {rec}=require('../../src/quest/store')
const {isNew}=require('../../src/quest/srs')
const {linkPath,lessonWords,distinctPictures}=require('../../src/quest/paths/link')
const {pathWords}=require('../../src/quest/paths/road.gen.mjs')
for (const day of ['lunes','martes','jueves','viernes','domingo','enero','febrero']) {
 assert(!distinctPictures(SPELLED.get(day),SPELLED.get('jueves')),day)
 assert(distinctPictures(SPELLED.get(day),SPELLED.get('leche')),day)
}
let targets=0,different=0,shows=0,answers=0
for(let k=0;k<40;k++){
 const words=pathWords(k),link=linkPath(k,words,()=>{},pathWords)
 const h=link.config.host,own=h.nextWords(words.length)
 if(k<5){
  const first=lessonWords(k,words)
  assert.equal(first.length,[14,14,15,15,16][k])
  for(const es of first)h.report(own.find(w=>w.es===es).id,null,false)
  const second=lessonWords(k,words)
  assert.deepEqual(new Set([...first,...second]),new Set(words))
 }
 assert.deepEqual(own.map(w=>w.es),words)
 for(const [n,es] of words.entries()){
  const w=SPELLED.get(es==='fútbol'?'futbol':es)
  assert(w,es)
  const {id}=own[n]
  assert.equal(id,w.id,es)
  if(w.es!==es)different++
  const before={...rec(id)}
  h.report(id,null,false)
  const met={...rec(id)}
  assert(!isNew(met),es)
  if(!before.right&&!before.wrong)assert(!h.knows(es),es)
  assert.equal(met.right,before.right,es)
  assert.equal(met.wrong,before.wrong,es)
  h.practice(id,n%2===0,false)
  assert.deepEqual(rec(id),met,es)
  assert(!link.practiced.has(id),es)
  shows++;targets++
 }
 const gates=h.recall(words,false)
 assert.deepEqual(gates.map(g=>g.es),words)
 for(const [n,{id,es}] of own.entries()){
  const before=rec(id),g=gates[n]
  assert.equal(g.options.filter(o=>o.right).length,1,es)
  assert([2,3].includes(g.options.length),es)
  g.answer(false)
  assert.equal(rec(id).wrong,before.wrong+1,es)
  assert(h.knows(es),es)
  h.report(id,true,true)
  assert.equal(rec(id).right,before.right,es)
  h.report(id,true,false)
  assert.equal(rec(id).right,before.right+1,es)
  assert.equal(link.practiced.get(id).es,es)
  answers+=2
 }
}
assert.equal(targets,976)
console.log({targets,different,shows,answers})
