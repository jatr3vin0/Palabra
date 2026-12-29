// Module diagnostics in a fresh Bun process. The scene stub deliberately isolates the common Session.
import {Session} from '../../../src/quest/engine'
import {GAMES,EXAM_GAMES} from '../../../src/quest/games'
import {lessonFor} from '../../../src/quest/lesson'
import {beginPractice,record,rec,resetAll,introduceForm,markSeen,lessonRoom,stageOf,flushMastery} from '../../../src/quest/store'
import {ALL_WORDS} from '../../../src/quest/words'
import {learned} from '../../../src/quest/srs'
import {E,resetEngage,setClock,flushEngage} from '../../../src/quest/engage/state'
import {setRng} from '../../../src/quest/engage/rewards'
import {visit} from '../../../src/quest/engage/daily'
import {beginGame,onAnswer,finishGame} from '../../../src/quest/engage/bridge'
import exams from '../../../src/quest/data/exams.json'
import {writeFileSync} from 'node:fs'
const day=86400000,t0=Date.UTC(2026,5,1,12)
let t=t0,seed=4701
Date.now=()=>t
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
setClock(()=>t)
const w=ALL_WORDS.find(w=>w.emoji)!,id=w.id
const sample=()=>{const c=rec(id);return [c.right,c.wrong,c.box,learned(c),stageOf(id),c.refresh||'-',c.recovering||0,lessonRoom()]}
const histories={}
for(const [name,line] of Object.entries({beginner:'?++',struggling:'---+-',successful:'++D+',guesser:'--+--+--+',absent:'++D+W+M+',advanced:'++D+D+DDD+DDDDDD+DDDDDD+-+++',same:'++D=',easy:'++De',road:'rr',spacing:'++b+a+',assisted:'++D?'})){
 resetAll();t=t0;beginPractice('simon',false);introduceForm(w)
 const rows=[sample()]
 for(const op of line){
 if(op==='D'||op==='W'){t+=(op==='D'?1:21)*day;beginPractice('bandejas',false)}
 else if(op==='M')markSeen(id)
 else if(op==='b')t+=479999
 else if(op==='a')t++
 else {
 if(op==='r')beginPractice('path',true)
 if(op==='=')beginPractice('simon',false)
 record(id,op!=='-',op==='?',op==='e'?2:4)
 }
 rows.push(sample())
 }
 histories[name]={line,rows}
}
const dates=[]
for(const gap of [0,1,2,3,8]){
 resetEngage();const rows=[]
 for(const offset of [0,gap,0,gap,0,gap,0,gap,0,gap,0,gap]){
 const d=visit(t0+offset*day);rows.push([offset,d?.coins||0,E().days,E().chestsOpened])
 }
 dates.push({gap,rows})
}
const grants=[]
for(const roll of [.59,.6,.849,.85,.90,.949,.95]){
 resetEngage();setRng(()=>roll)
 E().days=6;E().lastDay='2026-05-31'
 const d=visit(t0)!;grants.push([roll,d.coins,d.chest.map(g=>g.type),E().chestsOpened])
}
setRng(Math.random)
const games=[],roads=[]
for(const g of GAMES){
 const samples=[]
 for(const level of [1,5,10]){
 resetAll();resetEngage();t=t0
 const p=lessonFor(g.id,{level})!.pack!
 const target=p.targets[0]
 const dealt=p.deal(4,[],p.room)
 samples.push([level,p.fresh.length,p.targets.length,dealt.length,new Set(dealt.map(w=>w.id)).size,!!target])
 }
 games.push([g.id,g.mechanic,g.action,samples])
}
for(let road=0;road<40;road++){
 resetAll()
 const p=lessonFor('path'+road,{road})!.pack!
 roads.push([road,p.room,p.fresh.length,p.words.length])
}
const tests=[]
for(const g of [...GAMES,...EXAM_GAMES]){
 resetAll();resetEngage();t=t0
 beginPractice(g.id,false);beginGame(g.id,!!g.exam)
 const result:any[]=[]
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},{hud(){},prompt(){},finish(r){result.push(r)}})
 if(!g.exam){
 c.useHint();c.answer(true,0,0,w);const a=rec(id).right
 c.answer(true,0,0,w);tests.push([g.id,c.hintOn,a,rec(id).right])
 }else{
 for(let i=0;i<c.goal;i++)c.answer(true,0,0,w)
 const early=c.over;c.tick(1)
 tests.push([g.id,c.goal,early,result[0]?.win])
 }
}
const camp=[]
for(const quit of [false,true]){
 resetAll();resetEngage();beginGame('simon',false)
 E().miles=89;onAnswer(id,true,{game:'simon'})
 if(quit)beginGame('simon',false)
 const summary=finishGame({game:'simon',level:1,win:false,stars:0,score:0}).summary
 camp.push({quit,miles:E().miles,awards:summary.rewards.map(g=>g.type),pending:E().pendingChests||[]})
}
const items=Object.entries(exams).map(([name,ex])=>{
 const odds=ex.items.map((i:any)=>{const opts=i.options||i.choices,ans=i.type==='reading-item'?i.answer:i.es;return opts.filter(s=>s===ans).length/opts.length})
 return [name,ex.pass,odds.length,odds.filter(x=>!x).length,odds.reduce((a,b)=>a+b,0)]
})
flushMastery();flushEngage()
writeFileSync('docs/test-evidence-4b/matrix.json',JSON.stringify({histories,dates,grants,games,roads,tests,camp,items}))
console.log(games.length,roads.length,tests.slice(-6),camp,items)
