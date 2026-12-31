import assert from "node:assert/strict";
import { Run, idle } from "../../src/quest/worlds/run";
import { ids, maps } from "../../src/quest/worlds/chart";
import { drive } from "./worlds-input";
function test() {
  const failures: string[] = [];
  for (const hz of [20, 30, 60, 120]) {
    const pin = new Run("flipper", 2);
    pin.trigger(1, 9);
    pin.step(1 / hz, idle());
    assert(pin.right > 0.26 && pin.left === 0, "Fast pinball taps should move only the touched flipper");
  }
  // A single early burst cannot buy the remaining section.
  const probe = new Run("aviones", 12, true);
  for (let i = 0; i < 1800; i++) {
    const u = i < 450 ? drive(probe) : idle();
    if (u.down) probe.trigger(u.x, u.z);
    probe.step(1 / 30, u);
  }
  assert.equal(probe.stage, 0, "A 15-second burst cleared a whole 52-second section");
  const courses = new Set<string>();
  assert.equal(new Set(ids.map((id) => maps[id][1][0])).size, 15, "Openings should use all landscapes");
  for (const id of ids) {
    for (const a of maps[id].slice(0, 3)) assert.equal([...a].sort().join(""), "ABCDEFGHIJKLMNO");
    let min = Infinity,
      max = 0;
    for (let n = 1; n <= 15; n++) {
      const s = new Run(id, n),
        none = new Run(id, n),
        dt = 1 / 30;
      const combination = [s.map.rule, s.map.land, s.map.boss].join("-");
      if (courses.has(combination)) failures.push("Repeated encounter " + id + " " + n);
      courses.add(combination);
      for (const x of [0, 4]) {
        const held = new Run(id, n, true),
          parked = { ...idle(), x, z: 9, aim: true, fire: true };
        held.trigger(x, 9);
        for (let j = 0; j < 12000 && !held.ended; j++) held.step(dt, parked);
        if (held.won) failures.push("Stationary win " + id + " " + n);
      }
      for (let i = 0; i < 12000 && !s.ended; i++) {
        const u = drive(s);
        if (u.down) s.trigger(u.x, u.z);
        s.step(dt, u);
        if (!none.ended) none.step(dt, idle());
        assert(Number.isFinite(s.x + s.z + s.y + s.vz + s.vx) && s.shots.length <= 20 && s.danger.length <= 25);
      }
      // Older phone in low power mode and a 60 Hz player on the easier setting.
      for (const hz of [20, 60]) {
        const easy = new Run(id, n, true);
        for (let i = 0; i < hz * 400 && !easy.ended; i++) {
          const u = drive(easy);
          if (u.down) easy.trigger(u.x, u.z);
          easy.step(1 / hz, u);
        }
        if (!easy.won) failures.push([id, n, hz, easy.t, easy.stage, easy.points, easy.seals].join(" "));
      }
      min = Math.min(min, s.total);
      max = Math.max(max, s.total);
      if (!none.lost || none.total !== 0 || !s.won || s.t < 250 || s.t > 380)
        failures.push([id, n, Math.round(s.t), s.stage, s.points, s.need].join(" "));
      else console.log("ok", id, n, Math.round(s.t), s.total);
    }
    console.error(id, min, max);
  }
  if (failures.length) {
    console.error("failed", failures.length, failures.slice(0, 40));
    process.exitCode = 1;
  }
}
if (import.meta.main) test();
