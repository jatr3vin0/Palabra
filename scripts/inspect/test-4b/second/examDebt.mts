// A failed, premature placement attempt followed by ordinary lesson draws.
// The scene receives blind board clicks. No answer data guides those clicks.
import {Session} from '../../../../src/quest/engine'
import {EXAM_GAMES} from '../../../../src/quest/games'
import {lessonFor} from '../../../../src/quest/lesson'
import {resetAll,beginPractice,lessonRoom,learnedCount,introduceForm,introduced,rec,record,S} from '../../../../src/quest/store'
import {ALL_WORDS} from '../../../../src/quest/words'
import {stationWords} from '../../../../src/quest/stations'
import {struggling} from '../../../../src/quest/srs'
import {resetEngage,E,setClock} from '../../../../src/quest/engage/state'
import {beginGame} from '../../../../src/quest/engage/bridge'
import {writeFileSync} from 'node:fs'
let t
Date.now=()=>t;setClock(()=>t)
const D=86400000,rows=[]
for(const seed of [345,851,1837])for(const g of EXAM_GAMES)for(const scenario of ['control','three','first','random']){
 resetAll();resetEngage()
 t=Date.UTC(2026,0,5,11)
 S().route=2;S().basics=1
 let n=seed
 Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 beginPractice('simon',false)
 for(const w of [...stationWords(0),...stationWords(1)].slice(0,16)){
 introduceForm(w);record(w.id,true,false,4,true);record(w.id,true,false,4,true)
 }
 let win,attempts=0,correct=0
 if(scenario!=='control'){
 lessonFor(g.id);beginGame(g.id,true)
 const c=new Session({setScene(){}} as any,g,{hud(){},prompt(){},finish(r){win=r.win}})
 for(let i=0;i<(scenario==='three'?3:140)&&win===undefined;i++){
 if(c.scene.dbg().report)break
 const k=scenario==='random'?Math.floor(Math.random()*3):0
 c.scene.down({x:320,y:610+k*103})
 for(let step=0;step<600&&win===undefined;step++){
 c.tick(1/30);c.scene.update(1/30)
 if(c.scene.dbg().i>i)break
 }
 }
 attempts=c.correct+c.wrong;correct=c.correct
 }
 const debt=ALL_WORDS.filter(v=>!introduced(v)&&rec(v.id).right+rec(v.id).wrong>0)
 const ids=new Set(debt.map(w=>w.id))
 const newAtStart=lessonRoom(),stuck=struggling(debt.map(v=>rec(v.id)))
 const draws=[]
 for(let i=0;i<42;i++){
 t=Date.UTC(2026,0,5,11)+Math.floor(i/2)*D+(i%2)*3600e3
 const p=lessonFor(i%2?'bandejas':'simon')!.pack!
 draws.push([p.fresh.length,p.words.length,p.review.filter(v=>ids.has(v.id)&&!introduced(v)&&!p.fresh.includes(v)).length,p.review.filter(v=>ids.has(v.id)).length])
 for(const w of p.fresh)introduceForm(w)
 for(const w of p.words){
 const ok=!ids.has(w.id)||rec(w.id).wrong>=4
 p.practice(w,ok,Math.min(6,p.words.length))
 if(!ok)p.practice(w,true,Math.min(6,p.words.length))
 if(!p.answer(w,ok))record(w.id,ok,false,4)
 }
 }
 rows.push({seed,id:g.id,scenario,attempts,correct,win,unintroduced:ids.size,future:debt.filter(w=>w.st>3).length,stuck,newAtStart,first:draws[0],firstNew:draws.findIndex(a=>a[0]>0),untaught:draws.reduce((a,d)=>a+d[2],0),new:draws.reduce((a,d)=>a+d[0],0),first6:draws.slice(0,6)})
}
for(const r of rows.filter(r=>r.seed===345&&['first','control'].includes(r.scenario)))console.log(r.id,r.scenario,r.attempts,r.unintroduced,r.future,r.stuck,r.first.join(),r.firstNew,r.untaught)
writeFileSync('docs/test-evidence-4b/second/examDebt.json',JSON.stringify(rows))
