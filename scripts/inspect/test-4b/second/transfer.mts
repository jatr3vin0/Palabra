// For a word in today's ordinary game, compare the first session with a
// later review. Select today and visitor targets explicitly to remove odds.
import {Session} from '../../../../src/quest/engine'
import {Pack} from '../../../../src/quest/pack'
import {GAMES} from '../../../../src/quest/games'
import {ALL_WORDS,TWIN} from '../../../../src/quest/words'
import {beginPractice,rec,resetAll,introduceForm,learnedCount,S} from '../../../../src/quest/store'
import {linkPath,pathId} from '../../../../src/quest/paths/link'
import {beginGame,onAnswer} from '../../../../src/quest/engage/bridge'
import {resetEngage,E,setClock,dayKey} from '../../../../src/quest/engage/state'
import {wx} from '../../../../src/quest/engage/mastery'
import {writeFileSync} from 'node:fs'
const rows=[],journeys=[]
const base=Date.UTC(2026,0,5,12),D=86400000
let t=base,n=5179
Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
setClock(()=>t);Date.now=()=>t
const bank=ALL_WORDS.filter(w=>w.emoji&&!TWIN[w.id]).slice(0,8)
const [w]=bank,hooks={hud(){},prompt(){},finish(){}}
function init(){resetAll();resetEngage();t=base;S().basics=1;S().route=1}
const activities=[...GAMES,...Array.from({length:40},(_,k)=>({id:pathId(k),k}))]
function score(g,p,right,assist=false){
 if('k' in g)linkPath(g.k,[],()=>{},null as any,p).config.host.report(w.id,right,assist)
 else{
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},hooks,null,1,p.targets,p)
 c.assisted=assist;c.answer(right,0,0,w,false,4)
 }
}
function observe(){
 const c=rec(w.id),x=wx(w.id),e=E()
 return [c.right,c.wrong,c.box,learnedCount(),x.c,x.m,x.g.length,x.pk,e.milesTotal,Number(e.wod.got),Number(x.col||0),Number(!!e.visitor),e.wodWeek.days.length,Object.values(e.hist).reduce((a,b)=>a+b,0)]
}
for(const g of activities)for(const mode of ['new','review','assisted','miss','noRecap']){
 init();beginPractice(g.id,'k' in g)
 const fresh=mode==='new'?bank:[]
 const p=new Pack(8,bank,fresh)
 for(const v of bank)introduceForm(v)
 if(mode==='review')t+=60001
 if(mode!=='noRecap')for(const v of bank)p.practice(v,true,6)
 beginGame(g.id,false)
 const e=E()
 e.visitor={id:'dorada',tgt:w.id,seed:1} as any
 e.wod={id:w.id,day:dayKey(t),got:false}
 e.goldenUntil=0
 const before=observe()
 score(g,p,mode!=='miss',mode==='assisted')
 rows.push([g.id,mode,before,observe()])
}
for(const mode of ['allRight','firstHint','wrongEveryThird','sameSessionRepeat']){
 init()
 const turns=[]
 for(const [i,day] of [0,1,2,3,10,24,38,52,66,80].entries()){
 t=base+day*D
 const g=GAMES.find(v=>v.id===['simon','conecta','bandejas'][i%3])!
 beginPractice(g.id,false)
 const p=new Pack(8,bank,i?[]:bank)
 if(!i)for(const v of bank){introduceForm(v);onAnswer(v.id,true,{game:g.id,meet:true})}
 p.practice(w,true,6)
 beginGame(g.id,false);E().wod={id:w.id,day:dayKey(t),got:false}
 const hit=mode!=='wrongEveryThird'||i%3!==2
 score(g,p,hit,mode==='firstHint'&&!i)
 if(mode==='sameSessionRepeat'&&!i)for(let k=0;k<4;k++)score(g,p,true)
 turns.push([day,...observe()])
 }
 journeys.push({mode,turns})
}
// Independent temporal order check on engagement only. No universal
// statement about the frequency of naturally getting these answer histories.
const spacing=[]
for(const gap of [0,6,7,14])for(const late of [false,true]){
 init()
 const seq=[]
 for(const [i,day] of (late?[0,0,0,0,gap]:[0,gap,gap,gap,gap]).entries()){
 t=base+day*D
 const game=['simon','simon','simon','conecta','bandejas'][i]
 onAnswer(w.id,true,{game,exam:false})
 const x=wx(w.id)
 seq.push([day,x.c,x.g.length,x.ret,x.pk])
 }
 spacing.push({gap,late,seq})
}
const fields='right wrong box learned hit miss games peak miles daily card visitor days points'
const data={fields,rows,journeys,spacing}
for(const m of ['new','review','assisted','miss','noRecap'])console.log(m,rows.filter(r=>r[1]===m&&r[3][9]).length)
for(const {mode,turns} of journeys)console.log(mode,turns.at(-1).join())
for(const r of spacing)console.log(r.gap,r.late,r.seq.at(-1).join())
writeFileSync('docs/test-evidence-4b/second/transfer.json',JSON.stringify(data))
