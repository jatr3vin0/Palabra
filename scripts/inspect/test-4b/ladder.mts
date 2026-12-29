// Produce every starting history by playing its events through the director.
import {GAMES,EXAM_GAMES} from '../../../src/quest/games'
import {resetEngage,E,flushEngage,setClock} from '../../../src/quest/engage/state'
import {beginGame,onAnswer} from '../../../src/quest/engage/bridge'
import {ALL_WORDS} from '../../../src/quest/words'
import {writeFileSync} from 'node:fs'
const id=ALL_WORDS[0].id
let t=Date.UTC(2026,5,1,12)
setClock(()=>t)
const rows=[]
const targets=[...GAMES,...EXAM_GAMES].map(g=>g.id).concat(Array.from({length:40},(_,i)=>'camino-'+(i+1)))
const day=86400000
for(const game of targets)for(const kind of ['known','mastered','golden'])for(const action of ['miss','hit','hint']){
 resetEngage();t=Date.UTC(2026,5,1,12)
 const [a,b,c]=['simon','conecta','parejas','piedras'].filter(x=>x!==game)
 function event(name,ok=true,assisted=false){
 beginGame(name,name.startsWith('examen_'))
 onAnswer(id,ok,{game:name,assisted})
 t+=60000
 }
 event(a);event(a);event(a);event(kind==='known'?a:b)
 if(kind!=='known'){t+=7*day;event(b)}
 if(kind==='golden'){event(c);event(c,false);event(c,false)}
 const before=structuredClone(E().words[id])
 const points=()=>Object.values(E().hist).reduce((a,b)=>a+b,0)
 const base=points()
 event(game,action!=='miss',action==='hint')
 const after=E().words[id]
 rows.push([game,kind,action,before.pk,after.pk,points()-base])
}
flushEngage()
writeFileSync('docs/test-evidence-4b/ladder.json',JSON.stringify(rows))
console.log(rows.slice(0,9),rows.filter(x=>x[2]==='miss'&&x[3]<x[4]).length)
