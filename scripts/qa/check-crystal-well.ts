import assert from "node:assert/strict";
import { crystalArena, seedArena } from "../../src/quest/games/crystalArenas";
import {
  C,
  H,
  Well,
  offsets,
  result,
  tile,
} from "../../src/quest/games/crystalWell";
for (let n = 2; n <= 4; n++) {
  const w = new Well();
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) w.a[i * C + j] = tile(1);
  assert.equal(w.fuse(), n);
  assert.equal(w.powers.length, 1);
  const hit = w.land({ cells: [tile(1, true)], diamond: false }, 0, 0);
  assert.equal(hit.size, n);
  assert.equal(hit.hits.length, n * n + 1);
  const b = new Well();
  b.send("square", n * n, 2, 0);
  assert.equal(b.count(), n * n);
  for (let j = 0; j < 5; j++) {
    const a = result();
    b.breakSet(new Set([0]), a);
    assert.ok(!a.hits.length);
    b.thaw(a);
    assert.equal(a.thaw, 4 - j);
  }
  assert.equal(b.a[0]?.ttl, 0);
  if (n > 2) assert.equal(b.a[C + 1]?.ttl, 2);
}
{
  const w = new Well();
  w.a[0] = tile(0);
  w.a[C + 1] = tile(1);
  w.a[C] = tile(1, true);
  w.a[2 * C] = tile(0, true);
  const a = result();
  w.pop(a);
  assert.deepEqual(a.chains, [2, 2]);
  assert.equal(w.count(), 0);
}
for (const p of ["wall", "check", "ring", "stairs", "tower", "fire"] as const) {
  const b = new Well();
  const ids = b.send(p, p === "tower" ? 4 : 8, 2, 2);
  assert.equal(ids.length, b.count());
  assert.ok(ids.every((i) => i < C * H));
  if (p === "ring") {
    assert.ok(!b.a[C + 3] && b.trapped);
    b.land({ cells: [tile(1, true)], diamond: false }, 0, 0);
    assert.ok(b.a[0]?.ttl && !b.trapped);
  }
}
{
  const b = new Well();
  b.send("tower", 1, 2, 3, 0, 1);
  b.a[2] = tile(0);
  const a = b.land({ cells: [tile(0, true)], diamond: false }, 2, 0);
  assert.equal(a.rescue, 3);
  const m = new Well();
  m.send("tower", 1, 2, 3, 0, 1);
  for (let i = 0; i < 4; i++) m.thaw(result());
  const r = m.land({ cells: [tile(0)], diamond: false }, 0, 0);
  assert.equal(r.missed, 1);
  assert.equal(m.count(), 4);
}
{
  const b = new Well();
  b.a[1] = tile(1);
  b.a[2] = tile(1);
  b.a[2]!.ttl = 3;
  const d = { cells: [tile(1)], diamond: true };
  const a = b.land(d, 1, 0, 1);
  assert.ok(a.stolen && !b.a[1] && b.a[2]);
  assert.equal(b.count(), 1);
  b.land(d, 3, 0);
  assert.equal(b.count(), 2);
}
for (let n = 1; n <= 4; n++)
  for (let r = 0; r < 4; r++) assert.equal(new Set(offsets(n, r)).size, n);
console.log(
  "PASS square growth, blast sizes, shell thaw, cascade, shapes, ring capture, rescue, expiry, locked diamond protection, orientations",
);

// Incoming silhouettes must predict the rigid landing, including holes and
// shifted anchors at the right edge. Only a free contact can send it back.
let predicted = 0;
for (const [shape, n] of [
  ["stairs", 6],
  ["check", 6],
  ["wall", 6],
  ["ring", 8],
  ["square", 9],
  ["tower", 4],
] as const) {
  for (let start = 0; start < C; start++) {
    for (let high = 0; high < C; high++) {
      const w = new Well();
      for (let j = 0; j < C; j++) w.a[j] = tile(0);
      w.a[C + high] = tile(1);
      const anchor = w.project(shape, n, start);
      const planned = w.footprint.map((i) => anchor + i);
      const contacts = planned.map((i) => i - C).filter((i) => !!w.a[i]);
      assert.ok(contacts.length);
      const hot = contacts[0],
        target = w.a[hot]!;
      target.k = 2;
      assert.equal(w.rebound(anchor, 2), hot);
      assert.equal(w.rebound(anchor, 3), -1);
      for (const p of [
        { ttl: 3 },
        { lock: 1 },
        { fire: true },
        { reflected: true },
      ]) {
        w.a[hot] = { ...target, ...p };
        assert.equal(w.rebound(anchor, 2), -1);
      }
      w.a[hot] = target;
      assert.deepEqual(w.send(shape, n, 2, start), planned);
      predicted++;
    }
  }
}
console.log("PASS", predicted, "projected landings and rebound checks");

// The gambler's color follows a crystal through gravity and repeated spells.
// Frozen counters join only after thawing. A replacement keeps its own color.
{
  const w = new Well();
  const bottom = tile(1),
    top = tile(2),
    frozen = tile(3);
  w.a[0] = bottom;
  w.a[C] = top;
  w.a[1] = frozen;
  frozen.ttl = 1;
  w.redSpell(true);
  assert.equal(top.k, 0);
  assert.equal(frozen.k, 3);
  w.breakSet(new Set([0]), result());
  assert.equal(w.a[0], top);
  w.land({ cells: [tile(3)], diamond: false }, 0, 0);
  assert.equal(frozen.k, 0);
  assert.equal(w.a[C]?.k, 0);
  w.redSpell(true);
  const forecast = w.clone();
  forecast.redSpell(false);
  assert.equal(forecast.a[C]?.k, 3);
  assert.equal(w.a[C]?.k, 0);
  w.redSpell(false);
  assert.equal(top.k, 2);
  assert.equal(frozen.k, 3);
  assert.equal(w.a[C]?.k, 3);
  assert.equal(w.powers.length, 0);
  w.redSpell(true);
  const burst = w.land({ cells: [tile(1, true)], diamond: false }, 0, 0);
  assert.equal(burst.hits.length, 4);
  w.redSpell(false);
  assert.equal(w.count(), 0);
}
console.log(
  "PASS gambler gravity, replacement, thaw, forecast, repeat and crash",
);
{
  const pair = { cells: [tile(0, true), tile(1)], diamond: false };
  const w = new Well();
  w.a[3] = tile(0);
  assert.equal(w.land(pair, 2, 2).breaker, 3);
  const other = new Well();
  other.a[0] = tile(2, true);
  other.a[1] = tile(2);
  assert.equal(other.land(pair, 2, 0, -1, true).breaker, -1);
}
{
  const w = new Well();
  w.seed(4, 0);
  const adjacent = w.a[C * 3 + 1];
  w.stomp(0, 2);
  assert.equal(w.top(0), 1);
  assert.equal(w.a[0]?.ttl, 3);
  assert.equal(w.a[0]?.k, 2);
  assert.equal(w.a[C * 3 + 1], adjacent);
}

{
  const playerShapes = new Set();
  const rivalShapes = new Set();
  const favors = new Set();
  for (let stage = 0; stage < 10; stage++) {
    const arena = crystalArena(stage);
    const player = new Well();
    const rival = new Well(stage === 3 ? 2 : 4);
    seedArena(player, arena);
    seedArena(rival, arena, true);
    const shape = (well: Well) =>
      Array.from({ length: C }, (_, i) => well.top(i));
    playerShapes.add(shape(player).join("/"));
    rivalShapes.add(shape(rival).join("/"));
    favors.add(arena.favor);
    assert.equal(
      player.count(),
      shape(player).reduce((a, b) => a + b),
    );
    assert.equal(
      rival.count(),
      shape(rival).reduce((a, b) => a + b),
    );
    assert.ok(player.height() <= 4 && rival.height() <= 4);
    const top = player.surface(arena.lane);
    assert.ok(top && !top.ttl);
    const breaker = {
      cells: [tile(top.k, true), tile((top.k + 1) % 4)],
      diamond: false,
    };
    const hit = player.land(breaker, arena.lane, 1);
    assert.equal(hit.breaker, arena.lane, arena.name);
    assert.ok(hit.hits.length >= 2 && !player.overflow);
  }
  assert.equal(playerShapes.size, 10);
  assert.equal(rivalShapes.size, 10);
  assert.equal(favors.size, 10);
  console.log(
    "PASS: ten unique starts on both sides, ten favors, and a legal first break at every marked lane",
  );
}
