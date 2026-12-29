// Learning boundaries from a synthetic card, real scheduler and scoring paths.
import {resetAll,beginPractice,record,introduceForm,rec,learnedCount,strongCount,canTravelOn,stationProgress,level,S,stageOf,byEar,metCount} from '../../../../src/quest/store'
import {ALL_WORDS,BY_ID,TWIN} from '../../../../src/quest/words'
import {stationWords,STATIONS} from '../../../../src/quest/stations'
import {Pack} from '../../../../src/quest/pack'
import {Session} from '../../../../src/quest/engine'
import {GAMES} from '../../../../src/quest/games'
import {PIECE_BY_ID} from '../../../../src/quest/armor'
import {lessonFor} from '../../../../src/quest/lesson'
import {E,setClock,resetEngage} from '../../../../src/quest/engage/state'
import {beginGame,onAnswer} from '../../../../src/quest/engage/bridge'
import {wx,derive} from '../../../../src/quest/engage/mastery'
import {setProgress} from '../../../../src/quest/engage/director'
import {writeFileSync} from 'node:fs'
import {learned} from '../../../../src/quest/srs'
let t=0,n=4242
Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const D=86400000,base=Date.UTC(2026,0,5,12)
setClock(()=>t);Date.now=()=>t
const clear=()=>{resetAll();resetEngage();t=base}
const flow=[],phrases=[],returns=[],map=[]
clear()
const w=ALL_WORDS.find(v=>v.emoji&&!TWIN[v.id])!,id=w.id
function snapshot(step){
 const c=rec(id),x=wx(id)
 flow.push({step,hour:(t-base)/36e5,box:c.box,dueHours:Math.round((c.due-t)/36e5),stage:stageOf(id),ear:byEar(id),right:c.right,wrong:c.wrong,learned:learned(c),strong:strongCount(),belt:PIECE_BY_ID.belt.goal.have(),peak:x.pk,current:derive(x),hit:x.c,miss:x.m,card:x.col||0,week:E().weekMastered.ids.length,points:Object.values(E().hist).reduce((a,b)=>a+b,0),album:setProgress(0).have})
}
snapshot('begin')
beginPractice('simon',false);introduceForm(w);onAnswer(id,true,{game:'simon',meet:true});snapshot('see')
const p=new Pack(6,[w],[w])
p.practice(w,true,4);snapshot('first listen and find')
function answer(game,ok,assisted=false,choices=4){
 if(!game.startsWith('examen'))introduceForm(w);beginGame(game,game.startsWith('examen'))
 record(id,ok,assisted,choices,true);onAnswer(id,ok,{game,assisted})
 snapshot(game+(assisted?' assisted':ok?' hit':' miss'))
}
beginPractice('simon',false);answer('simon',true,true);answer('simon',true);answer('simon',true);answer('simon',true);answer('simon',true)
t+=D;beginPractice('conecta',false);answer('conecta',true)
for(const d of [2,4,7,11,18,27,40]){
 t=base+d*D;beginPractice('carrera',false);introduceForm(w)
 answer('carrera',true)
}
for(let i=0;i<6;i++)answer('carrera',false)
t+=31*D;beginPractice('simon',false);snapshot('month off')
beginPractice('examen_a0',false);answer('examen_a0',true)
for(const st of STATIONS.keys()){
 if(!st||!stationWords(st).length)continue
 clear();S().route=st
 const a=stationWords(st),threshold=Math.ceil(.6*a.length)
 beginPractice('simon',false)
 const take=()=>[stationProgress(st).learned,learnedCount(),canTravelOn(st)]
 for(const v of a.slice(0,threshold-1))for(let i=0;i<2;i++)record(v.id,true,false,2)
 const before=take()
 for(let i=0;i<2;i++)record(a[threshold-1].id,true,false,2)
 map.push({st:st+1,threshold,before,after:take(),wins:Object.keys(S().stops||{}).length})
}
for(const d of [6,7,30])for(const game of [...GAMES.map(x=>x.id),...Array.from({length:40},(_,k)=>'camino-'+(k+1))]){
 clear();S().basics=1
 const a=ALL_WORDS.filter(w=>w.emoji&&w.es.length<16).slice(0,40)
 beginPractice('simon',false)
 for(const v of a){introduceForm(v);record(v.id,true,false,4);record(v.id,true,false,4)}
 t+=d*D
 const l=lessonFor(game,game.startsWith('camino')?{road:Number(game.split('-')[1])-1}:{})!,p=l.pack!
 const old=p.review.filter(v=>!p.fresh.includes(v))
 const waiting=old.filter(v=>rec(v.id).refresh==='waiting')
 const shown=waiting.filter(v=>l.items.includes(v))
 for(const v of old)p.practice(v,false,6)
 returns.push([game,d,old.length,waiting.length,shown.length,waiting.filter(v=>rec(v.id).wrong===1).length])
}
for(const level of [1,5,10])for(const old of [false,true])for(const action of ['hit','miss','hint']){
 clear();S().basics=1
 if(old)for(const v of ALL_WORDS.slice(0,1300))introduceForm(v)
 const g=GAMES.find(g=>g.id==='frases')!,p=lessonFor(g.id,{level})!.pack!
 if(!p.sentences.length){phrases.push({level,old,action,skipped:'no sentence'});continue}
 for(const v of p.fresh)introduceForm(v)
 for(const v of p.review)p.practice(v,true,6)
 beginGame(g.id,false)
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},{hud(){},prompt(){},finish(){}},null,level,p.targets,p)
 const {parts,line}=p.sentences[0]
 const snap=()=>({right:parts.map(v=>rec(v.id).right),seen:parts.map(v=>wx(v.id).e),line:S().lines?.length??0,phrase:wx(line.id).c,collected:Object.keys(E().words).filter(k=>E().words[k].col).length,unlisted:Object.keys(E().words).filter(k=>E().words[k].col&&!BY_ID[k]).length,album:STATIONS.reduce((a,_,i)=>a+setProgress(i).have,0)})
 const before=snap()
 c.assisted=action==='hint'
 c.answer(action!=='miss',0,0,line,false,new Set(parts.map(w=>w.es)).size)
 const after=snap()
 if(action==='hit')c.answer(true,0,0,line,false,parts.length)
 phrases.push({level,old,action,id:line.id,before,after,repeat:snap()})
}
console.log('Map',map.length,map.filter(r=>!r.before[2]&&r.after[2]&&!r.after[1]).length)
for(const d of [6,7,30])console.log(d,returns.filter(r=>r[1]===d&&r[3]&&r[5]).length)
console.log(phrases[0],phrases[3])
writeFileSync('docs/test-evidence-4b/second/journey.json',JSON.stringify({flow,map,returns,phrases}))
