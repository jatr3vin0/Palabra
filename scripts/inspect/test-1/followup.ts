// Independent controls. Test real pack allocation rather than constructing a sentence target.
import * as st from '../../../src/quest/store'
import {lessonFor} from '../../../src/quest/lesson'
import {ALL_WORDS as W,SPELLED,pictureOf} from '../../../src/quest/words'
import {pieces} from '../../../src/quest/gloss'
import ex from '../../../src/quest/data/exams.json'
import {shuffle} from '../../../src/quest/draw'
import {readFileSync} from 'node:fs'
const E='docs/test-evidence-1/'
const rows=(n:string)=>readFileSync(E+n+'.tsv','utf8').trimEnd().split('\n').slice(1).map(x=>x.split('\t'))
const read=rows('train-conflicts'),evidence=[]
const sample=rows('train').map(r=>r[0])
const now=Date.UTC(2026,1,2)
Date.now=()=>now
let seed=41073
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
for(const level of [1,10]){
 let linked=0,actual=[],changed=[],charges=0
 st.resetAll()
 for(const w of W)st.introduceForm(w)
 for(const [,es,k] of read){
  st.S().lines=sample.filter(t=>t!==es)
  const p=lessonFor('frases',{level})!.pack!
  const piece=p.sentences.find(x=>x.line.es===es)?.parts.find(w=>w.es===k)
  if(!piece)continue
  linked++
  const id=piece.id,c=st.rec(id).right
  if(piece!==SPELLED.get(k))changed.push([k,id])
  p.sentence(es,true,false,4)
  if(st.rec(id).right===c+1)charges++
  actual.push([k,id])
 }
 const collisions=[]
 for(const [b,e] of Object.entries(ex)){
  for(const [i,it] of e.items.entries()){
   if(it.type!=='hear-choose')continue
   const opts=shuffle(it.options)
   const tokens=(s:string)=>' '+s.toLowerCase().replace(/[^\p{L}]+/gu,' ').trim()+' '
   if(opts.filter(o=>tokens(it.say).includes(tokens(o))).length>1)collisions.push(b+'-'+(i+1))
  }
 }
 const mismatched=rows('gloss-conflicts').filter(([,line,part,gl])=>!pieces(line).some(p=>p.es===part&&p.en===gl))
 const aliases=W.filter(w=>w.emoji&&pictureOf(w.es)!==w.emoji).map(w=>w.id)
 const records=[]
 for(const t of [7,8,9,10,11]){
  st.resetAll()
  Date.now=()=>now-360000
  st.beginPractice('simon',false)
  st.markSeen('derecha')
  for(let i=0;i<2;i++)st.record('derecha',true,false,4)
  Date.now=()=>now+(t-6)*60000
  st.beginPractice('conecta',false)
  st.record('derecha',true,false,4)
  records.push([t,st.learnedCount(),st.masteredCount(),st.strongCount()])
 }
 Date.now=()=>now
 evidence.push({level,linked,charges,changed,collisions,mismatched,aliases,minutesLearnedBeltStrong:records})
}
console.log(evidence)
await Bun.write(E+'followup.json',JSON.stringify(evidence,null,1))
