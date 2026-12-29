// Both sources of debt must have access even when there are enough
// recent problems and new cards to fill the whole round.
import {st, assert, reset, day, epoch, clock, lessonFor} from "../independent-b/model.mjs";
import {ALL_WORDS} from "~/quest/words";
import {newCard,roomForPractice} from "~/quest/srs";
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

// Do not spend a scarce review seat on an answer still too recent to grade
// while a genuine cold opportunity is waiting. A mandatory refresher wins.
reset(331,20);
const [warm,cold]=ALL_WORDS.filter(w=>w.emoji).slice(0,2);
st.introduceForm(cold);
st.record(cold.id,true,false,5);
clock(epoch+day);
st.introduceForm(warm);
st.record(warm.id,false,false,5);
clock(epoch+2*day);
st.supported(warm.id);
assert.equal(mostUrgent([warm,cold])[0],cold,"another word while this one is supported");
clock(epoch+2*day+60001);
assert.equal(mostUrgent([warm,cold])[0],warm,"the missed word remains due");
console.log("PASS time for a fresh check");

// Preserve the ordinary cap until two different clean, corroborated
// initial checks are waiting for their scheduled follow-up.
const practiced=()=>({...newCard(),right:1,streak:1,box:1,due:epoch+600000,challenge:true,applied:true});
const stable=Array.from({length:20},()=>({...practiced(),box:4}));
const current=[...stable,practiced(),practiced()];
assert.equal(roomForPractice(current,epoch),5);
assert.equal(roomForPractice(current,epoch+600000),4);
for(const missing of [{applied:false},{challenge:false},{box:0}]){
  assert.equal(roomForPractice([...stable,practiced(),{...practiced(),...missing}],epoch),4);
}
// An unresolved miss also invokes the engine's existing lower cap.
assert.equal(roomForPractice([...stable,practiced(),{...practiced(),wrong:1,streak:0}],epoch),3);
assert.equal(roomForPractice([practiced(),practiced()],epoch),4);
console.log("PASS one discovery with two strong checks and no due follow-up");
const cleanPool=(n)=>[...stable,...Array.from({length:n},practiced)];
assert.equal(roomForPractice(cleanPool(4),epoch),4);
assert.equal(roomForPractice(cleanPool(6),epoch),2);
assert.equal(roomForPractice(cleanPool(6),epoch+600000),0);
console.log("PASS second discovery and cap during rapid successful practice");
