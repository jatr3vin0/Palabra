import * as st from '../../../src/quest/store'
import {ALL_WORDS as W,SPELLED,PHRASES} from '../../../src/quest/words'
import {pieces} from '../../../src/quest/gloss'
import {Pack} from '../../../src/quest/pack'
import {lessonFor} from '../../../src/quest/lesson'
import {shuffle} from '../../../src/quest/draw'
import exams from '../../../src/quest/data/exams.json'
import {readFileSync} from 'node:fs'
const E='docs/test-evidence-1/'
let seed=191
Date.now=()=>Date.UTC(2026,1,2,12)
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
const out:any={}
for(const [name,e] of Object.entries(exams)){
 let hits=0,top=0,pass=0,ordered=0
 for(let i=0;i<1000;i++){
 let n=0
 for(const it of e.items){
 const opts=it.choices??it.options,key=it.es??it.answer
 n+=+(shuffle(opts)[0]===key)
 if(!i)ordered+=+opts.includes(key)
 }
 top=Math.max(top,n);hits+=n;pass+=+(n>=e.pass)
 }
 out[name]={alwaysFirst:hits/1000,best:top,totalThreshold:pass,memorizedCorrectStringsInSequence:ordered}
}
const t=readFileSync(E+'train-conflicts.tsv','utf8').trim().split('\n').slice(1)
const checks=[]
for(const row of t){
 const [i,es,k]=row.split('\t')
 const w=SPELLED.get(k)!
 const parts=es.toLowerCase().replace(/[^\p{L}\s]/gu,'').split(' ').map(t=>SPELLED.get(t)!)
 const line={...w,es,id:'ph-probe'}
 const stats=[]
 for(const mode of ['none','miss','hint','clean','again']){
 st.resetAll();st.beginPractice('frases',false)
 const pack=new Pack(16,parts,parts,[{line,parts}])
 for(const p of parts){st.introduceForm(p);pack.practice(p,true,6)}
 if(mode!=='none'){
 pack.sentence(es,mode!=='miss',mode==='hint',new Set(es.split(' ')).size)
 if(mode==='again')pack.sentence(es,true,false,6)
 }
 stats.push(st.rec(w.id).right)
 }
 checks.push([es,k,w.id,w.en,...stats,pieces(es).map(p=>p.es+'='+p.en).join(' / ')])
}
await Bun.write(E+'credit.tsv',['line\ttoken\tID\tgloss\tnoSentence\tmiss\thint\tclean\trepeat\tpieces',...checks.map(r=>r.join('\t'))].join('\n')+'\n')
for(const n of [4,6,8,12,16]){
 const scores=[]
 for(const avoid of [false,true]){
 let points=0
 for(let j=0;j<3000;j++){
 const line=shuffle(Array.from({length:n},(_,i)=>i)), seats=shuffle(line.slice(0,6))
 for(const [i,w] of line.entries()){
 const candidates=avoid?seats.filter(k=>!line.slice(0,i).includes(k)):seats
 points+=+(shuffle(candidates)[0]===w)
 const rest=line.slice(i+1),refill=rest.find(t=>!seats.includes(t))??line.find(t=>!seats.includes(t))
 if(refill!=null)seats[seats.indexOf(w)]=refill
 }
 }
 scores.push(points/3000)
 }
 out['recap'+n]={random:scores[0],excludePreviouslySolved:scores[1],lastChoiceForced:true}
}
const words=W.filter(w=>w.emoji).slice(0,6)
for(const n of [1,6]){
 st.resetAll();st.beginPractice('simon',false)
 for(const w of words)st.introduceForm(w)
 const w=words[0],pack=new Pack(6,words,[])
 pack.practice(w,true,n)
 out['review'+n]=st.rec(w.id)
}
for(const n of [3,4]){
 st.resetAll();st.beginPractice('examen_a1',false);st.record('moneda',true,false,n)
 out['exam'+n]=st.rec('moneda')
}
for(const mode of ['empty','learned']){
 st.resetAll()
 if(mode==='learned')for(const w of W)st.introduceForm(w)
 const p=lessonFor('frases',{level:10})!.pack!
 out[mode]=p.sentences.map(s=>({sentence:s.line.es,words:s.parts.map(w=>[w.id,w.st])}))
}
await Bun.write(E+'leakage.json',JSON.stringify(out,null,1))
