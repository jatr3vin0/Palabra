// Contract tests use isolated sessions. Run from the repository root with
// NODE_PATH=$(npm root -g) node scripts/qa/check-caravan.cjs
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const ts = require("typescript");
function compile(name, dependencies = {}) {
  const src = fs.readFileSync(
    path.resolve("src/quest/games", name + ".ts"),
    "utf8",
  );
  const code = ts.transpile(src, {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.CommonJS,
  });
  const exports = {};
  Function(
    "exports",
    "require",
    code,
  )(exports, (id) => {
    assert.ok(dependencies[id], id);
    return dependencies[id];
  });
  return exports;
}
const events = compile("pilgrimageEvents");
const surge = compile("surge");
const road = compile("passport");
const lib = compile("caravan", {
  "./passport": road,
  "../store": { S: () => ({ muted: true }) },
  "./field": {},
  "./insignia": { insignia: () => () => {} },
  "./surge": surge,
  "./pilgrimageEvents": events,
});
const ids = Object.keys(events.omens);
assert.deepEqual(ids.sort(), Object.keys(surge.specials).sort());
assert.equal(ids.length, 55);
assert.equal(new Set(Object.values(events.omens).map((m) => m[0])).size, 55);
for (let v = 0; v < 4; v++) {
  const curve = Array.from({ length: 180 }, (_, i) =>
    lib.waveRate(i, v, false),
  );
  assert.ok(curve.slice(0, 15).every((x) => x < 1));
  assert.ok(Math.max(...curve.slice(120)) > Math.max(...curve.slice(0, 60)));
  assert.ok(curve.filter((x, i) => x > curve[i - 1]).length >= 6);
}
const win = { win: true, stars: 3 };
for (const id of ids) {
  let activations = 0;
  const ctx = { goal: 20, progress: 0, lives: 3, fx: {}, sfx: () => {} };
  surge.onSurge(ctx, () => activations++);
  lib.selectPlayer(0);
  const run = lib.startRun(ctx, id, 1, true);
  const left = run.stats().countdown;
  assert.ok(left >= 300 && left <= 600);
  const variants = new Set([run.stats().variant]);
  const amounts = [];
  for (let i = 0; i < 20; i++) {
    const before = run.stats().points;
    run.match(true, "luz", false);
    run.tick(0.51, false);
    assert.equal(run.stats().points, before);
    run.tick(0.18, false);
    amounts.push(run.stats().points - before);
  }
  const a = run.stats();
  assert.equal(a.rare, 5);
  assert.equal(a.gold, 1);
  assert.equal(a.high, 20);
  assert.ok(Math.max(...amounts) > 100);
  run.match(false, "", false);
  run.match(true, "", true);
  assert.equal(run.stats().chain, 0);
  assert.equal(run.stats().points, a.points);
  run.tick(left - run.stats().elapsed + 0.01, false);
  run.tick(7, false);
  assert.equal(activations, 2);
  assert.equal(run.stats().eventCount, 1);
  const one = run.finish(win);
  assert.ok(one.record && one.mark.gold === 1);
  const faster = lib.startRun(ctx, id, 1, true);
  variants.add(faster.stats().variant);
  for (let i = 0; i < 20; i++) {
    faster.match(true, "luz", false);
    faster.tick(0.7, false);
  }
  const best = faster.finish(win);
  assert.ok(best.record && best.old === one.mark.points);
  const third = lib.startRun(ctx, id, 1, true);
  variants.add(third.stats().variant);
  assert.equal(variants.size, 3);
  lib.selectPlayer(1);
  const friend = lib.startRun(ctx, id, 1, true);
  friend.tick(30, false);
  const second = friend.finish(win);
  assert.equal(second.rank, 1);
  assert.equal(second.above.slot, 0);
  assert.equal(
    lib
      .startRun(ctx, id, 2, true)
      .finish(win)
      .board.some((b) => b.slot === 0),
    false,
  );
  lib.launchRemix(() => {
    const m = lib.startRun(ctx, id, 1, true);
    assert.ok(m.remix);
    assert.ok(!m.finish(win).board.some((b) => b.slot === 0));
  });
  assert.ok(!lib.startRun(ctx, id, 1, true).remix);
  console.log(
    "PASS",
    id,
    a.event,
    "14/5/1",
    variants.size,
    "variants",
    activations,
    "waves",
  );
}

// Cards persist across scenes, including losses. No simulated clock or network needed.
const rotated = new Set();
for (let day = 1; day <= 40; day++) {
  const picks = road.featured(new Date(2026, 0, day));
  assert.equal(new Set(picks).size, 3);
  for (const pick of picks) rotated.add(pick);
}
assert.deepEqual([...rotated].sort(), ids);
const vault = new Map();
const openBook = (slot, id) =>
  road.passport(
    slot,
    id,
    (k) => vault.get(k),
    (k, v) => vault.set(k, v),
    () => 0,
  );
const firstBook = openBook(0, "carrera");
assert.equal(firstBook.collect("", ""), "");
assert.equal(firstBook.collect("luz", "light"), "New card");
assert.equal(firstBook.collect("luz", "light"), "");
const visit = openBook(0, "parejas");
assert.equal(visit.collect("luz", "light"), "Bridge");
assert.equal(visit.collect("luz", "light"), "");
assert.equal(visit.collect("luz", "light"), "");
assert.equal(visit.summary().untilCache, 1);
const third = openBook(0, "capsulas");
assert.equal(third.collect("luz", "light"), "Cache");
const summary = third.summary();
assert.equal(
  summary.miles,
  2 * firstBook.factor + 3 * visit.factor + third.factor + 5 + 2,
);
assert.equal(summary.cards.length, 1);
assert.equal(summary.cards[0].visits, 6);
assert.equal(summary.bridges, 1);
assert.equal(openBook(1, "capsulas").summary().miles, 0);
for (let i = 0; i < 120; i++) third.collect("luz", "light");
assert.ok(third.summary().stage >= 1);
assert.equal(third.summary().caches, 21);
const sample = { goal: 3, progress: 0, lives: 1, sfx: () => {}, fx: {} };
lib.selectPlayer(4);
const origin = lib.startRun(sample, "carrera", 1, true);
origin.match(false, "casa", false, "house");
origin.match(true, "casa", true, "house");
origin.match(true, "luz", false, "light");
const lost = origin.finish({ win: false, stars: 0 });
assert.equal(lost.road.cards.length, 1);
assert.equal(lost.road.uses, 1);
const destination = lib.startRun(sample, "parejas", 1, true);
destination.match(true, "luz", false, "light");
destination.tick(0.7, false);
assert.equal(destination.finish(win).road.crossed, 1);
console.log(
  "PASS shared album, unassisted matches, route, cache, profile isolation and rotation",
);
