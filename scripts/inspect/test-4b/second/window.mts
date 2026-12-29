// Shared timer contract. Fake scene, controlled end condition. Never a game result.
import {Session} from '../../../../src/quest/engine'
import {GAMES,EXAM_GAMES} from '../../../../src/quest/games'
import {beginPractice,resetAll,S,rec,record,introduceForm} from '../../../../src/quest/store'
import {ALL_WORDS} from '../../../../src/quest/words'
import {beginGame} from '../../../../src/quest/engage/bridge'
import {resetEngage} from '../../../../src/quest/engage/state'
import {writeFileSync} from 'node:fs'
const rows=[],words=ALL_WORDS.filter(w=>w.emoji).slice(0,4)
let seed=1973;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const g of [...GAMES,...EXAM_GAMES]){
 const r={id:g.id,exam:!!g.exam}
 for(const variant of ['exit','wait','auto','under','miss']){
 resetAll();resetEngage();S().basics=1
 const engine={session:null,setScene(){}}
 let t=0,prompt='',edits=0
 const results=[]
 beginGame(g.id,!!g.exam);beginPractice(g.id,false)
 for(const w of words){introduceForm(w);record(w.id,true,false,4)}
 const c=new Session(engine as any,{...g,make:()=>({} as any)},{hud(){},prompt(x){prompt=x?.say||'';edits++},finish(x){results.push([t,x.win,x.stars,x.coins])}},null,1,words)
 if(variant==='miss'){
 c.setPrompt({es:words[0].es,say:words[0].es})
 c.answer(false,0,0,words[0],false,4)
 for(let i=0;i<220;i++)if(c.correcting)c.advanceCorrection(.05)
 r[variant]=[edits,!!prompt,c.correcting,rec(words[0].id).wrong]
 continue
 }
 c.correct=c.progress=c.goal-1
 if(variant==='auto')c.answer(true,0,0,words[0],false,4)
 else{
 if(variant!=='under'){c.correct++;c.progress++}
 c.finish(true)
 }
 const decided=c.over&&c.endWin
 for(t=1;t<=40;t++){
 if(variant==='exit'&&t===6)engine.session=null
 engine.session?.tick(.05)
 }
 r[variant]={decided,results}
 }
 rows.push(r)
}
console.log(rows.length,rows.filter(r=>r.wait.decided&&r.wait.results.length===1&&r.exit.decided&&!r.exit.results.length).length)
console.log('miss cleared, correction ended',rows.filter(r=>!r.miss[1]&&!r.miss[2]).length)
writeFileSync('docs/test-evidence-4b/second/window.json',JSON.stringify(rows))
