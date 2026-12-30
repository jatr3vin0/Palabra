// Regression checks for the real store, including saves made before due dates.
import assert from "node:assert/strict";
import { GAMES } from "../src/quest/games";
import { distinct, lessonFor, readyPhrases } from "../src/quest/lesson";
import { GAP, isNew, learned, newCard, review } from "../src/quest/srs";
import { ALL_WORDS } from "../src/quest/words";
import * as st from "../src/quest/store";

let clock = Date.UTC(2026, 0, 10, 17);
Date.now = () => clock;
const storage = new Map<string,string>();
Object.assign(globalThis, { localStorage: {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string,v: string) => storage.set(k,v), removeItem: (k: string) => storage.delete(k)
}});
// The store is only asked for in a browser (box.ts); without a window this check read nothing at all and stopped at its first line.
Object.assign(globalThis, { window: globalThis });
const mk = "palabra.quest.mastery.v1", sk = "palabra.quest.save.v1";
const [a,b,c] = ALL_WORDS.map(w => w.id);
const old = {
  [a]: { box: 4, right: 15, wrong: 2, last: clock - 1e6 },
  [b]: { ...newCard(), box: 2, right: 4, wrong: 1, lapses: 1, last: clock, due: clock + GAP[2] },
  retired: { box: 1, right: 2, wrong: 0, last: 42 }
};
const save = { v: 1, route: 10, coins: 203, stops: { ciudad: 3 }, stars: { simon: 2 }, owned: ["belt"] };
storage.set(mk, JSON.stringify(old)); storage.set(sk, JSON.stringify(save)); st.rereadStore();
assert.equal(st.learnedCount(), 2);
assert.equal(st.strongCount(), 1);
assert.equal(st.rec(a).right, 15);
assert.equal(st.rec(a).wrong, 2);
assert.equal(st.rec(a).due, old[a].last + GAP[5]);
assert.deepEqual(st.rec(b),old[b]);
assert.equal(st.S().gear?.belt,1);
st.beginPractice("simon",false); st.markSeen(c); st.record(c,false); st.flushMastery(); st.commit(); st.rereadStore();
const saved = JSON.parse(storage.get(mk)!);
for (const k of Object.keys(old)) assert.deepEqual(saved[k],old[k]);
for (const [k,v] of Object.entries(save)) assert.deepEqual(JSON.parse(storage.get(sk)!)[k],v);
assert.equal(st.rec(c).wrong,1);
assert.equal(st.learnedCount(),2);

st.resetAll(); st.beginPractice("simon",false);
st.markSeen(a); assert.equal(st.pickWords(4)[0].id,a); st.record(a,true);
assert.equal(st.learnedCount(),0);
st.record(a,true); clock += GAP[1]; st.record(a,true);
assert.equal(st.rec(a).box,2); assert.equal(st.learnedCount(),0);
clock += GAP[2]; st.record(a,true); assert.equal(st.learnedCount(),0);
st.beginPractice("piedras",false);
assert.equal(st.pickWords(4)[0].id,a);
const before = {...st.rec(a)};
st.record(a,true,true); st.record(a,false,true); assert.deepEqual(st.rec(a),before);
assert.equal(st.learnedCount(),0); st.record(a,true); assert.equal(st.learnedCount(),1);
st.flushMastery(); st.rereadStore(); assert(learned(st.rec(a)));
let card = st.rec(a);
for (let box = 4; box <= 7; box++) {
  clock = card.due; card = review(card,true,clock);
  assert.equal(card.box,box); assert.equal(card.due-clock,GAP[box]);
}
card = review(card,false,clock);
assert.equal(card.due-clock,60000); assert.equal(review(card,true,clock+1).box,5);

st.resetAll(); st.beginPractice("camino-1",true);
const words = st.pool().slice(0,25);
for (const w of words) st.markSeen(w.id);
for (let i=0; i<3; i++) st.record(words[17].id,true);
assert(words.every(w => st.rec(w.id).parked)); assert.equal(st.learnedCount(),0);
st.beginPractice("simon",false);
const next = () => st.pickWords(4,words)[0].id;
clock += 120000;
// The road target rests for other answers, then its partial success comes first.
const history: string[] = [];
for (let i=0; i<60; i++) {
  const id = next();
  assert(!history.slice(-3).includes(id));
  history.push(id); st.record(id,false); clock += 6000;
}
assert(history.slice(0,6).includes(words[17].id));
assert(new Set(history).size <= 6);
assert.equal(st.teachSet().length,0);
assert(!st.canTravelOn(0)); // the first stop like all others (owner, 30 Dec 2026): three won games open its road
st.S().stops = { ciudad: 2 }; assert(!st.canTravelOn(0)); st.S().stops = { ciudad: 3 }; assert(st.canTravelOn(0)); st.S().stops = {};
st.S().stops = { "campo-evangelista": 3 };
assert(st.canTravelOn(1));
for (const id of new Set(history)) { st.record(id,true); st.record(id,true); }
clock += 31*GAP[2]; st.beginPractice("piedras",false);
assert.equal(st.teachSet().length,0);
for(let i=0;i<4;i++) { const id = next(); assert(st.rec(id).right>0); st.record(id,true); }

let boards = 0;
for (const game of GAMES) for (let level=1; level<=10; level++) {
  st.resetAll();
  if (game.id === "frases") readyPhrases(() => true);
  const l = lessonFor(game.id,{level});
  assert(l,game.id);
  assert(l.items.length <= 4);
  for (const w of l.items) st.introduceForm(w);
  let deal=l.pack!;
  const opening = deal.words;
  assert.equal(opening.length,4,game.id);
  assert(opening.every(w=>l.items.some(o=>o.es===w.es)),game.id);
  assert.equal(st.pickWords(4,opening).length,4,game.id);
  if (game.id === "frases") {
    assert(deal.sentences.length>=2);
    assert.deepEqual(new Set(deal.sentences.flatMap(p=>p.parts)),new Set(opening));
    continue;
  }
  const n = game.id === "parejas" ? 3+Math.floor((level-1)/3) : game.id === "conecta" || game.id === "bandejas" ? 5 : 3;
  // Also check the full-size later board after a second lesson.
  if (n>4) {
    const more = lessonFor(game.id,{level});
    assert(more && more.items.length<=4);
    for (const w of more.items) st.introduceForm(w);
    deal=more.pack!;
  }
  const board = deal.deal(n,[],deal.room);
  assert.equal(board.length,n);
  assert(!isNew(st.rec(board[0].id)),game.id);
  if (["parejas","conecta","bandejas"].includes(game.id)) assert(board.every(w => !isNew(st.rec(w.id))), game.id);
  for (const [i,w] of board.entries()) assert(!board.slice(0,i).some(o => st.clash(w,o)));
  boards++;
}
console.log("Passed save migration, proof, hints, spacing, road, retry, journey and return checks;", boards, "fresh word boards");

// A good road result and small boards count half, even when the caller
// accidentally supplies the number of portal options instead of two.
st.resetAll(); st.beginPractice("camino-1",true); st.markSeen(a);
st.record(a,true,false,6);
assert.equal(st.rec(a).easy,1);
for (const n of [2,3,2,3]) {
  clock += GAP[2];
  st.beginPractice(n===2 ? "simon" : "piedras",false);
  st.record(a,true,false,n);
}
assert.equal(st.rec(a).right,5); assert.equal(st.learnedCount(),0);
st.record(a,true,true,6); assert.equal(st.learnedCount(),0);
st.record(a,true); assert.equal(st.learnedCount(),0); // unreported choice count
st.record(a,true,false,4); assert.equal(st.learnedCount(),1);

st.resetAll(); st.beginPractice("simon",false);
for (const w of words.slice(0,12)) st.markSeen(w.id);
const large = st.pickWords(4), target = large[0];
st.pickWords(3,words.filter(w=>w.id!==target.id),[target.id]); // picture redraw
st.record(target.id,true); assert.equal(st.rec(target.id).challenge,true);
st.beginPractice("piedras",false);
for (const w of words.slice(0,12)) {
  st.record(w.id,true,false,2); st.record(w.id,true,false,2);
}
clock += 30*3600000;
st.beginPractice("simon",false);
for (const w of words.slice(0,12)) st.record(w.id,true,false,2);
assert(!st.rec(b).refresh); assert.equal(st.rec(b).challenge,false);
st.beginPractice("examen_a0",false); st.record(b,true,false,2);
assert.equal(st.rec(b).challenge,false); assert(!learned(st.rec(b))); // two options prove nothing, not even in the exam (worker 1, Dec 2026)
st.record(b,true,false,4); assert.equal(st.rec(b).challenge,true); assert(learned(st.rec(b)));
for(const w of words.slice(0,12)) st.introduceForm(w);
for (const gap of [7,60]) {
  clock += gap*GAP[2];
  // This is the returning-player case. Their first lesson preceded the gap.
  const lesson = lessonFor("simon")!;
  // A long absence: every word that comes back is SHOWN again before it is asked (worker 1, Dec 2026). Before that the backpack writes nothing about it.
  const recap=lesson.pack!;
  assert.equal(recap.fresh.length,0); assert.equal(recap.review.length,8); assert.deepEqual(lesson.items.map(w=>w.id),recap.review.map(w=>w.id));
  assert(recap.review.every(w=>w.emoji && !isNew(st.rec(w.id)) && st.stageOf(w.id)===0));
  const first=recap.review[0], before={...st.rec(first.id)};
  recap.practice(first,true,6); assert.deepEqual(st.rec(first.id),before);
  for(const w of lesson.items) st.introduceForm(w); // the lesson shows them
  const pack=recap, miss=first;
  for(const w of pack.review) pack.practice(w,w!==miss,6);
  assert.equal(pack.deal(4,[],8)[0].id,miss.id); // the missed one leads the game ...
  assert(!learned(st.rec(miss.id)));
  const misses={...st.rec(miss.id)};
  st.record(miss.id,true,false,4); assert.deepEqual(st.rec(miss.id),misses); // ... an answer right after the correction proves nothing
  st.flushMastery(); st.rereadStore();
  const replay = lessonFor("piedras")!;
  const old=(w:any)=>!replay.pack!.fresh.includes(w);
  assert.equal(replay.pack!.review.filter(old)[0].id,miss.id); // ... and leads the old words of the next recap, shown again first
  const again=replay.items.filter(old).map(w=>w.id); assert.equal(again[0],miss.id); // with the ones that found no place in the first recap,
  assert(!recap.review.some(w=>w!==miss && again.includes(w.id))); // never those he just answered right
  replay.pack!.practice(miss,true,6);
  assert(!learned(st.rec(miss.id)));
  for(const w of replay.items) st.introduceForm(w);
  for(const w of replay.pack!.review) st.record(w.id,true,false,4);
}
console.log("Passed partial credit, board redraw, exam, 30-hour, 7-day and 60-day return checks");

// First contact, hints and guessing never unlock printed questions. Misreading
// the same word three times sends just that card back to listening practice.
st.resetAll(); st.beginPractice("carrera", false);
st.markSeen(a); st.markSeen(b);
st.record(a,true,true,4,true);
assert(!st.byEar(a));
st.record(a,true,false,3,true);
assert(st.byEar(a) && !st.byEar(b));
st.recognized(b);
const beforeFind = st.rec(b);
assert(st.byEar(b) && beforeFind.right === 0 && !learned(beforeFind));
st.record(a,false,false,4); st.record(a,false,false,4);
st.flushMastery(); st.rereadStore();
assert(st.byEar(a));
st.record(a,false,false,4);
assert(!st.byEar(a) && st.byEar(b));
st.beginPractice("examen_a0",false);
st.record(a,true,false,4,true);
assert(!st.byEar(a));
console.log("Passed listening before reading, three misses, persistence and exam isolation");

// Only check the shared path selector here. Private portal layouts need a separate play-through.
for (let k=0;k<40;k++) {
  st.resetAll(); st.S().route=k; if(k) st.S().basics=1;
  const l=lessonFor("camino-"+(k+1),{road:k})!;
  const shown=[...l.basics,...l.items];
  assert(shown.length<=6 && shown.length>=2,"path "+k);
  assert.equal(distinct(shown,6).length,shown.length,"path clash "+k);
  shown.forEach(st.introduceForm);
  st.startRoadBank(l.pack!.words);
  assert.deepEqual(st.roadResults(shown), [], "no preview-only results");
  st.record(shown[0].id, false, false, 3);
  st.record(shown[0].id, true, false, 3);
  const results = st.roadResults(shown);
  assert.equal(results.length,1);
  assert.equal(results[0].es, shown[0].es);
  assert.equal(results[0].right,1); assert.equal(results[0].wrong,1);
  for (let i=0;i<10;i++) {
    const board=st.pickWords(3);
    assert.equal(board.length,3);
    for(const w of board) assert(shown.some(t=>t.es===w.es),"unknown path choice "+k);
  }
}
console.log("Passed 40 path lesson budgets and shared draws");

// A returning player has old scores, previews, and a mixture of taught game
// controls. Only completed introductions may expand the next launch bank.
let replays = 0;
for (const game of GAMES) {
  st.resetAll();
  const previouslyShown = new Set<string>();
  const focus = distinct(st.pool(), 14);
  for (const w of focus) st.markSeen(w.id); // old save with no lesson evidence
  for (let level = 1; level <= 10; level++) {
    st.S().route = level <= 5 ? 0 : 39;
    if (game.id === "frases") readyPhrases(() => false); // fixed first sentences
    const lesson = lessonFor(game.id, { focus,level });
    const newItems = lesson?.items ?? [];
    assert(newItems.length <= 4);
    const key = (w: {id:string; es:string}) => w.id + "|" + w.es;
    for (const w of newItems) {
      st.introduceForm(w);
      previouslyShown.add(key(w));
    }
    const bank = lesson!.pack!.words;
    assert(bank.length >= 4, game.id+" "+level+" short launch bank");
    for (const w of bank) assert(previouslyShown.has(key(w)), game.id+" unknown "+w.es);
    for (let i = 0; i < 9; i++) {
      const hand = st.pickWords(3,bank);
      assert.equal(hand.length,3,game.id+" "+level);
      for (const w of hand) assert(previouslyShown.has(key(w)), game.id+" unexpected draw "+w.es);
      st.record(hand[0].id,i!==2,false,3,true);
    }
    st.flushMastery(); st.rereadStore();
    replays++;
  }
}
assert.equal(replays,550);
console.log("Passed",replays,"returning launches with previously scored, preview-only and introduced forms");

// Vary the active load, not the selector. A shorter session and a full
// sixteen-word course must obey exactly the same learning budget.
for (const active of [2,4]) {
  st.resetAll(); st.beginPractice("simon",false); st.S().basics=1;
  const known=distinct(ALL_WORDS,44);
  for (const [i,w] of known.entries()) {
    st.introduceForm(w);
    Object.assign(st.rec(w.id),{right:8,wrong:0,streak:3,box:i<active?1:4,last:clock,due:clock+GAP[2],parked:false});
  }
  const plan=lessonFor("camino-1",{road:0})!.pack!;
  assert.equal(plan.words.length,16);
  const fresh=Math.min(5,7-active); // six places, one more because he knows 40 words (roomForPractice, 28 Dec 2026); never more than a third of the sixteen
  assert.equal(plan.fresh.length,fresh);
  assert.equal(plan.words.length-plan.fresh.length,16-fresh);
  for(const [i,w] of plan.words.entries())assert(!plan.words.slice(0,i).some(v=>st.clash(v,w)));
  for(const w of plan.words)plan.practice(w,true,6);
  assert.equal(plan.again().review.length,0);
  const miss=plan.words[8];
  plan.answer(miss,false);
  assert.deepEqual(plan.again().review,[miss]);
  console.log("16-word opening",plan.fresh.length,"new",16-plan.fresh.length,"old");
}

// Four known written cards are a legal recap. Missing art is not permission
// to introduce new words to a returning player.
st.resetAll();
st.S().basics=1;
const ink: typeof ALL_WORDS[number][]=[];
for (const w of ALL_WORDS) {
  if(!w.emoji && w.es.length<=22 && !ink.some(v=>v.id===w.id || st.clash(w,v))) ink.push(w);
  if(ink.length===4) break;
}
assert.equal(ink.length,4);
for(const w of ink) {
  st.introduceForm(w);
  Object.assign(st.rec(w.id),{right:4,streak:2,box:3,last:clock-30*86400000,parked:false});
}
const writtenRecap=lessonFor("simon")!.pack!;
assert.equal(writtenRecap.fresh.length,0);
assert.deepEqual(new Set(writtenRecap.words.map(w=>w.es)),new Set(ink.map(w=>w.es)));
console.log("Written-only return stays review-only");

// Looking round a village, the armory or the album shows many words without asking one. They wait (parked) and must not take the places
// of the new words: one look round the armory once stopped every new word for ever (family year, finding 7).
{
  st.resetAll(); st.setNoNew(false); st.beginPractice("simon",false); st.S().basics=1;
  const before=st.lessonRoom();
  for(const w of distinct(ALL_WORDS,60).slice(10,50)) st.markSeen(w.id);
  assert(before>=4,"a beginner has room for new words");
  assert(st.lessonRoom()>=before,`words that were only looked at take the places of the new words: ${before} before, ${st.lessonRoom()} after`);
  console.log("OK looking round 40 words takes none of the",before,"places for new words");
}
