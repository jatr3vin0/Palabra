import assert from "node:assert/strict";
import { Bottle, W, unit, wave } from "../../src/quest/games/wardBoard";
import { clinicPlans } from "../../src/quest/games/clinicPlans";
const fresh = () => new Bottle(1, 0, 0);
const dose = { colors: [0, 1], spot: false, super: false };
{
  const b = fresh();
  b.a[110] = unit(2, "germ");
  b.a[0] = unit(0, "dose", 1);
  b.a[1] = unit(1, "dose", 1);
  b.gravity();
  assert.equal(b.a[101]?.k, 1);
  b.a[100] = null;
  b.gravity();
  assert.equal(b.a[111]?.k, 1);
}
{
  const b = fresh();
  for (const i of [90, 100, 110]) b.a[i] = unit(0, "germ");
  assert.equal(b.land([80], [0], 8, false, dose).kills[0], 3);
  assert.equal(b.remaining(), 0);
  b.a[110] = unit(1, "germ");
  b.a[0] = unit(1);
  const w = wave();
  b.gravity(w);
  assert.equal(w.powder, 1);
}
{
  const b = fresh();
  for (let j = 110; j < 115; j++) b.a[j] = unit(1);
  b.a[116] = unit(2, "germ");
  const w = wave();
  b.settle(w);
  assert.ok(w.vitamin && b.width === 9 && b.remaining() === 1);
  b.a[104] = unit(2);
  b.a[114] = unit(1);
  b.flip();
  assert.ok(b.up);
  assert.equal(b.a[104]?.k, 1);
  assert.equal(b.a[114]?.k, 2);
  assert.equal(b.a[116]?.k, 2);
  b.flip();
  assert.equal(b.a[116]?.k, 2);
}
{
  const b = fresh();
  b.land([110], [0], 5, false, { ...dose, spot: true });
  for (let j = 1; j <= 5; j++) b.land([110 + j], [j % 3], 6, false, dose);
  assert.equal(b.a[110]?.kind, "germ");
}
{
  const b = new Bottle(10, 0, 0, 3);
  for (const [k, hp] of [
    [0, 2],
    [1, 3],
    [0, 2],
    [2, 1],
    [1, 0],
  ]) {
    b.land([93], [k], 7, false, dose);
    assert.equal(b.hp, hp);
    assert.equal(b.a.filter((t) => t?.kind === "core").length, hp ? 4 : 0);
  }
}
{
  const b = fresh();
  for (const j of [110, 111, 112, 113]) b.a[j] = unit(1);
  for (const j of [101, 102, 103, 114]) b.a[j] = unit(2);
  b.a[86] = unit(2, "germ");
  b.a[87] = unit(2, "germ");
  const w = wave();
  b.settle(w);
  assert.equal(w.chain, 2);
  assert.equal(w.antibody, 2);
  assert.ok(!b.a[86] && b.a[87]);
}
{
  const b = fresh();
  b.a[111] = unit(0, "germ");
  b.a[113] = unit(2, "germ");
  b.a[103] = unit(1);
  b.a[115] = unit(1, "germ");
  assert.ok(b.spread(0) && b.a[112]);
  assert.ok(b.spread(1) && b.a[116]);
  assert.ok(b.spread(2) && b.a[103]?.ice);
  b.a[112]!.armor = 1;
  b.hit(112, wave());
  assert.equal(b.a[112]!.armor, 0);
  b.hit(112, wave());
  assert.equal(b.a[112], null);
}
for (let level = 1; level <= 10; level++) {
  const b = new Bottle(level, 0, 12, level % 5 ? 0 : 3);
  assert.equal(b.remaining(), 12 + b.hp);
  assert.ok(!b.matches(wave()));
  assert.ok(!b.a.some((a, i) => a && i % W >= b.width));
}
console.log(
  "PASS links, crush, powder, vitamin, inversion, infection, ordered cores, healing, cascade, nearest antibody, spread, armor and 10 starting boards",
);

const layouts = new Set<string>();
let neighbors = 0;
for (let level = 1; level <= 10; level++) {
  for (let room = 0; room < 3; room++) {
    for (const inverted of [false, true]) {
      const bottle = new Bottle(level, room, 12, room === 2 ? 3 : 0);
      if (inverted) bottle.flip();
      if (!room)
        layouts.add(
          bottle.width +
            " " +
            bottle.a.map((x) => (x?.kind === "wall" ? "X" : "-")).join(""),
        );
      const site = bottle.exposure(level + room);
      assert(site, "no exposed neighbor " + level + " " + room);
      const { parent, source, cell } = site;
      assert.equal(bottle.a[source], parent);
      assert.equal(parent.kind, "germ");
      assert(cell >= 40 && cell % W < bottle.width);
      assert.equal(bottle.a[cell], null);
      assert.equal(
        Math.abs((cell % W) - (source % W)) +
          Math.abs(Math.floor(cell / W) - Math.floor(source / W)),
        1,
      );
      if (room === 2) assert(cell % W !== 3 && cell % W !== 4);
      const n = bottle.remaining();
      assert(bottle.infect(site));
      assert.equal(bottle.remaining(), n + 1);
      assert.equal(bottle.a.at(cell)?.k, parent.k);
      assert(!bottle.infect(site));
      neighbors++;
    }
  }
}
assert.equal(layouts.size, 10);
for (const obstacle of ["wall", "core", "dose", "germ", "junk"] as const) {
  const bottle = fresh();
  bottle.a[110] = unit(0, "germ");
  const site = bottle.exposure(0)!;
  const blocked = unit(1, obstacle);
  bottle.a[site.cell] = blocked;
  assert(!bottle.infect(site));
  assert.equal(bottle.a[site.cell], blocked);
  bottle.a[site.cell] = null;
  bottle.sealed = true;
  assert(!bottle.infect(site));
  assert(!bottle.exposure(0));
  bottle.sealed = false;
  bottle.a[site.source] = null;
  assert(!bottle.infect(site));
}
console.log(
  "PASS",
  layouts.size,
  "profiles,",
  neighbors,
  "adjacent spreads, five obstacles, sealed rooms and stale threats",
);

let activities = 0;
for (let level = 1; level <= 10; level++) {
  for (const inverted of [false, true]) {
    const red = new Bottle(level, 0, 0);
    red.a.fill(null);
    const crawler = unit(0, "germ");
    crawler.armor = 1;
    red.a[111] = crawler;
    red.a[112] = unit(-1, "wall");
    red.a[102] = unit(-1, "wall");
    if (inverted) red.flip();
    const jump = red.germAction(0);
    assert(jump && jump.source === 111 && jump.cell === 110);
    assert.equal(
      red.germAction(0, 0, (_, target) => target === 110),
      undefined,
    );
    assert(red.actOnGerm(jump));
    assert.equal(red.a[110], crawler);
    assert(crawler.armor && red.remaining() === 1);
    assert(!red.actOnGerm(jump));

    const yellow = new Bottle(level, 0, 0);
    yellow.a.fill(null);
    yellow.a[114] = unit(1, "germ");
    if (inverted) yellow.flip();
    const growth = yellow.germAction(1);
    assert(growth && growth.cell === 115);
    assert(yellow.actOnGerm(growth));
    assert.equal(yellow.remaining(), 2);
    assert(!yellow.actOnGerm(growth));

    const blue = new Bottle(level, 0, 0);
    blue.a.fill(null);
    blue.a[115] = unit(2, "germ");
    blue.a[105] = unit(0, "dose");
    if (inverted) blue.flip();
    const freeze = blue.germAction(2);
    assert(freeze && freeze.cell === 105);
    blue.a[105] = unit(0, "dose");
    assert(!blue.actOnGerm(freeze));
    const later = blue.germAction(2);
    assert(later && blue.actOnGerm(later));
    assert.equal(blue.a[105]!.ice, 3);
    assert(!blue.germAction(2));
    activities += 3;
  }
}
console.log(
  `PASS ${activities} timed action fixtures across 10 levels and both gravity directions`,
);

const openings = new Set<string>();
for (let level = 1; level <= 10; level++) {
  const bottle = new Bottle(level, 0, 18);
  const profile = clinicPlans[level - 1];
  assert.equal(profile.depth.length, bottle.width);
  const relief = Array<number>(bottle.width).fill(0);
  for (let i = 0; i < bottle.a.length; i++) {
    if (bottle.a[i]?.kind !== "germ") continue;
    relief[i % W]++;
    if (i < bottle.a.length - W)
      assert(bottle.a[i + W], "the infection must start over supported cells");
  }
  assert.equal(relief.reduce((sum, depth) => sum + depth, 0), 18);
  assert(new Set(relief).size > 1, "the outbreak must leave low and high lanes");
  openings.add(relief.join(","));
}
assert.equal(openings.size, 10);
console.log("PASS ten physically distinct infection contours with the same germ count");
