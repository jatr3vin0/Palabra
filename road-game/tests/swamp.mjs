import assert from 'node:assert/strict';
import { makeTrail } from '../dist/trail.js';
import { buildSwamp, logPhase } from '../dist/swamp.js';
const sound = () => {};
const idle = { steer: 0, jump: false, dive: false, brake: false };
const sw = buildSwamp();
const run = makeTrail(sound,sw.spec);
for (let frame=0; frame<120*155 && !run.state.done; frame++) {
  const gaps = sw.pools.flatMap(pool => pool.bridge.slice(0,-1).map((strip,i) => [strip[1],pool.bridge[i+1][0]]))
    .filter(([a,b]) => b>a);
  const jump = gaps.some(([a]) => run.state.z > a-1.1 && run.state.z < a-.7);
  run.step({...idle,jump:run.state.grounded && jump});
}
assert.ok(run.state.won,JSON.stringify(run.state));
assert.equal(run.state.deaths,0);
assert.ok(run.state.time > 130 && run.state.time < 150);
assert.equal(sw.spec.things.filter(t=>t.kind==='shard').length,3);
const log = sw.pools[0].logs[0];
const middle = (log.from + log.to) / 2;
assert.equal(sw.spec.support(log.x,middle,1.1,20),true);
assert.equal(log.touched,-30);
assert.equal(sw.spec.support(log.x,middle,0,20),true);
assert.equal(log.touched,20);
assert.ok(logPhase(log,20.48) > 0.45);
assert.equal(sw.spec.support(log.x,middle,0,21.1),false);
assert.equal(sw.spec.support(log.x,middle,0,23),true);
console.log('Swamp cleared the marked center route in',run.state.time.toFixed(2),'seconds. Three shards, timed log warning, sinking and return passed.');
