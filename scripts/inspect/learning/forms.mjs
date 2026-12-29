import { EXAMS, examForm } from "~/quest/examForm";
import { rng } from "../independent-b/model.mjs";
import { SPELLED } from "~/quest/words";
import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
const clips=JSON.parse(readFileSync("public/voice-clips/manifest.json","utf8")).clips.narrator;
let rounds=0;
for(const [band,ex] of Object.entries(EXAMS)) {
  const original=new Set(ex.items.map(w=>w.say));
  const role=[new Map(),new Map()];
  for(let attempt=1;attempt<=64;attempt++) {
    // Keep the exact original balance check for interrupted v2 forms.
    const counts = new Map();
    for(const it of examForm(band,attempt,attempt,2)) {
      if(!it.type.startsWith("hear"))continue;
      for(const value of it.meanings||it.options) {
        const key=it.type+!!it.meanings+" "+value;
        counts.set(key,(counts.get(key)||0)+1);
      }
    }
    for(const [key,n] of counts)assert.equal(n,3,band+" "+key+" #"+attempt);
    const ids=ex.items.map((_,i)=>i), next=rng(attempt*7133);
    for(let i=ids.length-1;i;i--){
      const j=Math.floor(next()*(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    const items=examForm(band,attempt,attempt,3,ids), boards=new Set(), targets=new Set();
    const seen=new Map(), responses=new Set();
    assert.deepEqual(items.map(w=>w.type),ex.items.map(w=>w.type));
    if(attempt===2){
      const n=items.filter(w=>!original.has(w.say)).length;
      console.log(band,"new audio",n);
      assert(n>=(band==="A0"?14:band==="A1"?8:40));
    }
    for(const [i,w] of items.entries()){
      if(!w.type.startsWith("hear"))continue;
      const prefix=String(w.type)+!!w.meanings;
      const label=o=>prefix+" "+(w.meanings?.[w.options.indexOf(o)]||o);
      assert.equal(!!w.meanings,!!ex.items[i].meanings);
      assert(!responses.has(w.say),w.say);
      responses.add(w.say);
      assert.equal(new Set(w.options.map(label)).size,3);
      assert(w.options.includes(w.es));
      const key=JSON.stringify(w.options.map(label).sort());
      assert(!boards.has(key),band+" repeated "+key);
      boards.add(key);
      targets.add(label(w.es));
      if(attempt<=2){
        assert(clips[w.say] && existsSync("public/voice-clips/"+clips[w.say]),w.say);
        if(w.type==="hear-act")assert(w.options.every(o=>SPELLED.get(o)?.emoji),w.es);
        if(attempt===2&&band!=="A0"&&band!=="A1")assert.equal(SPELLED.get(w.es)?.u,"v-"+band,w.es);
      }
      for(const o of w.options)seen.set(label(o),(seen.get(label(o))||0)+1);
      rounds++;
    }
    // A repeated, fixed appearance count revealed the answer during the
    // sitting. Verify the stronger visible policies in inference.mjs.
    assert.deepEqual(new Set(seen.keys()),targets);
    for(const [key,n] of seen) {
      assert(n<=5,band+" overused "+key+" #"+attempt+" "+n);
      const bucket=role[attempt%2];
      bucket.set(key,(bucket.get(key)||0)+n-1);
    }
  }
  for(const group of role) for(const [key,n] of group)assert(n>0,"never a foil "+key);
  console.log("PASS",band,"64 current forms and 64 legacy draws");
}
console.log("verified listening items",rounds);
