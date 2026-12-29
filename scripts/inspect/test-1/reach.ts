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
const train=new Set([...lines.values()].flat())
const rows=W.filter(w=>!w.emoji).map(w=>[w.id,w.es,+controls.has(w.id),+train.has(w.id),+exams.has(w.id)])
console.log(rows.length,lines.size,rows.filter(a=>a.slice(2).every(v=>!v)).length)
put('docs/test-evidence-1/routes.tsv',['id\tes\tcontrol\ttrainCandidate\texamKey',...rows.map(x=>x.join('\t'))].join('\n')+'\n')
st.resetAll()
for(const w of W)st.introduceForm(w)
const counts=new Map(),history=[]
for(let i=0;i<240;i++){
 const p=lessonFor('frases',{level:10})!.pack!
 history.push(p.sentences.map(s=>s.line.es))
 for(const {line} of p.sentences){st.builtLine(line.es);counts.set(line.es,1+(counts.get(line.es)||0))}
}
const out={candidateUpperBound:lines.size,seen:counts.size,attempts:history.flat().length,max:Math.max(...counts.values()),history,unseen:[...lines.keys()].filter(x=>!counts.has(x))}
put('docs/test-evidence-1/rotation.json',JSON.stringify(out,null,1))
console.log(out.seen,out.attempts,out.max)
