// Bun. Isolate checkpoint and loss effects from language and control skill.
globalThis.Image=class{}
require('../road-picture-store.cjs')()
const {linkPath}=require('../../../src/quest/paths/link'),{pathWords}=require('../../../src/quest/paths/road.gen.mjs')
const {S}=require('../../../src/quest/store')
const pool=['izquierda','derecha','salta','abre','gira','casa']
const assert=require('node:assert/strict')
const flags=[]
const result=(r,win)=>r.result({win,stars:win?3:0,coins:50,shards:0,deaths:win?0:3,seconds:180,wordsHeard:[]})
for(let k=0;k<40;k++){
 const fires=require('./fires.json')[k+1] // the campfires each road must have; stress.cjs compares the real roads with this list
 const start=()=>linkPath(k,pool,()=>{},pathWords)
 assert.equal(new Set(fires).size,2,'expected both checkpoints on road '+(k+1))
 const rows=[]
 for(const n of fires){
   const powers=[]
   for(const [ok,bad] of [[2,0],[2,1],[3,1],[6,2],[8,3]]){
     delete S().camp
     const r=start()
     r.practiced.set('casa',{id:'casa',es:'casa',right:ok,wrong:bad})
     powers.push(r.config.host.camp(n,180))
   }
   const r=start()
   for(const w of pool.slice(0,4))r.practiced.set(w,{id:w,es:w,right:0,wrong:1})
   const {wrong,correct,progress,goal}=result(r,false)
   S().camp={k,n,t:180,left:2}
   const retry=[0,1,2].map(()=>{const l=start();const f=l.config.from?.n;result(l,false);return f||0})
   S().camp={k,n,t:180,left:2}
   const stars=result(start(),true).stars
   assert.deepEqual(powers,[false,false,true,true,false])
   assert.deepEqual(retry,[n,n,0])
   assert.equal(stars,2)
   S().camp={k,n,t:180,left:2}
   const full=linkPath(k,pool,()=>{},pathWords,undefined,true)
   assert.equal(full.config.from,undefined)
   result(full,false)
   assert.equal(S().camp.left,2)
   const earned=result(linkPath(k,pool,()=>{},pathWords,undefined,true),true)
   assert.equal(earned.stars,3)
   assert.equal(S().camp,undefined)
   rows.push({n,powers,wrong,correct,progress,goal,retry,stars,full:earned.stars})
 }
 flags.push({path:k+1,rows})
}
console.log(JSON.stringify(flags))
// Review is per road. Assisted attempts must not alter persistent mastery.
const {startRoadBank,record,roadResults,rec}=require('../../../src/quest/store')
const words=['casa','gira'].map(id=>({id,es:id,en:id,emoji:''}))
const before=JSON.stringify(rec('casa'))
startRoadBank(words)
record('casa',true,true,2)
record('casa',false,true,2)
assert.equal(JSON.stringify(rec('casa')),before)
assert.deepEqual(roadResults(words),[{...words[0],right:1,wrong:1,hadHelp:true}])
startRoadBank(words)
assert.deepEqual(roadResults(words),[])
