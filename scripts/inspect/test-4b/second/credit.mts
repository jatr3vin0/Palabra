// Diagnostic scoring pipeline. No drawn scenes or victories.
import {Session} from '../../../../src/quest/engine'
import {Pack} from '../../../../src/quest/pack'
import {GAMES,EXAM_GAMES} from '../../../../src/quest/games'
import {ALL_WORDS,TWIN} from '../../../../src/quest/words'
import {record,beginPractice,rec,resetAll,introduceForm,learnedCount,S,stationProgress,canTravelOn} from '../../../../src/quest/store'
import {linkPath,pathId} from '../../../../src/quest/paths/link'
import {beginGame,finishGame} from '../../../../src/quest/engage/bridge'
import {resetEngage,E,setClock} from '../../../../src/quest/engage/state'
import {visit,weekLearned} from '../../../../src/quest/engage/daily'
import {use,countAtLeast} from '../../../../src/quest/engage/mastery'
import {PIECE_BY_ID} from '../../../../src/quest/armor'
import {writeFileSync} from 'node:fs'
const rows=[],batches=[]
const base=Date.UTC(2026,0,5,12),day=86400000
let t=base,rng=4903
Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
setClock(()=>t);Date.now=()=>t
const bank=ALL_WORDS.filter(w=>w.emoji&&!TWIN[w.id]).slice(0,50)
const hooks={hud(){},prompt(){},finish(){}}
function init(){resetAll();resetEngage();t=base;visit(t);S().basics=1}
function before(w,id,h){
 const [a,b,c]=['simon','conecta','parejas','piedras'].filter(x=>x!==id)
 for(const g of [a,a,a,h==='known'?a:b])use(w.id,true,g,t)
 if(h!=='known'){use(w.id,true,b,t+day*7)}
 if(h==='golden'){use(w.id,true,c,t+day*7);use(w.id,false,c,t+day*7);use(w.id,false,c,t+day*7)}
}
const pts=()=>Object.values(E().hist).reduce((a,b)=>a+b,0)
const all=[...GAMES,...EXAM_GAMES,...Array.from({length:40},(_,k)=>({id:pathId(k),k}))]
for(const g of all)for(const h of ['known','mastered','golden'])for(const move of ['hit','miss','hint','retryHit','neutralHit']){
 init()
 const road='k' in g,exam=!!g.exam
 const w=bank[0],review=!exam&&move!=='neutralHit'
 before(w,g.id,h);if(h!=='known')t+=7*day
 beginPractice(g.id,road);beginGame(g.id,exam)
 let p=new Pack(8,bank.slice(0,8),[])
 if(review){
  for(const v of p.words)introduceForm(v)
  t+=60001 // an independent check, outside the just-modelled window
  for(const v of p.words)p.practice(v,true,4)
 }
 if(move==='retryHit')p=p.again()
 const read=()=>[rec(w.id).right,rec(w.id).wrong,E().words[w.id].pk,E().words[w.id].c,pts(),E().milesTotal]
 const a=read()
 if(road){
 const host=linkPath(g.k,[],()=>{},null as any,p).config.host
 host.report(w.id,move!=='miss',move==='hint')
 }else{
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},hooks,null,1,p.targets,exam?undefined:p)
 if(move==='hint')c.assisted=true
 c.answer(move!=='miss',0,0,w,false,4)
 }
 rows.push([g.id,h,move,...read().map((v,i)=>v-a[i])])
}
for(const h of ['known','mastered','golden'])for(const move of ['hit','miss','hint','neutralHit'])for(const size of [1,10,50]){
 init();const game='carrera',words=bank.slice(0,size)
 for(const w of words)before(w,game,h)
 if(h!=='known'){t+=7*day;visit(t)}
 const read=()=>({peak3:countAtLeast(3),peak4:countAtLeast(4),peak5:countAtLeast(5),week:weekLearned(),pts:pts(),miles:E().milesTotal,learned:learnedCount(),belt:PIECE_BY_ID.belt.goal.have(),stars:Object.keys(S().stars).length,titles:[...E().titles],exams:S().exams??[],travel:canTravelOn(0),station:stationProgress(0).learned})
 const start=read();let summaryLearned=0
 for(let j=0;j<size;j++){
 beginPractice(game,false);beginGame(game,false)
 const group=words.slice(j,j+1),p=new Pack(8,group,[])
 const c=new Session({setScene(){}} as any,{...GAMES.find(g=>g.id===game)!,make:()=>({} as any)},hooks,null,1,p.targets,p)
 for(const w of group){introduceForm(w);if(move!=='neutralHit')p.practice(w,true,4)}
 for(const w of group){
 c.assisted=move==='hint'
 c.answer(move!=='miss',0,0,w,false,4)
 }
 const r=finishGame({game,win:false,level:1,stars:0,score:0})
 summaryLearned+=r.summary.learned
 }
 const end=read();t+=day
 batches.push({h,move,size,start,end,summaryLearned,nextCoins:visit(t)?.coins})
}
for(const h of ['known','mastered','golden'])for(const move of ['hit','miss','hint','retryHit','neutralHit']){
 const r=rows.filter(x=>x[1]===h&&x[2]===move)
 console.log(h,move,r.filter(x=>x[5]>0).length,'ladder increases',r.filter(x=>x[6]>0).length,'hits',r.filter(x=>x[4]>0).length,'misses')
}
console.log(batches.find(b=>b.h==='known'&&b.size===50&&b.move==='miss'))
writeFileSync('docs/test-evidence-4b/second/credit.json',JSON.stringify({fields:'id history move rightDelta wrongDelta peakDelta acceptedHitDelta ptsDelta milesDelta',rows,batches}))
