// Shared dealer, without game-specific reshuffling. Not a visual or level completion test.
import {Session} from '../../../src/quest/engine'
import {lessonFor} from '../../../src/quest/lesson'
import {GAMES} from '../../../src/quest/games'
import {record,resetAll,introduceForm,rec} from '../../../src/quest/store'
import {ALL_WORDS} from '../../../src/quest/words'
import {beginGame} from '../../../src/quest/engage/bridge'
import {resetEngage} from '../../../src/quest/engage/state'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let seed=5201
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const rows=[],channels=[]
const hooks={hud(){},prompt(){},finish(){}}
for(const g of GAMES)for(const level of [1,5,10]){
 resetAll();resetEngage()
 const pack=lessonFor(g.id,{level})!.pack!
 for(const w of pack.words){introduceForm(w);pack.practice(w,true,4)}
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},hooks,null,level,pack.targets,pack)
 const n=Math.min(4,pack.targets.length,g.id==='bandejas'?3:4)
 const bins=Array(n).fill(0)
 let previous=0,same=0,random=0
 for(let i=0;i<240;i++){
 const r=c.round(n,{speak:false}),guess=Math.floor(Math.random()*n)
 assert.equal(r.options.length,n)
 assert.equal(r.options.filter(w=>w===r.target).length,1)
 const j=r.options.indexOf(r.target)
 bins[j]++;same+=Number(previous===j);random+=Number(guess===j);previous=j
 pack.answer(r.target,true)
 }
 rows.push([g.id,level,bins,same,random])
}
for(const game of ['bandejas','simon','conecta'])for(let level=1;level<=10;level++)for(const known of [0,50])for(const hint of [true,false]){
 resetAll();resetEngage()
 for(const w of ALL_WORDS.slice(0,known))record(w.id,true,false,4)
 const pack=lessonFor(game,{level})!.pack!
 for(const w of pack.words){introduceForm(w);pack.practice(w,true,4)}
 beginGame(game,false)
 const g=GAMES.find(g=>g.id===game)!
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},hooks,null,level,pack.targets,pack)
 const n=game==='bandejas'?(level<3?3:level<6?4:5):4
 const r=c.round(Math.min(n,pack.targets.length),{speak:false})
 if(hint)c.useHint()
 const deltas=[]
 for(const w of r.options.slice(0,3)){
 const a=rec(w.id).right
 c.answer(true,0,0,w)
 deltas.push([pack.fresh.includes(w),rec(w.id).right-a])
 }
 channels.push([game,level,known,hint,deltas])
}
writeFileSync('docs/test-evidence-4b/boards.json',JSON.stringify({rows,channels}))
console.log(rows.length,channels.length)
