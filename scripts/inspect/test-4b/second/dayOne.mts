// No edits to either ledger. Model the first four three-customer trays,
// then one level-one circuit board. Never claim this is a real journey.
// Direct answers isolate credit. Scheduled recap always succeeds.
import {Session} from '../../../../src/quest/engine'
import {GAMES} from '../../../../src/quest/games'
import {lessonFor,BASICS,words} from '../../../../src/quest/lesson'
import {resetAll,introduceForm,rec,beginPractice,learnedCount} from '../../../../src/quest/store'
import {resetEngage,E,setClock} from '../../../../src/quest/engage/state'
import {seen,wx} from '../../../../src/quest/engage/mastery'
import {beginGame,onAnswer} from '../../../../src/quest/engage/bridge'
import {writeFileSync} from 'node:fs'
const hooks={hud(){},prompt(){},finish(){}}
let t=Date.UTC(2026,0,5,12)
Date.now=()=>t;setClock(()=>t)
function start(id){
 const p=lessonFor(id,{level:1})!.pack!
 for(const w of p.fresh){introduceForm(w);seen(w.id)}
 for(const w of p.review)p.practice(w,true,Math.min(6,p.words.length))
 beginGame(id,false)
 return new Session({setScene(){}} as any,{...GAMES.find(g=>g.id===id)!,make:()=>({} as any)},hooks,null,1,p.targets,p)
}
const rows=[]
for(const basics of [false,true])for(const cue of [false,true])for(let seed=311;seed<=410;seed++)for(const miss of [false,true]){
 resetAll();resetEngage();beginPractice('bandejas',false)
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 if(basics)for(const w of words(BASICS.join(', '))){introduceForm(w);seen(w.id)}
 const a=start('bandejas')
 const daily=()=>Object.values(E().words).filter(x=>x.pk>=3).length
 const ledger=w=>{const x=wx(w.id),s=rec(w.id);return [x.c,x.m,x.g.length,x.pk,s.box,s.right,s.wrong]}
 const calls=[]
 for(let j=0;j<4;j++){
 const board=a.round(3,{speak:false})
 if(cue&&j===0)a.useHint()
 for(const w of [board.target,...board.options.filter(w=>w!==board.target)]){
 calls.push(w);a.answer(true,0,0,w);t+=2500
 }
 }
 const counts=[...new Set(calls.map(w=>w.id))].map(id=>wx(id).c)
 const before=daily(),b=start('conecta'),round=b.round(3,{speak:false})
 const w=round.target,old=ledger(w)
 b.answer(!miss,0,0,w,false,3)
 rows.push([Number(basics),Number(cue),seed,Number(miss),counts.length,Math.max(...counts),counts.filter(c=>c>=4).length,old,ledger(w),daily()-before,learnedCount()])
}
for(const basics of [0,1])for(const cue of [0,1])for(const miss of [0,1]){
 const a=rows.filter(r=>r[0]===basics&&r[1]===cue&&r[3]===miss)
 console.log(basics,cue,miss,a.filter(r=>r[6]>0).length,a.filter(r=>r[7][0]>=4).length,a.filter(r=>r[9]).length)
}
writeFileSync('docs/test-evidence-4b/second/dayOne.json',JSON.stringify({fields:'basics cue seed miss unique max group4 before after newKnown learned',word:'accepted misses activities peak box right wrong',rows}))
