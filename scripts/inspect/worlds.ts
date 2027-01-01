import assert from "node:assert/strict";
import { RadioClock } from "../../src/quest/worlds/radio";
import { Run, idle } from "../../src/quest/worlds/run";
import { ids, maps } from "../../src/quest/worlds/chart";
import { checkRepairs } from "./worlds-repairs";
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
// Replay exactly the stick and action stream that won each mission into
// both neighbours, on the same clock and seed. Some skill carries over.
// These fixed trials compare complete runs. Even a one-way success on either
// seed is cause to look again. Only a real player can judge the experience.
function compareNeighbours(seed: number) {
  let total = 0;
  const exceptions: string[] = [];
  for (const id of ids)
    for (const gentle of [true, false]) {
      const wins = new Set<string>();
      const advance = (game: Run, input: ReturnType<typeof idle>) => {
        if (game.ended) return;
        if (input.down) game.trigger(input.x, input.z);
        game.step(1 / 30, input);
      };
      for (let n = 1; n <= 15; n++) {
        const make = (m: number) => new Run(id, m, gentle, seed);
        const original = make(n),
          others = [n - 1, n + 1].filter((m) => m >= 1 && m <= 15).map(make);
        for (let j = 0; j < 12300 && !original.ended; j++) {
          const input = drive(original);
          advance(original, input);
          for (const target of others) advance(target, input);
        }
        assert(original.won, "Could not record " + id + " " + n);
        for (const target of others) {
          total++;
          // The last input ends with the recorded mission. No help after it.
          while (!target.ended && target.t < 406) advance(target, idle());
          if (!target.won) continue;
          const m = target.map.level;
          exceptions.push(id + " " + (gentle ? "gentle " : "fast ") + n + "→" + m);
          assert(!wins.has(m + "-" + n), "Interchangeable play: " + id + " " + n + " and " + m);
          wins.add(n + "-" + m);
        }
      }
      assert(wins.size < 4, "Repeated route in " + id + ": " + [...wins].join(", "));
    }
  assert.equal(total, 1008);
  console.error("Neighbour replays won", exceptions.length, "of", total, "seed", seed, exceptions.join(", "));
  assert.deepEqual(exceptions, [], "A whole recorded win worked on another mission");
}
// Check every interruption against the physical simulation clock, from
// first launch through late recalls, at each tested refresh rate.
function monitor(s: Run, hz: number) {
  const clock = new RadioClock(s);
  let previous = 0, blocked = false, count = 0;
  return {
    frame() {
      const now = s.t + s.duel.elapsed;
      if (s.duel.blocking && now - previous >= 14) blocked = true;
      if (!clock.ready(s)) return;
      assert(!s.duel.blocking && now - previous >= 15.99, s.id + " early radio " + (now - previous));
      assert(blocked || now - previous <= 16.001 + 1/hz, s.id + " late radio " + (now - previous));
      previous = now;
      blocked = false;
      count++;
    },
    finish() {
      assert(count >= 12, s.id + " too few calls " + count);
    },
  };
}
function test() {
  // A swing released too late still overlapped a gem on the next frame.
  // A stone aimed several metres beyond the sentry scored while overhead.
  const catches = [];
  for (const [id, n, frames] of [
    ["selva", 1, 42],
    ["honda", 2, 95],
  ] as const) {
    const s = new Run(id, n, true);
    for (let i = 0; i < frames; i++) s.step(1 / 30, idle());
    s.trigger(s.target.x, s.target.z - 3.6);
    s.step(1 / 30, idle());
    if (id === "selva") assert(!s.latched && Math.abs(s.vx) <= 0.5);
    for (let i = 0; i < 24; i++) s.step(1 / 30, idle());
    catches.push(s.total);
  }
  assert.deepEqual(catches, [0, 0], "Misses credited as hits in the jungle or sling");
  for (const seed of [25493, 981163]) compareNeighbours(seed);
  checkCast();
  checkRepairs();
  // The original test missed players constantly sweeping and mashing.
  // Use legal stick and action input, never inspect or follow an objective.
  for (const id of ids)
    for (let n = 1; n <= 15; n++)
      for (let style = 0; style < 4; style++) {
        const s = new Run(id, n, style % 2 === 0, 135 + style * 296357);
        for (let j = 0; j < 12000 && !s.ended; j++) {
          const u = {
            ...idle(),
            aim: true,
            x: 4 * Math.sin(s.t * 1.1),
            z: 10,
            fire: style > 1,
            down: style > 1 && j % 19 === 0,
          };
          if (u.down) s.trigger(u.x, u.z);
          s.step(1 / 30, u);
        }
        assert(s.lost, "Blind sweep cleared " + id + " " + n + " " + style);
      }
  // Give the helpless player control back even on a crowded pinball table.
  for (const hz of [20, 30, 60]) {
    const pin = new Run("flipper", 9);
    for (let i = 0; i < 380 * hz && !pin.ended; i++) {
      const u = drive(pin);
      pin.step(1 / hz, u);
      assert(pin.loft < 7, "Pinball never came back to the flippers");
    }
  }
  // Same controls and same situation. A late departure must actually
  // trigger damage, a dodge must escape it, and a retry must be able to
  // change the attacking side. No score for a successful dodge alone.
  const sides = new Set<number>();
  for (const seed of [1, 47, 92, 271, 905, 120777])
    for (const dodge of [true, false]) {
      const s = new Run("aviones", 1, true, seed);
      s.inv = 0; // isolated encounter, skip spawn immunity without running the rest of the sport
      for (let j = 0; j < 196; j++) {
        if (s.raid.active) sides.add(s.raid.side);
        s.raid.step(s, 1 / 30, idle());
        s.t = s.age = (j + 1) / 30;
        if (s.raid.active && dodge) s.x = 3.2;
      }
      assert.equal(s.damage, dodge ? 0 : 1);
      assert.equal(s.total, 0);
    }
  assert.equal(sides.size, 2);
  // Inspect actual attacks, target timing and motion, independent of the
  // chart names, colours, actors, level number and quota.
  const weapons = new Set<string>();
  for (const id of ids) {
    const styles = new Set<string>(),
      routes = new Set<string>();
    let previous = 0,
      lastWarning = Infinity;
    for (let n = 1; n <= 15; n++) {
      const s = new Run(id, n, true, 739);
      assert(s.difficulty > previous && s.difficulty - previous < (n === 1 ? 1 : 0.03));
      previous = s.difficulty;
      const curve: number[] = [];
      for (let i = 0; i < 103; i++) {
        s.step(1 / 30, idle());
        if (i % 10 === 0) curve.push(Math.round(s.current * 10));
      }
      assert(s.raid.active && s.raid.locks.length > 0, id + " " + n + " has no encounter");
      routes.add(curve.join(","));
      styles.add(s.raid.locks.map((b) => b.effect).join(","));
      assert(s.raid.warning < lastWarning && s.raid.warning > 2.29, "Reversed or too short warning");
      lastWarning = s.raid.warning;
      assert(s.raid.strikes === 0);
      if (id === "aviones") {
        s.trigger(s.x, s.z);
        s.step(1 / 30, { ...idle(), down: true });
        const rack = s.shots
          .filter((b) => b.kind >= 20)
          .map((b) => [b.x, b.z, b.vx, b.vz].map((x) => Math.round(x * 10)));
        assert(rack.length || s.block > 0);
        weapons.add(JSON.stringify(rack));
      }
    }
    assert.equal(styles.size, 15, id + " repeats an opening attack");
    assert.equal(routes.size, 15, id + " repeats a motion pattern");
  }
  assert.equal(weapons.size, 15, "Repeated wing action");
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
  // Same catch at the two neighbouring tables. One traps the ball
  // until the player releases and presses again. The other plays on.
  for (const hz of [20, 30, 60, 120]) {
    const hit = { ...idle(), fire: true };
    for (const n of [6, 7]) {
      const table = new Run("flipper", n, true);
      Object.assign(table.ball, { x: 1, z: 9.64, vx: 0, vz: 4 });
      table.trigger(0, 10);
      table.step(1 / hz, hit);
      assert.equal(table.returns, 1);
      if (n === 7) {
        assert(!table.magnet && table.ball.vz < 0);
        continue;
      }
      assert(table.magnet && !table.flipCue);
      for (let i = 0; i < hz / 2; i++) table.step(1 / hz, hit);
      assert(table.flipCue && table.ball.vz === 0 && table.total === 0);
      table.step(1 / hz, idle());
      const lit = table.litPin;
      table.step(1 / hz, hit);
      // The bank moves during this tick. Verify the same bumper at launch.
      const p = table.bumper(lit);
      assert(!table.magnet && table.ball.vz < 0);
      assert(Math.abs(table.ball.vx * (p.z - table.ball.z) - table.ball.vz * (p.x - table.ball.x)) < 0.001);
    }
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
      // A late turn at a fork used to send the player back and forth.
      for (const hz of [20, 30, 60]) {
        const delays = id === "laberinto" ? [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5] : hz === 30 ? [0.4] : [0.35];
        if (hz === 30) checkHint(new Run(id, n, true), hz, 0);
        for (const delay of delays) checkHint(new Run(id, n, true), hz, Math.round(hz * delay));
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
      const radio = monitor(s, 30);
      for (let i = 0; i < 12000 && !s.ended; i++) {
        radio.frame();
        const u = drive(s);
        if (u.down) s.trigger(u.x, u.z);
        s.step(dt, u);
        if (!none.ended) none.step(dt, idle());
        assert(Number.isFinite(s.x + s.z + s.y + s.vz + s.vx) && s.shots.length <= 20 && s.danger.length <= 25);
      }
      radio.finish();
      // Older phone in low power mode and a 60 Hz player on the easier setting.
      for (const hz of [20, 60]) {
        const easy = new Run(id, n, true);
        const gentleRadio = monitor(easy, hz);
        for (let i = 0; i < hz * 400 && !easy.ended; i++) {
          gentleRadio.frame();
          const u = drive(easy);
          if (u.down) easy.trigger(u.x, u.z);
          easy.step(1 / hz, u);
        }
        gentleRadio.finish();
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
