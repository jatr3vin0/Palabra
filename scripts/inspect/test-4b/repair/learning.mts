import assert from "node:assert/strict"
import { ALL_WORDS,TWIN } from "../../../../src/quest/words"
import { Pack } from "../../../../src/quest/pack"
import { Session } from "../../../../src/quest/engine"
import { GAMES } from "../../../../src/quest/games"
import { beginPractice, rec, record, introduceForm, markSeen, resetAll } from "../../../../src/quest/store"
import { resetEngage } from "../../../../src/quest/engage/state"
import { wx } from "../../../../src/quest/engage/mastery"
import { beginGame } from "../../../../src/quest/engage/bridge"
let t=Date.UTC(2026,0,1,12)
Date.now=()=>t
const bank=ALL_WORDS.filter(w=>w.emoji&&!TWIN[w.id]).slice(0,10)
for(const g of GAMES){
 resetAll();resetEngage();beginPractice(g.id,false);beginGame(g.id,false)
 const pack=new Pack(10,bank,bank.slice(0,4))
 for(const w of bank){introduceForm(w);record(w.id,true)}
 const c=new Session({setScene(){}} as any,{...g,make:()=>({} as any)},{hud(){},prompt(){},finish(){}},null,1,bank,pack)
 c.manualEnd=true
 assert(c.useHint(),g.id)
 for(const w of bank.slice(0,3)){
  c.answer(true,0,0,w,false,4)
  assert.equal(c.progress,bank.indexOf(w)+1)
  assert.equal(wx(w.id).c,0,g.id)
  assert.equal(rec(w.id).right,1,g.id)
 }
 c.round(3,{speak:false})
 assert(!c.hintOn && !c.assisted)
 c.answer(true,0,0,bank[3],false,4)
 assert.equal(wx(bank[3].id).c,0,g.id) // just modelled
 t+=86400000
 pack.practice(bank[4],true,4)
 c.answer(true,0,0,bank[4],false,4)
 assert.equal(wx(bank[4].id).c,1,g.id) // successful independent check and application
}
for(const gap of [7,30,90]){
 resetAll();resetEngage();beginPractice('simon',false)
 const [w,v]=bank
 introduceForm(w);record(w.id,true);t+=gap*86400000
 beginPractice('simon',false)
 const p=new Pack(10,bank,[])
 assert.equal(rec(w.id).refresh,'waiting')
 markSeen(w.id);p.practice(w,false,4)
 assert.equal(rec(w.id).wrong,0)
 introduceForm(w);p.practice(w,false,4)
 assert.equal(rec(w.id).wrong,1)
 assert.equal(rec(w.id).refresh,'retry')
 beginPractice('examen_a1',false)
 record(w.id,true);record(v.id,true)
 assert.equal(rec(w.id).refresh,'retry')
 assert.equal(rec(v.id).right,0)
 introduceForm(w);record(w.id,true)
 assert.equal(rec(w.id).right,2)
}
console.log('55 multi-answer boards and three refresher histories verified')
