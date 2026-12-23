import assert from 'node:assert/strict';
import { decks } from '../dist/practice-fixture.js';
import { makeWordFork } from '../dist/word-fork.js';
const set = decks[4];
const sample = set.find(word => word.es === 'el escudo');
assert.ok(sample);
for (const correctLane of [0,1,2]) {
  for (const selected of [0,1,2,3]) {
    const calls = { voice: [], report: [], shield: 0, loss: 0 };
    const fork = makeWordFork(sample,set,correctLane,{
      nextWords: () => [],
      report: (id,result) => calls.report.push([id,result]),
    },{
      speak: es => calls.voice.push(es),
      grantShield: () => calls.shield++,
      returnToLantern: () => calls.loss++,
    });
    assert.ok(fork);
    assert.equal(fork.options[correctLane].id,sample.id);
    assert.equal(new Set(fork.options.map(word => word.emoji)).size,3);
    assert.equal(fork.cross(0),'waiting');
    fork.show();
    fork.show();
    fork.replay();
    assert.deepEqual(calls.voice,[sample.es,sample.es]);
    assert.deepEqual(calls.report,[[sample.id,null]]);
    const result = fork.cross(selected,selected === 3);
    assert.equal(result,selected === 3 ? 'bypass' : selected === correctLane ? 'correct' : 'wrong');
    if (result === 'wrong') assert.equal(fork.cross(-1,true),'bypass');
    fork.cross(0);
    assert.equal(calls.shield,Number(result === 'correct'));
    assert.equal(calls.loss,Number(result === 'wrong'));
    assert.deepEqual(calls.report,selected === 3 ? [[sample.id,null]] : [[sample.id,null],[sample.id,selected === correctLane]]);
  }
}
console.log('All three lanes, one-shot rewards and penalties, voice replay and unscored bypass passed for el escudo.');
