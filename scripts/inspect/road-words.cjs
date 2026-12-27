// bun scripts/inspect/road-words.cjs — isolated in-memory store, no drawing.
const assert=require('node:assert/strict')
const sheets=[]
globalThis.Image=class {
 set src(url){sheets.push(this);this.url=url}
}
const {SPELLED}=require('../../src/quest/words')
const {rec,markSeen}=require('../../src/quest/store')
const {isNew}=require('../../src/quest/srs')
const {linkPath,lessonWords,questionRuns,distinctPictures}=require('../../src/quest/paths/link')
const {pathWords}=require('../../src/quest/paths/road.gen.mjs')
for (const day of ['lunes','martes','jueves','viernes','domingo','enero','febrero']) {
 assert(!distinctPictures(SPELLED.get(day),SPELLED.get('jueves')),day)
 assert(distinctPictures(SPELLED.get(day),SPELLED.get('leche')),day)
}
const first=pathWords(0)
assert.deepEqual(lessonWords(0,first),[])
for(const es of first.slice(0,6))markSeen(SPELLED.get(es).id)
const initial=lessonWords(0,first)
assert.equal(initial.length,6)
const active=linkPath(0,initial,()=>{},pathWords)
// The lesson has loaded, but an unrelated prop's atlas has not.
for(const sheet of sheets){sheet.complete=true;sheet.naturalWidth=100}
const ready=active.config.host.pair('casa','@niña',['rojo'])
assert.equal(ready.length,2)
assert(ready.every(option=>option.ready()),'use an available contrast instead of waiting for niña')
markSeen(SPELLED.get(first[6]).id)
assert(!active.config.host.runs.flat().includes(first[6]))
assert.equal(active.config.host.recall([first[6]],false).length,0)
assert.deepEqual(active.result({win:false,coins:0,wordsHeard:first}).practiced,[])
active.config.host.practice(SPELLED.get(first[0]).id,true,false)
assert.deepEqual(active.result({win:false,coins:0,wordsHeard:first}).practiced.map(w=>w.es),[first[0]])
// Even a lopsided run of random draws must leave both sides worth
// listening for. Free practice cannot use up a scored sign position.
const draw=Math.random
try {
 for (const value of [.01,.99]) {
  Math.random=()=>value
  const h=linkPath(0,initial,()=>{},pathWords).config.host
  const positions=[]
  for(const es of initial){
   h.pair(es,'',initial)
   h.practice(SPELLED.get(es).id,true,false)
   positions.push(h.pair(es,'',initial).findIndex(v=>v.right))
  }
  assert.deepEqual(positions.sort(),[0,0,0,1,1,1])
  const lanes=h.recall(initial.slice(0,2),false).map(g=>g.options.findIndex(v=>v.right))
  assert.notEqual(lanes[0],lanes[1])
 }
} finally { Math.random=draw }
// In a mixed flight left and right are shared lanes, even though
// a painted landing has an extra option in the middle.
const end=pathWords(39).slice(0,6)
for(const es of end)markSeen(SPELLED.get(es).id)
try {
 for(const value of [.01,.99])for(const group of [end.slice(2,4),end.slice(2,4).reverse()]){
  Math.random=()=>value
  const h=linkPath(39,end,()=>{},pathWords).config.host
  const lanes=h.recall(group,false).map(g=>{
   const i=g.options.findIndex(v=>v.right)
   return g.options.length===2?i*2:i
  })
  assert.equal(lanes.length,2)
  assert.notEqual(lanes[0],lanes[1])
 }
} finally { Math.random=draw }
// A child should not be able to replay the first flight from memory.
for(const k of [0,19,39])for(let n=6;n<=(k===0?8:10);n++){
 const words=first.slice(0,n)
 const orders=new Set()
 for(let i=0;i<100;i++){
  const groups=questionRuns(k,words), q=groups.flat()
  assert(groups.at(-1).every(word=>!groups[4].includes(word)))
  assert(q.every((w,i)=>words.includes(w)&&!q.slice(Math.max(0,i-3),i).includes(w)))
  assert(words.slice(0,6).every(w=>[2,3].includes(q.filter(v=>v===w).length)))
  orders.add(q.join('|'))
 }
 assert(orders.size>1)
}
for(let n=2;n<=10;n++)for(const k of [0,1,2]){
 const names=first.slice(0,n)
 const groups=questionRuns(k,names), q=groups.flat()
 assert(q.length<=24)
 if(n>=6&&(k>0||n<=8)){
  assert.equal(groups.length,8)
  assert(groups[4].every(es=>groups.slice(0,4).flat().includes(es)), 'safe try before the middle flight')
 }
 assert(groups.every(g=>g.length===2||g.length===3),JSON.stringify(groups))
 for(const es of names.slice(0,6))assert([2,3].includes(q.filter(w=>w===es).length))
 if(n>=4)for(let i=0;i<q.length;i++)assert(!q.slice(Math.max(0,i-3),i).includes(q[i]))
}
let targets=0,different=0,shows=0,answers=0
for(let k=0;k<40;k++){
 const words=pathWords(k),link=linkPath(k,words,()=>{},pathWords)
 const h=link.config.host,own=h.nextWords(words.length)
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
 const replay=linkPath(k,words,()=>{},pathWords)
 const gates=replay.config.host.recall(words,false)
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
  assert.equal(replay.practiced.get(id).es,es)
  answers+=2
 }
}
assert.equal(targets,976)
console.log({targets,different,shows,answers})

// Include all reviews, not just unattempted words or the first three.
const {recapBoards}=require('../../src/quest/paths/recap')
const {BY_ES}=require('../../src/quest/paths/link')
function checkBoards(runs) {
 const boards=recapBoards(runs)
 const ids=new Set(runs.flat().map(es=>BY_ES.get(es).id))
 const cards=boards.flat()
 assert.deepEqual(new Set(cards.map(c=>c.id)),ids)
 assert.equal(cards.length,ids.size)
 for(const row of boards){
  assert(row.length>0&&row.length<=4)
  assert(row.every(c=>!!c.emoji===!!row[0].emoji))
  if(row[0].emoji)assert.equal(new Set(row.map(c=>c.emoji)).size,row.length)
 }
 return cards
}
const six=first.slice(0,6),ten=first.slice(6,16)
assert.equal(checkBoards([six,ten,six]).length,16)
checkBoards([['casa','verde','azul','sube'],['rojo','cruza','castillo','pisa']])
checkBoards([['muy','porque','está'],['casa','muy']])
for(let k=0;k<40;k++)checkBoards([pathWords(k),pathWords(k)])
console.log('Recap coverage: six new + ten review, mixed signs, screenshot and all 40 road packs')
