import {ALL_WORDS as W,PHRASES,SPELLED,sentenceOf} from '../../../src/quest/words'
import {lessonFor,HOW,howWords,roadPlan,orderWords} from '../../../src/quest/lesson'
import * as st from '../../../src/quest/store'
import {clash} from '../../../src/quest/clash'
import {writeFileSync as put} from 'node:fs'
import ex from '../../../src/quest/data/exams.json'
import man from '../../../public/voice-clips/manifest.json'
const cl=new Set(Object.values(man.clips).flatMap(d=>Object.keys(d)))
const controls=new Set([...Object.keys(HOW).flatMap(howWords),...Array.from({length:41},(_,i)=>orderWords(roadPlan(i).orders.join(', '))).flat()].map(w=>w.id))
const exams=new Set(Object.values(ex).flatMap(e=>e.items.map(x=>SPELLED.get(x.es)?.id)))
const lines=new Map<string,string[]>()
for(const p of [...PHRASES,...W.map(w=>sentenceOf(w.id)).filter(x=>x&&x.es.length<=38)]){
 if(!cl.has(p.es))continue
 const names=p.es.toLowerCase().replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/)
 if(names.length<3||names.length>6)continue
 const parts=names.map(t=>SPELLED.get(t))
 if(parts.some((w,i)=>!w||w.es.toLowerCase()!==names[i]||w.es.length>22||!cl.has(w.es)))continue
 const distinct=Array.from(new Set(parts))
 if(distinct.some((w,i)=>distinct.slice(0,i).some(t=>t.id===w.id||clash(t,w))))continue
 lines.set(p.es,distinct.map(w=>w.id))
}
const candidateUpperBound=lines.size
const dates=/^(el |la )?(lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hoy|ayer|mañana|calendario|fecha|semana|mes|día|año|reloj|hora|minuto|segundo)$/
for(const [es,ids] of lines)if(ids.filter(k=>dates.test(W.find(t=>t.id===k)?.es??"")).length>1)lines.delete(es)
const train=new Set([...lines.values()].flat())
const rows=W.filter(w=>!w.emoji).map(w=>[w.id,w.es,+controls.has(w.id),+train.has(w.id),+exams.has(w.id)])
console.log(rows.length,lines.size,rows.filter(a=>a.slice(2).every(v=>!v)).length)
put('docs/test-evidence-1/routes.tsv',['id\tes\tcontrol\ttrainCandidate\texamKey',...rows.map(x=>x.join('\t'))].join('\n')+'\n')
st.resetAll()
for(const w of W)st.introduceForm(w)
const counts=new Map(),history=[],states=new Map(),cycles=[]
const actual=new Map()

for(let i=0;i<240;i++){
 const key=JSON.stringify(st.S().lines||[])
 if(states.has(key))cycles.push([states.get(key),i])
 else states.set(key,i)
 const p=lessonFor('frases',{level:10})!.pack!
 history.push(p.sentences.map(s=>s.line.es))
 for(const {line} of p.sentences){actual.set(line.es,line.emoji);st.builtLine(line.es);counts.set(line.es,1+(counts.get(line.es)||0))}
}
const out={candidateUpperBound,eligible:lines.size,cycle:cycles[0]??null,seen:counts.size,attempts:history.flat().length,max:Math.max(...counts.values()),history,unseen:[...lines.keys()].filter(x=>!counts.has(x))}
put('docs/test-evidence-1/rotation.json',JSON.stringify(out,null,1))
console.log(out.seen,out.attempts,out.max)

console.log(out.cycle,lines.size)
const trainRows=[]
for(const [es,ids] of lines){
 const parts=ids.map(k=>W.find(w=>w.id===k))
 trainRows.push([es,ids.join('/'),counts.get(es)||0,actual.get(es)??'',parts.map(w=>w?.es+'='+w?.en).join(' / ')].join('\t'))
}
put('docs/test-evidence-1/train.tsv',['line\tIDs\tappearances\tobservedArt\twords',...trainRows].join('\n')+'\n')
// Counterfactual scheduling control, in-memory test save only. All forms remain met.
const unique:string[]=[],counts2=new Map(),forced=[]
for(let i=0;i<240;i++){
 st.S().lines=unique.slice()
 const p=lessonFor('frases',{level:10})!.pack!
 for(const {line} of p.sentences){
  const j=unique.indexOf(line.es)
  if(j!==-1)unique.splice(j,1)
  unique.push(line.es)
  counts2.set(line.es,1+(counts2.get(line.es)??0))
 }
}
for(const es of out.unseen){
 st.S().lines=[...lines.keys()].filter(s=>s!==es)
 const p=lessonFor('frases',{level:10})!.pack!
 if(p.sentences[0]?.line.es===es)forced.push(es)
}
console.log('control',unique.length,'forced',forced.length)
put('docs/test-evidence-1/history.json',JSON.stringify({extendedHistory:unique.length,attempts:[...counts2.values()].reduce((a,b)=>a+b,0),max:Math.max(...counts2.values()),forcedFirst:forced.length,notFirst:out.unseen.filter(x=>!forced.includes(x))},null,1))
