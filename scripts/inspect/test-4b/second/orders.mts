// Reachability of special order-form IDs via the real lesson picker.
// The scoring intervention is conditional on actually dealing that word.
import {ALL_WORDS,BY_ID,TWIN,SPELLED} from '../../../../src/quest/words'
import {resetAll,beginPractice,introduceForm,metCount,metForms,record,rec,S} from '../../../../src/quest/store'
import {lessonFor,howWords,roadPlan,orderWords} from '../../../../src/quest/lesson'
import {GAMES} from '../../../../src/quest/games'
import {Pack} from '../../../../src/quest/pack'
import {Session} from '../../../../src/quest/engine'
import {linkPath,pathId} from '../../../../src/quest/paths/link'
import {beginGame,onAnswer} from '../../../../src/quest/engage/bridge'
import {seen,wx} from '../../../../src/quest/engage/mastery'
import {resetEngage,E,setClock} from '../../../../src/quest/engage/state'
import {maybeDrop,setRng} from '../../../../src/quest/engage/rewards'
import {STATIONS,stationWords} from '../../../../src/quest/stations'
import {writeFileSync} from 'node:fs'
let n=6007,t=Date.UTC(2026,0,5,12);Date.now=()=>t;setClock(()=>t)
Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
setRng(()=>.01)
const slots=new Set(STATIONS.flatMap((_,i)=>stationWords(i).map(w=>w.id)))
const candidates=new Map(),rows=[],first=[],surfaces={}
const all=[...GAMES,...Array.from({length:40},(_,k)=>({id:pathId(k),k}))]
function fresh(){
 resetAll();resetEngage();S().basics=1;S().route=40
}
for(const g of all){
 const road='k' in g
 const src=road?orderWords(roadPlan(g.k).orders.join(', ')):howWords(g.id)
 for(const w of src)if(!slots.has(w.id)){
 candidates.set(w.id,w);(surfaces[w.id]??=[]).push(g.id)
 }
 fresh()
 const o=road?{road:g.k}:{level:1}
 const p=lessonFor(g.id,o)!.pack!
 const special=p.fresh.filter(w=>!slots.has(w.id))
 first.push([g.id,special.map(w=>w.id)])
 const modes=['hit','hint','miss','ordinary']
 for(const mode of modes){
 fresh()
 const p=lessonFor(g.id,o)!.pack!
 const w=p.fresh.find(w=>slots.has(w.id)===(mode==='ordinary'))
 if(!w)continue
 for(const v of p.words){introduceForm(v);seen(v.id);p.practice(v,true,4)}
 beginGame(g.id,false);E().goldenUntil=0
 if(road){
 const host=linkPath(g.k,[],()=>{},null as any,p).config.host
 host.report(w.id,mode!=='miss',mode==='hint')
 }else{
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},{hud(){},prompt(){},finish(){}},null,1,p.targets,p)
 c.assisted=mode==='hint';c.answer(mode!=='miss',0,0,w,false,4)
 }
 if(mode==='hit'){
  if(rec(w.id).right || !rec(w.id).prepared)throw Error("introductory practice "+w.id)
  t+=86400000
  beginPractice("simon",false)
  new Pack(p.room,p.words,[]).practice(w,true,4)
 }
 rows.push([g.id,mode,w.id,slots.has(w.id),rec(w.id).right,rec(w.id).wrong,metCount(),wx(w.id).c,wx(w.id).col||0,p.outside.length])
 }
}
// Force an old miss on every distinct order ID. Check whether any other
// normal lesson can select it. One ID at a time, no competing backlog.
const recovery=[]
for(const w of candidates.values()){
 fresh();beginPractice('simon',false);introduceForm(w);record(w.id,false,false,4)
 const forms=metForms().filter(v=>v.id===w.id).length
 const offered=all.filter(g=>lessonFor(g.id,'k' in g?{road:g.k}:{level:1})!.pack!.words.some(q=>q.id===w.id)).map(g=>g.id)
 recovery.push([w.id,forms,offered])
}
const legacy=Object.keys(TWIN).map(id=>[id,TWIN[id],slots.has(id),slots.has(TWIN[id])])
const result={surfaces,first,fields:'activity mode ID hasSlot right wrong metCount engagementHit card outside',rows,recovery,legacy}
console.log(Object.keys(surfaces).length,first.filter(a=>a[1].length).length,legacy.length)
for(const mode of ['hit','hint','miss','ordinary']){
 const x=rows.filter(r=>r[1]===mode)
 console.log(mode,x.length,x.filter(r=>r[8]).length,x.filter(r=>r[9]).length,x.filter(r=>r[6]).length)
}
console.log(rows.filter(r=>r[1]==='hit').slice(0,4))
console.log('order IDs with no general game',recovery.filter(r=>!r[2].some(id=>GAMES.some(g=>g.id===id))).length)
writeFileSync('docs/test-evidence-4b/second/orders.json',JSON.stringify(result))
