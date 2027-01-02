import { position, restore } from "../../src/quest/worlds/checkpoint";
import { deepStrictEqual } from "node:assert";
import { opening, powers, tasks } from "../../src/quest/worlds/guidance";
import { Run, idle } from "../../src/quest/worlds/run";
import { drive } from "./worlds-input";
import { ids } from "../../src/quest/worlds/chart";
import { readFileSync } from "node:fs";
const read = (p: string) => readFileSync("src/quest/" + p, "utf8");
import { journeyWorld, nextMission, stamp } from "../../src/quest/worlds/chart";
import { boards } from "../../src/quest/games/relief";
import { stationGames } from "../../src/quest/kits";
import { STATIONS } from "../../src/quest/stations";
import { strict as assert } from "node:assert";
assert.equal(boards.size, 24);
// Every campaign unlocks independently. Old out-of-order stars cannot bridge a gap.
for (const id of ids) {
  const won: Record<string, number> = { [stamp(id, 15)]: 3 };
  for (let n = 1; n <= 15; n++) {
    assert.equal(nextMission(id, won), n);
    won[stamp(id, n)] = 1;
    assert.equal(nextMission(id, won), Math.min(n + 1, 15));
    assert.equal(nextMission(ids.find(other => other !== id)!, won), 1);
    assert.equal(nextMission(id, {}), 1);
  }
}
const moving = new Set(ids);
for (const game of boards) assert(!moving.has(game as typeof ids[number]));
for (const game of [...ids, ...boards, ...STATIONS.flatMap(stationGames)])
  for (let level = 1; level <= (game === "aventura" ? 32 : 10); level++) {
    const entry = journeyWorld(game, level);
    assert.equal(!!entry, moving.has(game as typeof ids[number]), game);
    if (entry) {
      assert.equal(entry.id, game);
      assert.equal(entry.level, 1 + ((level - 1) % 15));
      assert.equal(entry.original, level);
    }
  }
assert(read("QuestApp.tsx").includes("<JourneyWorld"));
let fails = 0;
function check(ok: unknown, name: string) {
  if (!ok) fails++;
  console.log(ok ? "ok" : "FAIL", name);
}
const w = read("worlds/Worlds.tsx"),
  v = read("worlds/view.ts"),
  engine = read("engine.ts");
assert(w.includes("e.stop(!!regular && done)") && engine.includes("if (!keepVoice) stopSpeaking()"),
  "A completed journey must not silence the parent result card on engine disposal");
check(w.includes("reviewAnswer(") && engine.includes("reviewAnswer("), "late answer enters session");
check(
  w.includes("ChestReveal") && w.includes("worlds|") && w.includes("winLine("),
  "independent result and chest",
);
check(
  w.includes("@jsxImportSource ~/quest/paint") && w.includes("paintHero("),
  "dressed character and painted controls",
);
check(w.includes("coach(") && w.includes("directive(") && w.includes("reasonFor("), "guardian and outcome cues");
check(w.includes("laneChoice") && w.includes("ArrowLeft"), "control a supply lane");
check(v.includes("canopy") && v.includes("causeway"), "canopy and cliff path");
check(v.includes("forceContextLoss") || w.includes("forceContextLoss"), "release graphics on exit");
check(new Run("laberinto", 8).walls.length > 6, "branching maze");
const ball = new Run("flipper", 1, true);
let dual = false,
  ramp = false;
for (let i = 0; i < 5400 && !ball.ended; i++) {
  const u = drive(ball);
  if (u.down) ball.trigger(u.x, u.z);
  ball.step(1 / 30, u);
  dual ||= !!(ball as any).bonusBall;
  ramp ||= (ball as any).rampHeight > 0;
}
check(dual && ramp, "timed return activates ramp and multiball");
check(!engine.includes("mounting(this.def.id) ? 18"), "varied board breaks");
check(!read("games/frost.ts").includes("plinth(g,a.left,a.y+20"), "snow platform is joined");
check(!read("games/burrow.ts").includes("token(g,39,x,y,75"), "falling stone model");
check(!read("games/belfry.ts").includes("token(g,31,x,y,116"), "full plane");
check(!read("games/depot.ts").includes("plinth(g,x-45,y-45,90,83,1,10)"), "single piece on depot walls");
for (const id of ids) {
  const a = new Run(id, 1, true);
  for (let i = 0; i < 200; i++) a.step(1 / 30, drive(a));
  check(!a.danger.length && a.raid.age === 0, id + " gentle opening");
}
for (const id of ids)
  for (let level = 1; level <= 15; level++) {
    const gentle = level % 2 !== 0;
    const a = new Run(id, level, gentle, 785);
    for (let i = 0; i < 1800 && !a.ended; i++) {
      const u = drive(a);
      if (u.down) a.trigger(u.x, u.z);
      a.step(1 / 30, u);
      if (a.duel.active && a.duel.elapsed > 1.3) break;
    }
    if (a.ended) {
      check(false, id + " ended before save " + level);
      continue;
    }
    a.releaseControls();
    const b = restore(position(a), id, level, gentle);
    for (let i = 0; i < 45; i++) {
      const u = drive(a);
      if (u.down) {
        a.trigger(u.x, u.z);
        b.trigger(u.x, u.z);
      }
      b.step(1 / 30, { ...u });
      a.step(1 / 30, u);
    }
    deepStrictEqual(JSON.parse(position(b)), JSON.parse(position(a)), id + " diverged at " + level);
    check(true, "restore " + id + " " + level);
  }
// Flight 1, last interception. The player can hold the shield before green
// while steering, or tap each marked circle and lift immediately.
for (const hz of [20, 30, 60]) for (const gentle of [true, false]) {
  const start = () => {
    const r = new Run("aviones", 1, gentle);
    r.stage = 4;
    r.age = 14;
    r.step(1 / hz, idle());
    assert.equal(r.duel.mode, 10);
    return r;
  };
  const held = start();
  for (let j = 0; j < hz * 12 && held.duel.active; j++) {
    const g = held.duel.target;
    held.step(1 / hz, { ...idle(), aim: true, x: g.x, z: g.z, fire: true });
  }
  assert.equal(held.duel.part, 3, "holding the shield through green must work");
  const tap = start();
  assert.equal(tap.duel.tapRing(3, 9), false);
  assert.equal(tap.duel.tapRing(-2.8, 2), false);
  for (let j = 0; j < hz * 4; j++) tap.step(1 / hz, idle());
  assert.equal(tap.duel.part, 0);
  for (let step = 0; step < 3; step++) {
    const d = tap.duel;
    assert.equal(d.tapRing(d.target.x + 0.3, d.z + 0.4), true);
    assert.equal(d.part, step);
    for (let j = 0; j < hz * 4 && d.active; j++) tap.step(1 / hz, idle());
    assert.equal(d.part, step + 1, "one tap blocks exactly once");
  }
  assert(!tap.lost && !tap.duel.active);
  const away = start();
  for (let j = 0; j < hz * 26 && !away.lost; j++) away.step(1 / hz, { ...idle(), fire: true });
  assert(away.lost && !away.duel.part, "the shield alone cannot play for you");
}
check(true, "phone shield timing and one ring per block");
const clips = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
const script = [
  ...Object.values(opening),
  ...tasks.map((t) => t[1]),
  ...powers,
  "sin tiempo sin vida lleva al barco toca ahora centro dispara",
];
for (const word of script.join(" ").split(" "))
  if (!clips[word]) throw Error("missing spoken instruction " + word);
if (tasks.length !== 14 || ids.some((k) => !opening[k])) throw Error("missing instruction");
if (fails) process.exit(1);
