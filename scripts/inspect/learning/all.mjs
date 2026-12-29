// Exercise the shared contract, without substituting the scene solver for a learner.
import { epoch, day, reset, st, assert, lessonFor, introduce, practice, clock, session } from "../independent-b/model.mjs";
import { GAMES } from "~/quest/games";
import { readyPhrases } from "~/quest/lesson";
import { pathId } from "~/quest/paths/link";
import { ALL_WORDS } from "~/quest/words";
import { readFileSync } from "node:fs";
const clips=JSON.parse(readFileSync("public/voice-clips/manifest.json","utf8")).clips.narrator;
readyPhrases(t=>!!clips[t]);
const games=GAMES.filter(d=>!d.exam);
assert.equal(games.length,55);
let places=0, asked=0, supported=0;
for(const level of [1,5,10]){
  for(const [i,{id}] of games.entries()){
    reset(713+i*7+level,level===1?1:30);
    if(level>1) for(const w of ALL_WORDS.slice(0,75))st.introduceForm(w);
    clock(epoch+day);
    const l=lessonFor(id,{level}), p=l.pack;
    introduce(l);
    assert(p.words.length>=(p.sentences.length?3:4) && p.words.length<=p.room,id);
    assert(p.words.every(w=>st.introduced(w)&&clips[w.es]),id);
    practice(p,(_phase,w,_opts,_n,step)=>({ok:true,guided:step%3===1}));
    const {s}=session(id,p,level);
    const before=p.words.map(w=>st.rec(w.id).right);
    for(let n=0;n<p.room && !s.over;n++){
      const r=s.round(Math.min(3,p.targets.length),{speak:false});
      assert(p.forms.has(r.target.es)&&r.options.includes(r.target),id);
      if(n===0 && s.useHint())supported++;
      s.answer(true,0,0);
      s.tick(9);
      asked++;
    }
    assert.deepEqual(p.words.map(w=>st.rec(w.id).right),before,id);
    assert(!p.outside.length && s.progress>0,id);
    places++;
  }
  console.log("PASS 55 games",level);
}
for(let k=0;k<40;k++){
  reset(937+k,Math.max(k,1));
  const id=pathId(k), l=lessonFor(id,{road:k}), p=l.pack;
  introduce(l);
  assert(p.fresh.length<=6 && p.words.every(w=>st.introduced(w)&&clips[w.es]),id);
  practice(p,()=>({ok:true}));
  st.startRoadBank(p.words);
  for (const w of p.words){
    const before=st.rec(w.id).wrong;
    st.record(w.id,false,p.answer(w,false),2);
    assert.equal(st.rec(w.id).wrong,before,id);
  }
  assert(!p.outside.length && p.missed.size===p.words.length,id);
  places++;
}
console.log("PASS 40 roads", {places,asked,supported});
