// node scripts/qa/backpack-report.cjs games.jsonl paths.jsonl > docs/BACKPACK-COVERAGE.csv
// Reject truncated batches, duplicate cases and coincidental count matches.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { roster } = require("./game-contract.cjs");
const profiles = ["new","good","struggling","month"];
const cases = new Map();
const sorted = words => [...words].sort();
assert.equal(roster.length,55);
const files = process.argv.slice(2);
assert.equal(files.length,2);
for (const file of files) {
  for (const row of fs.readFileSync(file,"utf8").trim().split("\n")) {
    const run = JSON.parse(row);
    const key = [run.profile,run.id,run.level].join("/");
    assert(!cases.has(key), "Duplicate "+key);
    assert(run.pass && run.win, "Incomplete "+key);
    assert(run.mini.length && run.new+run.old===run.mini.length && run.mini.length<=run.room,key);
    assert.equal(new Set(run.mini).size,run.mini.length,key);
    assert.deepEqual(sorted(run.mini),sorted(run.asked),key);
    for (const field of ["outside","unused","missing","untaught","errors"])
      assert.deepEqual(run[field],[],key+" "+field);
    if(run.profile==="month") assert.equal(run.new,0,key);
    if(run.k!=null) {
      assert.equal(run.id,"camino-"+(run.k+1),key);
      assert.deepEqual(sorted(new Set(run.calls)),sorted(run.asked),key+" voice");
      assert.deepEqual(run.overlaps,[],key+" overlap");
    }
    cases.set(key,run);
  }
}
const output=["profile,activity,level,room,new,old,mini_game,asked,outside,unused,win,opening_words,asked_words,recorded_sentences"];
const quote = x => typeof x==="string" ? '"'+x.replaceAll('"','""')+'"' : x;
for (const profile of profiles) {
  for (const id of [...roster,...Array.from({length:40},(_,i)=>"camino-"+(i+1))]) {
    for(const level of id.startsWith("camino-") ? [1] : [1,5,10]) {
      const key=[profile,id,level].join("/");
      const r=cases.get(key);
      assert(r,"Missing "+key);
      cases.delete(key);
      output.push([profile,id,level,r.room,r.new,r.old,r.mini.length,r.asked.length,r.outside.length,
        r.unused.length,r.win,r.mini.join(" | "),r.asked.join(" | "),r.phrases.join(" | ")].map(quote).join(","));
    }
  }
}
assert.equal(cases.size,0);
assert.equal(output.length,821);
console.log(output.join("\n"));
