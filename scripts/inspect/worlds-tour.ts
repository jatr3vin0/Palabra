import assert from "node:assert/strict";
import { AutoPilot, Sample, legMs, tour, radioMs, prompts } from "../../src/quest/worlds/tour";
assert.equal(legMs * tour.length, 360000);
assert(prompts[prompts.length - 1] + radioMs < legMs);
const sample = new Sample();
sample.frame(0, true, 1);
sample.frame(34, true, 1);
sample.frame(32, false, 0.82);
sample.opening = 500;
sample.frame(550, false, 0.82);
sample.frame(0, true, 0.82);
const r = sample.summary(0);
assert.deepEqual([r.worst, r.radioPeak, r.stalls, r.radioSlow, r.fps, r.scale], [34, 550, 0, 1, "30.3", 82]);
for (let i = 0; i < tour.length; i++) {
  const p = new AutoPilot(i);
  const last = i === tour.length - 1;
  assert.equal(p.run.boss, last);
  for (let j = 0; j < (legMs - radioMs * prompts.length) * 0.06; j++) {
    const prev = p.run.x;
    p.step();
    if (i === 0 && (j === 30 || j === 90))
      assert((p.run.x - prev) * p.axis > 0, "aircraft continued the old turn after reversal");
    assert(!p.run.ended && Number.isFinite(p.run.x + p.run.z));
  }
  if (i === 0) assert.equal(p.turns, 3);
  console.log("ok", ...tour[i]);
}
