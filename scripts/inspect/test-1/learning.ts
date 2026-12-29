// Run with TZ=UTC bun scripts/inspect/test-1/learning.ts
import * as st from "../../../src/quest/store"
import {learned,roomForPractice,newCard,GAP} from "../../../src/quest/srs"
import {ALL_WORDS as words} from "../../../src/quest/words"
import {Pack} from "../../../src/quest/pack"
import {armorWord,lessonFor} from "../../../src/quest/lesson"
const out:any={}, day=86400000, epoch=Date.UTC(2026,1,1,23,54)
let now=epoch
Date.now=()=>now
let seed=771
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
const w=words.find(x=>x.emoji && x.id!==armorWord("sword")?.id)!
const reset=()=>{st.resetAll();now=epoch;seed=771;st.beginPractice("simon",false)}
const snap=()=>({strong:st.strongCount(),masteredLabel:st.masteredCount(),card:{...st.rec(w.id)},known:st.learnedCount(),room:st.lessonRoom(),stage:st.stageOf(w.id)})
const hit=(n=4,ok=true,hint=false)=>st.record(w.id,ok,hint,n)
for(const test of ["base","same game","same date","hint","easy","lapse","three after lapse","three spaced","unseen exam"]){
 reset()
 if(test==="same date")now-=3600000
 if(test!=="unseen exam")st.markSeen(w.id)
 else st.beginPractice("examen_a0",false)
 const n=test==="easy"?2:4
 hit(n);hit(n)
 if(test!=="same game")st.beginPractice("conecta",false)
 now+=480000;hit(n,true,test==="hint")
 if(["lapse","three after lapse","three spaced"].includes(test)){
   for(const delta of [1,3,7,16,35]){now+=delta*day;hit()}
   hit(4,false)
   if(test!=="lapse")for(let i=0;i<3;i++){now+=test==="three spaced"?day:1000;hit()}
 }
 out[test]=snap()
}
for(const visit of ["none","before","after","no absence"]){
 reset();st.introduceForm(w);hit();hit()
 if(visit!=="no absence")now+=21*day
 if(visit==="before")st.markSeen(armorWord("sword")!.id)
 st.beginPractice("conecta",false)
 if(visit==="after")st.markSeen(armorWord("sword")!.id)
 const start=snap();hit()
 out["armory-"+visit]={start,end:snap()}
}
for(const test of ["first","review","corrected","skipped"]){
 reset()
 let pack=new Pack(4,[w],test==="review"?[]:[w])
 if(test!=="skipped"){st.introduceForm(w);pack.practice(w,test!=="corrected",4)}
 const before=snap()
 if(test!=="skipped")hit(4,true,pack.answer(w,true))
 out["pack-"+test]={before,after:snap()}
}
for(const n of [100,500,1000,2500,4999]){
 let cards=words.slice(0,n).map(()=>({...newCard(),box:5,right:9,due:now+GAP[5],last:now,otherGame:true,otherDay:true,firstDay:epoch-day,challenge:true}))
 const test=()=>roomForPractice(cards,now)
 const base=test();cards[0].due=now-10*day;cards[0].lapses=6
 const overdue=test()
 cards[0]={...cards[0],wrong:1,box:0,right:0,lapses:0}
 const freshMiss=test()
 cards.forEach(c=>c.due=now-20*day)
 out[n]={base,overdue,freshMiss,backlog:test()}
}
for(const size of [2,4]){
 reset();const first=new Set<string>(),deck=words.filter(w=>w.emoji).slice(0,100)
 for(const x of deck)st.markSeen(x.id)
 for(let i=0;i<60;i++){
  st.beginPractice(i%2?"simon":"conecta",false)
  for(const x of deck){st.record(x.id,Math.random()<1/size,false,size);if(learned(st.rec(x.id)))first.add(x.id)}
  now+=day
 }
 out['random-'+size]={ever:first.size,final:st.learnedCount()}
}
await Bun.write(process.env.LEARNING_OUT ?? 'docs/test-evidence-1/learning.json',JSON.stringify(out,null,2))
