// Two differently ordered, seeded probes, in addition to built browser tests.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ALL_WORDS as W,SPELLED,BY_ID,pictureOf} from '../../../src/quest/words'
import {pieces} from '../../../src/quest/gloss'
import {contextualForm} from '../../../src/quest/context'
import {EXAM_GAMES} from '../../../src/quest/games/exam'
import {lessonFor} from '../../../src/quest/lesson'
import {S,resetAll,introduceForm,rec} from '../../../src/quest/store'
import {Pack} from '../../../src/quest/pack'
import X from '../../../src/quest/data/exams.json'
import M from '../../../public/voice-clips/manifest.json'
import {syllables} from '../../../src/quest/syllables'
const base='docs/test-evidence-1/'
const rows=(file:string)=>readFileSync(base+file+'.tsv','utf8').trim().split('\n').slice(1).map(r=>r.split('\t'))
for(const seed of [4913,8007]){
 let r=seed
 Math.random=()=> (r=r*16807%2147483647)/2147483647
 const order=<T>(a:T[])=>seed===4913?a:a.slice().reverse()
 resetAll()
 for(const w of order(W)){
  assert.equal(SPELLED.get(w.es)?.id,w.id)
  assert.equal(BY_ID[w.id],w)
  if(w.emoji)assert.equal(pictureOf(w.es),w.emoji)
  assert.equal(syllables(w.es).join(""),w.es)
  introduceForm(w)
 }
 assert.equal(SPELLED.get("yacer")!.en,"to lie, to be situated")
 const train=rows("train-conflicts")
 for(const [,es,k,,sense] of order(train)){
  const form=contextualForm(es,k)!
  assert.ok(form.id!==SPELLED.get(k)?.id)
  const valid= sense==="enter, subjunctive"?["go into"]:sense==="plays an instrument"?["plays music"]:sense.split(", ")
  assert(valid.includes(form.en),es+" "+k+" "+form.en)
  introduceForm(form)
  const part=new Pack(5,[form],[],[{line:{...form,id:"probe",es},parts:[form]}])
  const original=rec(SPELLED.get(k)!.id).right,prior=rec(form.id).right
  part.sentence(es,false,false,4)
  part.sentence(es,true,true,4)
  assert.equal(rec(form.id).right,prior)
  part.sentence(es,true,false,4)
  part.sentence(es,true,false,4)
  assert.equal(rec(form.id).right,prior,"sentence order alone never proves every word")
  assert.equal(rec(SPELLED.get(k)!.id).right,original)
 }
 for(const [,es,k,bad] of order(rows("gloss-conflicts"))){
  const p=pieces(es).find(p=>p.es===k)
  assert.ok(p?.en && p.en!==bad,k)
 }
 for(const level of order([1,5,10])){
  S().lines=[]
  const found=new Set<string>()
  for(let i=0;i<12;i++){
   const p=lessonFor('frases',{level})!.pack!
   for(const {line} of p.sentences){
    found.add(line.es)
    p.sentence(line.es,i%2===0,i%4===0,4)
   }
  }
  assert(found.size>=24)
 }
 let questions=0
 for(const [band,ex] of order(Object.entries(X))){
  for(const it of ex.items as {options?:string[];choices?:string[];es?:string;answer?:string;meanings?:string[];say?:string}[]){
   const choices=it.options??it.choices!
   assert.equal(new Set(choices).size,choices.length)
   assert(choices.includes((it.es??it.answer)!))
   if(it.meanings)assert.equal(new Set(it.meanings).size,choices.length)
   if(it.say)assert(it.say in M.clips.narrator)
   questions++
  }
  const game=EXAM_GAMES.find(g=>g.id==="examen_"+band.toLowerCase())!
  const ids=ex.items.map((_,i)=>i)
  const answers=ids.map(()=>Math.random()>.27)
  const live={say(){},setPrompt(){},answer(){}}
  const shuffled=game.make(live as never)
  shuffled.down!({x:360,y:610})
  const draft=S().examDrafts![band]
  assert(draft.answers.length===1)
  assert.notDeepEqual(draft.ids,ids)
  assert.deepEqual(draft.ids.map(i=>ex.items[i].type),ex.items.map(i=>i.type))
  const resumed=game.make(live as never)
  assert.equal((resumed.dbg!() as {i:number}).i,1)
  resumed.down!({x:360,y:610})
  assert.deepEqual(S().examDrafts![band].ids,draft.ids)
  assert.equal(S().examDrafts![band].answers.length,2)
  const ctx={say(){},setPrompt(){},resumeExam(x:boolean[]){assert.deepEqual(x,answers)}}
  S().examDrafts={[band]:{version:1,ids,answers}}
  const scene=game.make(ctx as never)
  const dbg=scene.dbg!() as {total:number;report:boolean}
  assert.equal(dbg.total,answers.filter(Boolean).length)
  assert(dbg.report)
  S().examDrafts![band].ids=ids.map(()=>0)
  const fresh=game.make({...ctx,resumeExam(x:boolean[]){assert.equal(x.length,0)}} as never)
  assert.equal((fresh.dbg!() as {total:number}).total,0)
 }
 assert.equal(questions,211)
 console.log(seed,W.length,train.length,questions,"pass")
}
