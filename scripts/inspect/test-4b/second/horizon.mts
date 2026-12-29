// Targeted lesson scheduler study. One training unit = a lesson's actual pack,
// first retrieval of each review card, then one game response per word.
// No journey, timing, level win, or human retention inference.
import {lessonFor} from '../../../../src/quest/lesson'
import {beginPractice,record,rec,resetAll,lessonRoom,S,introduceForm,learnedCount,strongCount,flushMastery,metForms} from '../../../../src/quest/store'
import {ALL_WORDS,TWIN} from '../../../../src/quest/words'
import {learned,struggling} from '../../../../src/quest/srs'
import {seen,use} from '../../../../src/quest/engage/mastery'
import {resetEngage,E,flushEngage,setClock} from '../../../../src/quest/engage/state'
import {writeFileSync} from 'node:fs'
const profiles=['intermittent','half','fourOfFive','holiday','accurate','favorite','hint','advanced','guess','decline','favoritePair','idleReview']
const base=Date.UTC(2026,0,5,12),D=86400e3
let time=base
Date.now=()=>time;setClock(()=>time)
const rows=[]
const seeds=process.env.SEEDS?.split(',').map(Number)??[149,911,2767]
const out='docs/test-evidence-4b/second/'+(process.env.OUTPUT||'horizon')+'.json'
const idOf=w=>TWIN[w.id]??w.id
for(const seed of seeds)for(const profile of profiles){
 time=base
 let n=seed
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 Math.random=rnd
 resetAll();resetEngage();beginPractice('simon',false)
 const ids=new Set<string>(),practiced=new Set<string>(),right=new Set<string>(),was=new Set<string>(),asked=new Map<string,number>(),missed=new Map<string,number>(),elapsed=new Map<string,number>()
 const advanced=profile==='advanced'||profile==='decline'||profile==='idleReview'
 S().route=advanced?40:3
 if(advanced){
 const eligible=ALL_WORDS.filter(w=>w.emoji&&w.es.length<=22&&!TWIN[w.id]).slice(0,600)
 for(const [i,day] of [-30,-29,-28,-25,-18,-11].entries()){
 time=base+day*D;beginPractice(i%2?'carrera':'simon',false)
 for(const w of eligible){
 if(!i){introduceForm(w);ids.add(w.id)}
 record(w.id,true,false,4,true)
 }
 }
 for(const id of ids)if(learned(rec(id)))was.add(id)
 }
 const initial=ids.size,original=[...ids],starting=learnedCount()
 let attempts=0,repeat=0,stuck=0,noNew=0,noGain=0,maxNew=0,maxGain=0,longestLate=0,lateDay=0,days=0,units=0,worst=0,charge=0,negative=0,postMiss=0,ungraded=0,held=0,maxload=0
 const follow=[]
 for(let day=1;day<=365;day++){
 if(!(profile==='holiday'&&day>=61&&day<=90)&&!(profile==='intermittent'&&day%3!==1)){
 days++
 const before=ids.size,wasCount=was.size
 const sessions=profile==='intermittent'||profile==='idleReview'?1:profile==='accurate'||profile==='advanced'?3:2
 for(let u=0;u<sessions;u++){
 time=base+D*day+u*300000
 const game=profile==='favorite'?'simon':profile==='favoritePair'?['simon','bandejas'][units%2]:['simon','carrera','bandejas','parejas','conecta','carriles'][units%6]
 units++
 const p=lessonFor(game,{level:1})!.pack!
 const room=lessonRoom()
 if(!room)held++
 for(const w of p.fresh){introduceForm(w);seen(w.id);ids.add(idOf(w))}
 const odds=profile==='half'?.5:profile==='fourOfFive'?.8:profile==='guess'?.25:profile==='decline'?.55:profile==='intermittent'?.86:profile==='holiday'&&day>90&&day<=97?.6:1
 const beforeCards=new Map(p.words.map(w=>[idOf(w),rec(w.id)]))
 for(const w of p.words){
 const id=idOf(w)
 ids.add(id);practiced.add(id)
 if(asked.has(id))repeat++
 asked.set(id,1+(asked.get(id)||0));attempts++
 if(missed.has(id)&&elapsed.get(id)!==day)postMiss++
 elapsed.set(id,day)
 const ok=rnd()<odds
 p.practice(w,ok,Math.min(6,p.words.length))
 if(!ok)p.practice(w,true,Math.min(6,p.words.length))
 }
 for(const w of p.words){
 const id=idOf(w),ok=profile==='hint'||rnd()<odds
 const reviewed=p.answer(w,ok)
 if(reviewed)charge++
 if(profile!=='hint'&&!reviewed){
 record(w.id,ok,false,4,true)
 use(w.id,ok,game,time)
 if(!ok)negative++
 }
 const prev=beforeCards.get(id),cur=rec(w.id)
 if(cur.right>prev.right)right.add(id)
 if(cur.wrong>prev.wrong)missed.set(id,(missed.get(id)||0)+cur.wrong-prev.wrong)
 if(cur.right===prev.right&&cur.wrong===prev.wrong)ungraded++
 if(learned(cur))was.add(id)
 }
 if(profile==='holiday'&&day>=91&&day<=95)follow.push([day,u,p.fresh.length,p.words.length,p.words.filter(w=>rec(w.id).refresh).length])
 }
 noNew=ids.size===before?noNew+1:0;noGain=was.size===wasCount?noGain+1:0
 maxNew=Math.max(maxNew,noNew);maxGain=Math.max(maxGain,noGain)
 const all=Array.from(ids,rec)
 const late=all.filter(c=>c.due>0&&c.due<=time)
 maxload=Math.max(maxload,late.length)
 if(struggling(all)>=3)stuck++
 for(const c of late)if(time-c.due>longestLate){longestLate=time-c.due;lateDay=day}
 }
 if([30,90,180,365].includes(day)){
 const list=Array.from(ids),cards=list.map(rec),due=cards.filter(c=>c.due>0&&c.due<=base+D*day+900000)
 const top=Array.from(asked.values()).sort((a,b)=>b-a).slice(0,10).reduce((a,b)=>a+b,0)
 const words=Object.values(E().words)
 const status={seed,profile,day,days,units,initial,starting,new:ids.size-initial,practiced:practiced.size,right:right.size,everLearned:was.size,learned:learnedCount(),strong:strongCount(),forgot:[...was].filter(id=>!learned(rec(id))).length,peakKnown:words.filter(x=>x.pk>=3).length,peakMastered:words.filter(x=>x.pk>=4).length,
 overdue:due.length,over30:due.filter(c=>c.due<base+D*(day-30)).length,neverServed:original.filter(id=>!practiced.has(id)).length,lateMaxDays:Math.floor(longestLate/D),lateDay,maxload,stuck,zeroRoomUnits:held,ungraded,attempts,repeat,top,distinctMisses:missed.size,repeatedMisses:[...missed.values()].filter(v=>v>=2).length,totalMisses:[...missed.values()].reduce((a,b)=>a+b,0),postMiss,maxNoNew:maxNew,maxNoFirstLearn:maxGain,charge,negative,forms:metForms().length}
 rows.push(day===365&&follow.length?{...status,follow}:status)
 }
 }
 flushMastery();flushEngage();writeFileSync(out,JSON.stringify(rows))
 const r=rows.at(-1);console.log(seed,profile,r.new,r.learned,r.strong,r.peakKnown,r.overdue,r.maxNoNew,r.maxNoFirstLearn)
}
