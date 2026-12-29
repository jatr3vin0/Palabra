// Both sources of debt must have access even when there are enough
// recent problems and new cards to fill the whole round.
import {st, assert, reset, day, epoch, clock, lessonFor} from "../independent-b/model.mjs";
import {ALL_WORDS} from "~/quest/words";
import {mostUrgent} from "~/quest/lesson";
for (const seed of [601,2631,9801]) {
  reset(seed,30);
  const seen=[];
  for(const w of ALL_WORDS) {
    if(w.emoji && !seen.some(a=>st.clash(a,w)))seen.push(w);
    if(seen.length===32)break;
  }
  const [old,unused,resting,...arrivals]=seen;
  for (const w of seen) st.introduceForm(w);
  st.record(old.id,true,false,4);
  // Leave just one word untested for 40 days. Errors on other
  // cards are a week old and due except for the last one.
  clock(epoch+33*day);
  for(const w of arrivals)st.record(w.id,false,false,4);
  clock(epoch+40*day);
  st.record(resting.id,false,false,4);
  assert.equal(mostUrgent([resting,old])[0],old);
  const p=lessonFor("aviones",{level:1}).pack;
  assert(p.words.some(w=>w.id===old.id),"oldest overdue");
  assert(p.words.some(w=>w.id===unused.id),"oldest untested");
  assert(p.fresh.length<=1);
  assert.equal(st.lessonRoom(),1,"discovery after a break in introductions");
  st.introduceForm(ALL_WORDS.find(w=>!seen.includes(w)&&!st.introduced(w)));
  assert.equal(st.lessonRoom(),0,"one discovery while overloaded");
  clock(epoch+41*day);
  assert.equal(st.lessonRoom(),0,"rest on next day");
  console.log("PASS oldest overdue, first check, rest, new card",seed);
}
