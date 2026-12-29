import { EXAMS, examForm } from "~/quest/examForm";
import { SPELLED } from "~/quest/words";
import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
const clips=JSON.parse(readFileSync("public/voice-clips/manifest.json","utf8")).clips.narrator;
let rounds=0;
for(const [band,ex] of Object.entries(EXAMS)) {
  const original=new Set(ex.items.map(w=>w.say));
  for(let attempt=1;attempt<=64;attempt++) {
    const items=examForm(band,attempt,attempt);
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
      if(attempt<=2){
        assert(clips[w.say] && existsSync("public/voice-clips/"+clips[w.say]),w.say);
        if(w.type==="hear-act")assert(w.options.every(o=>SPELLED.get(o)?.emoji),w.es);
        if(attempt===2&&band!=="A0"&&band!=="A1")assert.equal(SPELLED.get(w.es)?.u,"v-"+band,w.es);
      }
      for(const o of w.options)seen.set(label(o),(seen.get(label(o))||0)+1);
      rounds++;
    }
    for(const [key,n] of seen)assert.equal(n,3,band+" "+key+" #"+attempt);
  }
  console.log("PASS",band,"64 forms");
}
console.log("verified listening items",rounds);
