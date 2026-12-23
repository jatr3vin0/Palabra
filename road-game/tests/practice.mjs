import assert from 'node:assert/strict';
import { decks } from '../dist/practice-fixture.js';
import { makeDemoPractice, makeRoadPractice, SIGNS, spacedWordSigns } from '../dist/practice.js';

assert.equal(decks.length, 40);
assert.equal(new Set(decks.flat().map(word => word.id)).size, 976);
assert.equal(decks.flat().length, 976);
assert.ok(decks.every(deck => deck.length >= 23 && deck.length <= 25));
assert.equal(decks[0].length, 25);

const deck = decks[0];
const progress = {};
const demo = makeDemoPractice(deck, () => progress, () => {});
const spoken = [];
let reviewId;

for (let run = 0; run < 6; run++) {
  demo.begin();
  const practice = makeRoadPractice(demo.host, deck, word => spoken.push(word));
  let reservations = demo.log.length;
  practice.advance(SIGNS[0] - 4);
  assert.ok(practice.marker()?.word.emoji);
  assert.equal(demo.log.length, reservations);
  if (run === 1) assert.equal(practice.marker().word.id, reviewId);
  for (const location of [16, 33, 216, 398, 435, 616, 830, 855]) {
    const before = demo.log.length;
    const event = practice.advance(location);
    assert.ok(event);
    assert.equal(spoken.at(-1), event.word.es);
    if (event.kind === 'heard') {
      assert.deepEqual(demo.log.at(-1), { id: event.word.id, outcome: null });
      assert.equal(practice.advance(location), null);
    } else {
      assert.equal(new Set(event.options.map(option => option.emoji)).size, event.options.length);
      assert.equal(demo.log.length, before);
      practice.replay();
      assert.equal(demo.log.length, before);
      if (run === 0 && location === 33) {
        reviewId = event.word.id;
        const wrong = event.options.find(option => option.id !== event.word.id);
        assert.equal(practice.answer(wrong.id).correct, false);
        assert.equal(practice.answer(wrong.id), null);
        assert.deepEqual(demo.log.at(-1), { id: event.word.id, outcome: false });
      } else if (location === 855 && run === 1) {
        assert.equal(practice.answer().correct, null);
        assert.equal(demo.log.length, before);
      } else {
        assert.equal(practice.answer(event.word.id).reward, event.reward);
        assert.deepEqual(demo.log.at(-1), { id: event.word.id, outcome: true });
      }
    }
  }
}
assert.equal(demo.count(), 25);
assert.equal(progress[reviewId].due, false);
let calls = 0;
const empty = makeRoadPractice({ nextWords() { calls++; return []; }, report() {} }, [], () => {});
for (let z = 5; z < 195; z += 0.1) empty.advance(z);
assert.equal(calls, 1);
console.log('All 976 demo ranks assigned. All 25 La huida words reached over replays. Picture preview, voice request, heard/right/wrong/skipped, replay and due order passed.');

for(const [index,words] of decks.entries()){
  const progress={};
  const spoken=[];
  const demo=makeDemoPractice(words,()=>progress,()=>{});
  const practice=makeRoadPractice(demo.host,words,word=>spoken.push(word),'coins',spacedWordSigns(words.length,1110,[33,435,855]));
  for(let z=0;z<1110;z+=.5){
    const event=practice.advance(z);
    if(event?.kind==='choice')practice.answer(event.word.id);
  }
  assert.equal(demo.count(),words.length,'Stretch '+index);
  assert.deepEqual(new Set(spoken),new Set(words.map(word=>word.es)));
}
console.log('Each of the 40 assigned decks fits into one complete traversal, covering 976 entries.');
