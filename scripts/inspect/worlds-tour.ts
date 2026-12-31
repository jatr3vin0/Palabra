import assert from "node:assert/strict";
import { AutoPilot, Sample, legMs, tours, tour, radioMs, prompts } from "../../src/quest/worlds/tour";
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
  if (i === 2) {
    assert(p.run.passes > 0 && p.run.place < 6, "No real overtake");
    assert.equal(p.run.foes.length, 5, "Rival disappeared after contact");
  }
  if (i === 3) assert(p.run.falls > 0 && p.run.grove >= 10, "Never fell and got back onto the vines");
  if (i === 4) assert(p.run.floorNo >= 1, "Failed to unlock the next room");
  console.log("ok", ...tour[i]);
}

// The first phone run held 30 FPS while real collisions looked meaningless.
// Check both the effect and game state, including during spawn protection.
import { Run, idle, body } from "../../src/quest/worlds/run";
import { ids } from "../../src/quest/worlds/chart";
const series = tours.slice(1);
assert.deepEqual(
  series
    .flat()
    .map(([id]) => id)
    .sort(),
  [...ids].sort(),
);
for (const route of series) {
  assert.equal(legMs * route.length, 360000);
  for (let i = 0; i < route.length; i++) {
    const p = new AutoPilot(i, route);
    assert.equal(p.run.id, route[i][0]);
    assert.equal(p.run.map.level, route[i][1]);
    for (let j = 0; j < (legMs - radioMs * prompts.length) * 0.06; j++) p.step();
    assert(!p.run.ended && p.run.total > 0 && Number.isFinite(p.run.x + p.run.z), "stuck on " + p.run.id);
  }
}
const missing: string[] = [];
for (const id of ids) {
  const s = new Run(id, 3);
  s.t = 4;
  s.inv = 1;
  s.strike();
  if (!s.impacts?.length || s.damage || s.impacts[0].kind !== "guard") missing.push("silent guard " + id);
  s.inv = 0;
  s.strike();
  if (s.damage !== 1 || !s.recoil) missing.push("no recoil " + id);
}
const flight = new Run("aviones", 1);
flight.t = 6;
flight.waveAt = 10;
flight.inv = 0;
flight.danger.push(body(flight.x + 0.67, flight.z));
flight.step(1 / 60, idle());
if (!flight.damage || flight.danger.length) missing.push("wing clipping");
const grids = new Set<string>();
for (let n = 1; n <= 15; n++) {
  const maze = new Run("laberinto", n);
  if (!maze.walls.some((w) => w.d > 1 && w.w < 0.5) || maze.walls.length < 25) missing.push("four rows " + n);
  grids.add(JSON.stringify(maze.walls));
}
assert.equal(grids.size, 15);
const race = new Run("carrera", 7);
if (race.foes.length < 4 || race.place !== race.foes.length + 1) missing.push("no starting grid");
const jungle = new AutoPilot(3);
for (let j = 0; j < 1800; j++) jungle.step();
if (!(jungle.run.grove > 3 && jungle.run.scroll > 14)) missing.push("stationary jungle");
assert.deepEqual(missing, []);
for (const hz of [20, 30, 60]) {
  for (const shield of [0, 1]) {
    const a = new Run("carrera", 7);
    a.t = 6;
    a.speed = 16;
    a.shield = shield;
    a.inv = 0;
    const car = a.foes[0];
    car.vx = 4.6;
    car.x = a.x;
    const previous = a.speed;
    a.step(1 / hz, { ...idle(), fire: true });
    assert.equal(a.foes.length, 5);
    assert(a.speed < previous * 0.7 && a.skid > 0 && a.passes === 0);
    assert(Math.abs(car.z - a.z) >= 1.5, "Driving through another car");
    assert.equal(a.damage, shield ? 0 : 1);
    assert.equal(a.shield, 0);
  }
  const miss = new Run("carrera", 7);
  miss.speed = 16;
  miss.foes[0].x = -3;
  miss.foes[0].vx = 4.6;
  miss.step(1 / hz, { ...idle(), fire: true });
  assert(miss.speed >= 16 && !miss.skid, "Near miss penalised");
}
const blocked = new Run("laberinto", 8);
const start = blocked.z;
for (let i = 0; i < 50; i++) blocked.step(1 / 30, { ...idle(), z: 1 });
assert(blocked.z >= start && blocked.z < 11.25, "Walked through the near wall");
const mine = new Run("aviones", 6);
mine.t = 7;
mine.inv = 0;
mine.waveAt = 50;
Object.assign(mine, mine.mine(0));
mine.step(1 / 60, idle());
assert(mine.mineTimer[0] > mine.t, "A mine remained solid after detonation");
