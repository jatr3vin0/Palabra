import assert from "node:assert/strict";
import { Run, idle } from "../../src/quest/worlds/run";
import { FlightQuality } from "../../src/quest/worlds/performance";
import { ids } from "../../src/quest/worlds/chart";
import { drive } from "./worlds-input";

// Hit the actual cue and lift the finger before contact. A one-frame
// paddle animation by itself says nothing about returning the ball.
import { checkPlay } from "./worlds-play";
export function checkRepairs() {
  checkPlay();
  const failures: string[] = [];
  for (const hz of [20, 30, 60, 120])
    for (const gentle of [true, false])
      for (let n = 1; n <= 15; n++) {
        const s = new Run("flipper", n, gentle);
        let cue = false,
          at = -1;
        for (let i = 0; i < hz * 42 && !s.total; i++) {
          if (s.flipCue && !cue) at = i + Math.round(hz * 0.22);
          cue = s.flipCue;
          const u = {
            ...idle(),
            fire: i >= at && at >= 0 && i - at < Math.max(1, Math.round(hz * 0.08)),
            down: i === at,
          };
          if (u.down) s.trigger(0, 10);
          s.step(1 / hz, u);
        }
        if (!s.total) failures.push("quick press " + hz + " " + n + " " + gentle);
      }
  for (const id of ids)
    for (const gentle of [true, false]) {
      const r = new Run(id, 1, gentle);
      r.t = 5;
      for (let i = 0; i < 60 && !r.ended; i++) {
        r.inv = 0;
        r.strike();
      }
      if (!r.lost || r.hearts !== 0) failures.push("immortal " + id);
    }
  // Holding cover is a position, not a perfectly stationary pointer.
  for (const id of ids) {
    for (let level = 1; level <= 15; level++) {
      const r = new Run(id, level, true);
      if (r.map.rule !== 6) continue;
      r.stage = 1;
      r.age = 14;
      r.step(1 / 30, idle());
      for (let frame = 0; frame < 240 && r.duel.active; frame++) {
        const g = r.duel.target;
        const jitter = Math.floor(frame / 3) % 2 ? 0.31 : -0.31;
        r.step(1 / 30, { ...idle(), aim: true, x: g.x + jitter, z: g.z - jitter });
      }
      assert(!r.duel.active && !r.lost, id + " ordinary hand drift broke cover");
    }
  }
  // Actually play the three different interceptions with a short reaction
  // delay. The same gesture must not complete all three in a mission.
  const combinations = new Set<string>();
  for (const id of ids)
    for (let n = 1; n <= 15; n++) {
      const r = new Run(id, n, false);
      const order: number[] = [];
      for (const stage of [1, 3, 4]) {
        r.stage = stage;
        r.age = 14;
        r.step(1 / 30, idle());
        order.push(r.duel.style);
        const queue: ReturnType<typeof idle>[] = [];
        let last = false;
        for (let frame = 0; frame < 810 && r.duel.active && !r.ended; frame++) {
          const h = r.hint();
          queue.push({ aim: true, x: h.x, z: h.z, down: h.action && !last, fire: h.action && !last });
          last = h.action;
          r.step(1 / 30, queue.length > 9 ? queue.shift()! : idle());
        }
        assert(!r.lost && !r.duel.active, id + " " + n + " missed " + r.duel.style);
      }
      assert.equal(new Set(order).size, 3, "Repeated challenge in " + id + " " + n);
      combinations.add(order.join("/"));
    }
  assert.equal(combinations.size, 270);
  // Isolate the sport. Winning the guardian maneuvers must not conceal
  // an entire course completed by sweeping or tapping one spot on repeat.
  const automatic: string[] = [];
  for (const id of ids)
    for (let n = 1; n <= 15; n++)
      for (let style = 0; style < 6; style++) {
        const s = new Run(id, n, style % 2 === 0, 7513 + n);
        for (let j = 0; j < 14000 && !s.ended; j++) {
          const u = s.duel.active
            ? drive(s)
            : {
                ...idle(),
                aim: true,
                x: style > 3 ? 0 : 4 * Math.sin(s.t * 1.1),
                z: style < 2 ? 10 : 6.5,
                fire: style < 2,
                down: j % (style < 2 ? 19 : 11) === 0,
              };
          if (u.down) s.trigger(u.x, u.z);
          s.step(1 / 30, u);
        }
        if (!s.lost) automatic.push([id, n, style].join("/"));
      }
  console.log("Blind sport wins or hangs", automatic.length);
  assert.deepEqual(automatic, []);
  const q = new FlightQuality();
  for (let i = 0; i < 142; i++) q.frame(50 * i);
  if (q.tier !== 3) failures.push("slow");
  for (let i = 0; i < 2000; i++) q.frame(7100 + i * 16, false);
  if (q.tier !== 3) failures.push("static word screen raised resolution");
  for (let i = 0; i < 2000; i++) q.frame(39100 + i * 16);
  if (Number(q.tier) !== 0) failures.push("never restored");
  for (const kind of ["quick", "immortal", "static", "slow", "never"])
    console.log(kind, failures.filter((f) => f.startsWith(kind)).length);
  assert.deepEqual(failures.slice(0, 6), []);
}
if (import.meta.main) checkRepairs();
