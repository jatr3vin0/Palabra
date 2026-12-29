// Reward identifier audit. These are deliberately forced drops.
// Candidate IDs include entries that may be filtered out by language, recording or room.
import {ALL_WORDS,PHRASES,BY_ID,sentenceOf} from '../../../../src/quest/words'
import {resetAll,S,introduceForm,record} from '../../../../src/quest/store'
import {resetEngage,E,setClock} from '../../../../src/quest/engage/state'
import {beginGame,finishGame,onAnswer} from '../../../../src/quest/engage/bridge'
import {collect,setRng,maybeDrop} from '../../../../src/quest/engage/rewards'
import {lessonFor} from '../../../../src/quest/lesson'
import {stationWords,STATIONS} from '../../../../src/quest/stations'
import {writeFileSync} from 'node:fs'
const t=Date.UTC(2026,1,10,11);Date.now=()=>t;setClock(()=>t)
let n=7019;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const stations=new Set(STATIONS.flatMap((_,i)=>stationWords(i).map(w=>w.id)))
const phrases=new Set([...PHRASES.map(w=>w.id),...ALL_WORDS.filter(w=>sentenceOf(w.id)&&sentenceOf(w.id)!.es.length<=38).map(w=>'ph-'+w.id)])
const check=(ids:Set<string>)=>{
 resetAll();resetEngage();setRng(()=>0.1)
 let drops=0,inBook=0,listed=0
 for(const id of ids){
 const g=maybeDrop(id)
 if(g?.type!=='card'||g.id!==id)continue
 drops++
 if(BY_ID[id])inBook++
 if(stations.has(id))listed++
 }
 return {size:ids.size,drops,inBook,listed}
}
const boundary=[]
for(const trial of ['unlisted','normal','miss','hint']){
 resetAll();resetEngage();S().route=3
 const ids=[...stations]
 for(const id of ids.slice(0,99))collect(id,'fixture')
 beginGame('frases',false)
 const p=lessonFor('frases')!.pack!
 const line=p.sentences[0].line.id,id=trial==='normal'?ids[99]:line
 E().goldenUntil=0
 onAnswer(id,trial!=='miss',{game:'frases',assisted:trial==='hint'})
 finishGame({game:'frases',level:1,win:false,score:0,stars:0})
 const cols=Object.keys(E().words).filter(id=>E().words[id].col)
 boundary.push({trial,id,first:E().firstDone||0,total:cols.length,listed:cols.filter(k=>stations.has(k)).length,titles:E().titles})
}
const all=check(new Set(ALL_WORDS.map(w=>w.id))),candidates=check(phrases)
const data={all,candidates,boundary}
console.log(data)
writeFileSync('docs/test-evidence-4b/second/catalog.json',JSON.stringify(data))
