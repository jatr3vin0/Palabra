import assert from "node:assert/strict";
import { Run, idle } from "../../src/quest/worlds/run";
import { ids, maps } from "../../src/quest/worlds/chart";
import { drive } from "./worlds-input";
import { createHash } from "node:crypto";
import { guardian, player } from "../../src/quest/worlds/cast";

// Ignore the palette. A different mesh is necessary, never sufficient for a
// recognisable silhouette or different play (see H07).
function checkCast() {
  const shapes = [new Set<string>(), new Set<string>()];
  for (const [team, id] of ids.entries()) {
    for (let n = 0; n < 15; n++) {
      [player(id, n), guardian(n, team)].forEach(({ geometry }, i) => {
        const vertices = geometry.getAttribute("position").array;
        const hash = createHash("sha256")
          .update(new Uint8Array(vertices.buffer, vertices.byteOffset, vertices.byteLength))
          .digest("hex");
        shapes[i].add(hash);
        geometry.dispose();
      });
    }
  }
  assert.deepEqual(
    shapes.map((s) => s.size),
    [270, 270],
    "Repeated 3D forms without paint (players, guardians)",
  );
}
// Evaluate the directions supplied to the hand, independently of the
// specialist pilot. Guide the stick, press on an action cue, and tap again
// for the three games where the same gesture can be repeated in place.
function checkHint(s: Run, hz: number, lag: number) {
  const pending: ReturnType<typeof idle>[] = [];
  let down = false;
  const repeat = ["honda", "piedras", "neon"].includes(s.id);
  for (let i = 0; i < hz * 400 && !s.ended; i++) {
    const h = s.hint();
    pending.push({
      aim: true,
      x: h.x,
      z: h.z,
      fire: h.action,
      down: (h.action && !down) || (repeat && i % Math.round(hz * 0.83) === 0),
    });
    down = h.action;
    const u = pending.length > lag ? pending.shift()! : idle();
    if (u.down) s.trigger(u.x, u.z);
    s.step(1 / hz, u);
  }
  assert(s.won, "Guide missed " + s.id + " " + s.map.level + " at " + hz + " Hz with " + lag + " frames of delay");
}
function test() {
  checkCast();
  for (let level = 1; level <= 15; level++) {
    const tunnel = new Run("tunel", level),
      rescue = new Run("defensor", level);
    const distances = new Set<number>();
    for (let hit = 1; hit < 10; hit++) {
      const a = tunnel.target.vx;
      tunnel.hits = rescue.hits = hit;
      tunnel.next();
      rescue.next();
      distances.add(rescue.target.z);
      assert(Math.cos(a - tunnel.target.vx) < 0.68, "Tunnel targets repeat under a stationary shot");
    }
    assert(distances.size >= 4, "Every rescue spawns on the same row");
  }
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
      for (const lag of [0, 12]) checkHint(new Run(id, n, true), 30, lag);
      if (id === "selva" || id === "aventura") {
        for (const hz of [20, 60]) checkHint(new Run(id, n, true), hz, Math.round(hz * 0.35));
      }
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
