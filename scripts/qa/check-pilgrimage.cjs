// Run with the Palabra root as the current directory.
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const ts = require("typescript");
function compile(file) {
  const src = fs.readFileSync(
    path.resolve("src/quest/games", file + ".ts"),
    "utf8",
  );
  const dest = ts.transpile(src, {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.CommonJS,
  });
  const e = {};
  Function("exports", dest)(e);
  return e;
}
const { journey, chapters, relicRule } = compile("pilgrimage"),
  { trial } = compile("trials");
let seed = 43;
const next = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const routes = Object.fromEntries(
  Array.from(
    fs
      .readFileSync("src/quest/games/expedition.ts", "utf8")
      .split("const routes:")[1]
      .split("};")[0]
      .matchAll(/(\w+): (\d+),/g),
    (m) => [m[1], Number(m[2])],
  ),
);
assert.equal(Object.keys(routes).length, 55);
const powers = new Set(),
  actions = new Set(),
  guides = new Set(),
  paths = new Set(),
  signs = new Set(),
  reg = new Set(),
  finalNames = new Set(),
  finalSilhouettes = new Set(),
  places = new Set();
for (const id of Object.keys(chapters)) {
  const route = routes[id];
  assert.ok(Number.isInteger(route), id);
  const campaign = [], areas = new Set(), gifts = new Set();
  for (let i = 1; i < 11; i++) {
    const a = journey(id, route, i);
    assert.ok(!areas.has(a.area), id + " repeats a landscape within its ten levels");
    assert.ok(!gifts.has(a.gift), id + " repeats a challenge within its ten levels");
    areas.add(a.area);
    gifts.add(a.gift);
    places.add(a.place);
    powers.add(a.power);
    if (i < 10) {
      reg.add(a.boss);
      campaign.push(a.moves[0]);
      continue;
    }
    assert.equal(new Set(campaign).size, 9);
    assert.ok(
      a.moves.every((m) => campaign.includes(m)),
      id,
    );
    finalNames.add(a.boss);
    finalSilhouettes.add(a.family + ":" + a.organ);
    actions.add(a.moves.join(","));
    paths.add(JSON.stringify(a.profile));
  }
  const guide = relicRule(route);
  guides.add(guide.guide);
  let reached = 0;
  const t = trial(id);
  signs.add(t.tip);
  // Exercise predicate boundary cases with mixed horizontal, vertical,
  // diagonal and stationary input traces. No full-game claims from this.
  for (let r = 0; r < 5000 && !reached; r++) {
    let x = 55 + 610 * next(),
      y = 490 + 405 * next();
    t.reset(x, y);
    const n = 1 + Math.floor(next() * 6);
    for (let j = 0; j < n; j++) {
      const a = next() < 0.25 ? x : 55 + 610 * next(),
        b = next() < 0.25 ? y : 490 + 405 * next();
      const steps = Math.ceil(Math.hypot(a - x, b - y) / 11) + 1;
      for (let k = 1; k <= steps; k++)
        t.step(
          x + ((a - x) * k) / steps,
          y + ((b - y) * k) / steps,
          a,
          b,
          1 / 60,
        );
      x = a;
      y = b;
      if (next() < 0.45) t.blue();
      if (next() < 0.6) for (let k = 0; k < 15; k++) t.step(x, y, x, y, 1 / 60);
    }
    if (t.ready()) reached++;
  }
  assert.ok(reached, id);
  console.log("PASS", id, t.tip);
}
assert.deepEqual(
  [reg.size, actions.size, paths.size, signs.size, guides.size, powers.size],
  [150, 55, 55, 55, 55, 550],
);

assert.equal(finalNames.size, 55);
assert.equal(finalSilhouettes.size, 55);
assert.equal(places.size, 550);
console.log("PASS 150 standard guardian names, 55 final identities and silhouettes, 550 place and power assignments");
