// bun scripts/qa/backpack-bank.cjs. Exercise the real opening, instead of
// preselecting six words in a second lesson or requiring 8/10 reviews.
const assert = require("node:assert/strict");
globalThis.Image = class {};
const sheets = require("../inspect/road-picture-store.cjs")();
const manifest = require("../../public/voice-clips/manifest.json");
const { ALL_WORDS } = require("../../src/quest/words");
const { lessonFor } = require("../../src/quest/lesson");
const { linkPath, distinctPictures, questionRuns } = require("../../src/quest/paths/link");
const { pathWords } = require("../../src/quest/paths/road.gen.mjs");
const { introduceForm, rec, resetAll, S } = require("../../src/quest/store");
const voice = require("../../src/lib/voice");
(async () => {
  globalThis.window = { __clipBoot: Promise.resolve({ manifest, url: file => file }) };
  voice.primeVoice();
  await Promise.resolve();
  delete globalThis.window;
  assert(voice.hasClip("derecha"));
  for (const n of [0,2500,5000]) {
    resetAll();
    S().basics = n ? 1 : 0;
    for (const w of ALL_WORDS.slice(0,n)) {
      introduceForm(w);
      Object.assign(rec(w.id),{right:8, streak:4, box:4, parked:false, due: Date.now()-2*864e5}); // two days late: a pile that stops new words (a word may be late by a seventh of its time, see roomForPractice)
    }
    let checks = 0;
    for (let k=0;k<40;k++) {
      const plan = lessonFor("camino-"+(k+1),{road:k}).pack;
      const list = plan.words.map(w=>w.es);
      assert.equal(plan.fresh.length,n ? 0 : k ? 6 : 5);
      assert.equal(list.length,n ? plan.room : plan.fresh.length);
      assert.equal(new Set(list).size,list.length);
      for (const [i,w] of plan.words.entries()) {
        assert(voice.hasClip(w.es),w.es);
        if(w.emoji) for(const v of plan.words.slice(0,i)) if(v.emoji) assert(distinctPictures(w,v),[w.es,v.es].join("/"));
        if(!n)introduceForm(w);
      }
      const link = linkPath(k,list,()=>{},pathWords,plan), host = link.config.host;
      assert.deepEqual(new Set(host.runs.flat()),new Set(list));
      const gates=host.recall(list,false);
      assert.equal(gates.length,list.length);
      for (const [i,w] of plan.words.entries()) {
        const pair=host.pair(w.es,"",list);
        assert.equal(pair.length,2);
        assert.equal(pair.filter(o=>o.right).length,1);
        assert.equal(gates[i].es,w.es);
        assert.equal(gates[i].options.filter(o=>o.right).length,1);
        const before={...rec(w.id)};
        host.practice(w.id,false);
        assert.deepEqual(rec(w.id),before);
        checks++;
      }
      assert.deepEqual(plan.outside,[]);
      assert.deepEqual(plan.asked,new Set(list));
      if(!n)resetAll();
    }
    console.log(n,"existing words, 40 paths,",checks,"pairs and flights");
  }
  // A picture the player learned on the ground may never turn into an
  // unfamiliar written answer in flight, even in the sparsest courses.
  for (const k of [37,39]) {
    const words=pathWords(k).slice(0,6);
    for(let i=0;i<30;i++) {
      const {config,pics}=linkPath(k,words,()=>{},pathWords);
      const {runs,recall}=config.host;
      assert.deepEqual(new Set(runs.flat()),new Set(words));
      for(const w of words) assert.equal(runs.flat().filter(v=>v===w).length,3);
      for(const group of [runs.at(-4),runs.at(-1),words]) {
        const gates=recall(group,false);
        assert.equal(gates.length,group.length);
        for (const g of gates) {
          assert.equal(g.options.length,2);
          assert.equal(g.options.filter(o=>o.right).length,1);
          assert.equal(!!g.options.find(o=>o.right).label,!pics[g.es]);
        }
      }
    }
  }
  console.log("Two paintings and four written signs, 60 flight schedules");
  for(let n=4; n<=6; n++) for(let i=0; i<200; i++) {
    const names=pathWords(7).slice(0,n);
    const rows=questionRuns(7,names,true), turns=rows.flat();
    assert(rows.every(g=>[2,3].includes(g.length)));
    assert.equal(rows.at(-1).length,2);
    assert.equal(turns.length,n*3-1);
    const reserved=names.filter(w=>turns.filter(t=>t===w).length===2);
    assert.equal(reserved.length,1);
    assert(!turns.slice(-3).includes(reserved[0]));
    turns.push(reserved[0]);
    for(const name of names) assert.equal(turns.filter(t=>t===name).length,3);
    for(let i=0;i<turns.length;i++) assert(!turns.slice(Math.max(0,i-3),i).includes(turns[i]));
  }
  console.log("600 small packs with one spaced recovery landing");
  assert(sheets.size>0);
})().catch(e=>{console.error(e);process.exitCode=1});
