// TZ=UTC bun scripts/inspect/test-1/credit-repair.ts
import * as st from "../../../src/quest/store"
import {learned,newCard} from "../../../src/quest/srs"
import {ALL_WORDS} from "../../../src/quest/words"
import {Pack} from "../../../src/quest/pack"
import {armorWord} from "../../../src/quest/lesson"
import assert from "node:assert/strict"
const day=86400000,w=ALL_WORDS.find(x=>x.emoji&&x.id!==armorWord("sword")!.id)!
let now=0
Date.now=()=>now
const start=(m:number)=>{
 st.resetAll();now=Date.UTC(2026,1,1,23,60-m);st.beginPractice("simon",false);st.introduceForm(w)
}
const hit=(ok=true,hint=false)=>st.record(w.id,ok,hint,4)
const card=()=>st.rec(w.id)
for(const m of [1,3,6]){
 start(m);hit();hit();st.beginPractice("conecta",false);now+=480000;hit()
 assert(!learned(card()),"midnight")
 now+=day;hit();assert(learned(card()),"next day")
 for(const delta of [3,7,16,35]){now+=delta*day;hit()}
 hit(false)
 for(let i=0;i<3;i++){now+=m*1000;hit()}
 assert(!learned(card()),"rapid recovery")
 for(let i=0;i<3;i++){now+=day;hit()}
 assert(learned(card()),"spaced recovery")
 start(m);hit();hit();now+=day*(7*m)
 st.markSeen(armorWord("sword")!.id);st.beginPractice("conecta",false)
 assert.equal(card().refresh,"waiting")
 start(m)
 const forced=new Pack(4,[w],[])
 forced.practice(w,true,1)
 assert(!card().ear&&!card().right)
 const corrected=new Pack(4,[w],[w])
 corrected.practice(w,false,4)
 assert(corrected.answer(w,true))
 assert(!card().right)
 const immediate=new Pack(4,[w],[])
 immediate.practice(w,true,4)
 assert(immediate.answer(w,true))
 assert.equal(card().right,0,"copying a just-corrected answer")
 now+=60001
 const clean=new Pack(4,[w],[])
 clean.practice(w,true,4)
 assert(card().ear&&card().right===1&&clean.answer(w,true))
 hit(true,true)
 assert.equal(card().right,1)
}
assert(learned({...newCard(),box:5}))
for(const choices of [4,5,6]){
 start(2)
 for(let i=0;i<3;i++){
  now+=day
  st.beginPractice("mode"+i,false)
  st.record(w.id,true,false,choices,false,true)
 }
 assert(!learned(card())&&!card().challenge)
}
for (const game of ["conecta","parejas","deletrea"]){
 start(1); st.beginPractice(game,false)
 st.record(w.id,true,false,1)
 assert.equal(card().right,0,game+" forced choice")
 st.record(w.id,true,false,2)
 assert.equal(card().right,1)
}
for(const size of [2,3,4]){
 start(1)
 st.beginPractice("examen_b2",false)
 st.record(w.id,true,false,size)
 assert.equal(card().challenge,size===4)
}
console.log("credit and recovery passed")
