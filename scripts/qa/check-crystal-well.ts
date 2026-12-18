import assert from "node:assert/strict";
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
