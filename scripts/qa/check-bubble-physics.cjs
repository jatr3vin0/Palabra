// White-box probes against the production closure with deterministic starting positions.
// No test interface is compiled into the game. Browser checks cover the actual controls.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const file = fs.readFileSync("src/quest/games/burbujas.ts", "utf8");
const definitions = {};
new Function("exports", ts.transpileModule(
  fs.readFileSync("src/quest/games/bubbleWells.ts", "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText)(definitions);
const start = file.indexOf("const R = 30"),
  end = file.indexOf("const scene = {\n      foamKit:");
assert(start > 0 && end > start);
const travel = {};
new Function("exports", ts.transpileModule(
  fs.readFileSync("src/quest/games/bubbleFlight.ts", "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText)(travel);
const code = ts.transpileModule(
  file.slice(start, end) +
    `
return {
 fixed(){board=[];depth=0;rain=0;gold=false;special=-1;shot.k=0;shot.event="board";charge=0;shot.x=360;shot.y=264;shot.impact=null;shot.bank=0;shot.thread=false;drops=[];fuse=0;freeze=0;loose=0;favor=false},
 position,burn,add,attach,resolve,shot,detach,awardDrop,gate,form,scaffold,update,pressure,overflow,spawn,trace,launch,advance,sendWall,send,
 claimFavor, prime(){charge=2},
 setStage(n){stage=n},versus(){mode="duelo"},protect(){prisoner=true},align(k){shot.k=k},ice(){special=1},
 read(){return {board,drops,score,speech,freeze,depth,gold,bonus,damage,wildEarned,prisoner,free,core,guard,won,rival,wall,canceled,returned,fuse,spark,joint,favor,charge}}
}`,
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
).outputText;
const fixture = new Function(
  "ctx",
  "pattern",
  "rank",
  "T",
  "onSurge",
  "well",
  "favorText",
  "bubbleAdjacent",
  "bubbleStep",
  "driftBubble",
  "pointBubble",
  "const COL=[], winch={lower:()=>false};" + code,
);
let total = 0;
function test(name, fn, level = 1) {
  const nop = () => {},
    ctx = {
      goal: 12,
      progress: 0,
      hits: 0,
      extraCoins: 0,
      round: () => ({}),
      sfx: nop,
      say: nop,
      hurt() {
        this.hits++;
      },
      fx: { burst: nop, popup: nop, confetti: nop },
    };
  const f = fixture(
    ctx,
    level - 1,
    Math.floor((level - 1) / 3),
    new Proxy({}, { get: (_, k) => k }),
    nop,
    definitions.bubbleWells[level - 1],
    "",
    travel.bubbleAdjacent,
    travel.bubbleStep,
    travel.driftBubble,
    travel.pointBubble,
  );
  f.fixed();
  fn(f, ctx);
  console.log("PASS", name);
  total++;
}
function pair(f, v = -1) {
  const b = f.add(0, 3, 0, v);
  f.add(0, 2, 0);
  return b;
}
test("single mark cannot freeze", (f) => {
  f.add(0, 3, 0, 1);
  assert(!f.attach());
  assert.equal(f.read().freeze, 0);
});
test("three activates ten seconds of ice", (f) => {
  pair(f, 1);
  assert(f.attach());
  assert.equal(f.read().freeze, 10);
});
test("blast includes a different color", (f) => {
  pair(f, 0);
  f.add(0, 5, 1);
  f.attach();
  assert.equal(f.read().board.length, 0);
});
test("magnet crosses a gap", (f) => {
  pair(f, 2);
  f.add(0, 8, 0);
  f.attach();
  assert.equal(f.read().board.length, 0);
});
test("heavy matched cluster falls intact", (f) => {
  pair(f, 3);
  f.attach();
  assert.equal(f.read().drops.length, 3);
});
test("armor cracks then breaks", (f) => {
  const a = pair(f);
  a.armor = 2;
  f.attach();
  assert.equal(a.armor, 1);
  assert(f.read().speech.includes("jumpAgain"));
  f.add(0, 2, 0);
  f.attach();
  assert(!f.read().board.includes(a));
});
test("one bank reaches the offset diagonal", (f) => {
  f.add(0, 3, 0);
  f.add(0, 6, 1);
  f.add(1, 5, 0);
  f.shot.bank = 1;
  assert(f.attach());
  assert.equal(f.read().score, 600);
});
test("two banks pierce the entire first cluster", (f) => {
  const a = f.add(2, 4, 1);
  f.add(2, 5, 1);
  const b = f.add(0, 4, 0);
  const s = f.shot;
  f.launch(s, { x: 360, y: 300 });
  s.bank = 2;
  for (let i = 0; i < 200 && !s.event; i++) f.advance(s);
  assert(s.ignore.includes(a));
  assert.equal(s.ignore.length, 2);
  assert.equal(s.impact, b);
});
test("triple bank bursts without a match", (f) => {
  f.add(0, 3, 1);
  f.shot.bank = 3;
  f.attach();
  assert(!f.read().board.length);
});
test("ceiling match restores a row", (f) => {
  pair(f);
  f.pressure();
  f.shot.y += 53;
  f.attach();
  assert.equal(f.read().depth, 0);
});
test("ordered fuse releases anchors only after the last spark", (f, c) => {
  pair(f).chain = 1;
  const b = f.add(0, 7, 2);
  b.chain = 2;
  f.add(0, 8, 2);
  f.add(0, 0, 1);
  f.attach();
  assert.equal(f.read().fuse, 0);
  assert.equal(f.read().spark.path.length, 3);
  const before = f.read().board.length;
  assert.equal(f.burn(0.08), false);
  assert.equal(f.read().board.length, before);
  assert.equal(f.burn(0.09), false);
  assert.equal(f.read().board.length, before - 1);
  assert.equal(f.burn(1), true);
  assert.equal(f.read().fuse, 1);
  f.align(2);
  f.shot.x = 480;
  f.attach();
  const coins = c.extraCoins;
  assert.equal(f.read().fuse, 1);
  assert.equal(f.burn(0.18), false);
  assert(f.read().board.some((b) => b.c === 0));
  assert.equal(c.extraCoins, coins);
  assert.equal(f.burn(1), true);
  assert.equal(c.extraCoins, coins + 3);
  assert.equal(f.read().fuse, 2);
  assert.equal(f.read().board.length, 0);
});
test("wrong order keeps the anchor", (f) => {
  pair(f).chain = 2;
  f.add(0, 8, 1);
  f.attach();
  assert.equal(f.read().fuse, 0);
  assert.equal(f.read().board.length, 1);
  assert(!f.read().spark);
});
test("cage falls by support", (f, c) => {
  f.protect();
  pair(f);
  f.add(1, 2, 1).prison = true;
  f.attach();
  assert(!f.read().prisoner && f.read().wildEarned);
  assert.equal(c.hits, 0);
});
test("direct cage damage forfeits the rescue", (f, c) => {
  f.protect();
  const a = pair(f);
  a.prison = true;
  f.shot.impact = a;
  f.attach();
  assert.equal(c.hits, 1);
  assert(!f.read().wildEarned);
});
function danger(f) {
  for (let i = 0; i < 7; i++) f.add(i, 4, 1);
  f.add(6, 5, 1);
  f.pressure();
  f.overflow();
  assert(f.read().gold);
  assert.equal(f.read().board.length, 8);
  f.shot.y = 688;
  f.shot.x = 390;
}
test("golden miss takes one life", (f, c) => {
  danger(f);
  f.resolve();
  assert.equal(c.hits, 1);
  assert(!f.read().gold);
});
test("golden match saves the line", (f, c) => {
  danger(f);
  f.align(1);
  f.resolve();
  assert.equal(c.hits, 0);
  assert(!f.read().gold);
});
test("avalanche layout has a real support", (f) => {
  f.setStage(2);
  f.form();
  const a = f.read();
  assert(a.joint);
  a.board.splice(a.board.indexOf(a.joint), 1);
  const n = f.detach();
  assert(n >= 20);
  f.awardDrop(n);
  assert(a.speech.includes("bubSlide"));
  assert(f.read().wildEarned);
}, 7);
test("ring doubles drop points", (f) => {
  f.shot.thread = true;
  f.awardDrop(10);
  assert.equal(f.read().score, 5000);
  assert(f.read().speech.includes("bubRain"));
});
test("catch 5 and avoid a cracked drop", (f, c) => {
  const a = f.read();
  a.drops.push({ x: 360, y: 700, vy: 0, k: 0, mass: 5, bad: false });
  f.update(0.01);
  assert.equal(f.read().bonus, 0);
  a.drops.push({ x: 360, y: 700, vy: 0, k: 0, mass: 1, bad: true });
  f.update(0.01);
  assert.equal(c.hits, 1);
});
test("rival intercept and return seam", (f) => {
  f.versus();
  f.send(6);
  for (let i = 0; i < 80; i++) f.update(0.02);
  assert.equal(f.read().canceled, 1);
  assert.equal(f.read().rival, 5);
  f.sendWall();
  f.shot.event = "wall";
  f.align(f.read().wall);
  f.shot.x = 220;
  assert(!f.attach());
  f.shot.x = 360;
  assert(f.attach());
  assert.equal(f.read().returned, 1);
});
test("guardian rejects wrong color and front core hits", (f) => {
  f.gate();
  f.shot.event = "core";
  f.align((f.read().guard + 1) % 3);
  assert(!f.attach());
  for (let i = 0; i < 2; i++) {
    f.align(f.read().guard);
    assert(f.attach());
  }
  assert.equal(f.read().depth, 2);
  f.align(f.read().guard);
  assert(!f.attach());
  f.shot.roof = true;
  f.shot.vy = 150;
  assert(f.attach());
  assert(f.read().won);
});
for (const sign of [-1, 1])
  test("real rear path " + sign, (f) => {
    f.gate();
    f.shot.event = "core";
    for (let i = 0; i < 2; i++) {
      f.align(f.read().guard);
      assert(f.attach());
    }
    assert.equal(f.read().board.length, 0);
    f.trace(f.shot, { x: 360 + sign * 330, y: 712 - 607 / 2 });
    assert(
      f.shot.roof &&
        f.shot.bank === 1 &&
        f.shot.event === "core" &&
        f.shot.y < 375,
    );
    f.align(f.read().guard);
    assert(f.attach());
    assert(f.read().won);
  });
for (const level of [3, 8, 9])
  test(
    "moving impact agrees with future drawn cell " + level,
    (f) => {
      const cage = f.add(2, 3, 0);
      if (level !== 8) cage.prison = true;
      let changed = 0;
      for (let x = 155; x <= 550; x += 5) {
        f.position(cage, 0);
        f.trace(f.shot, { x, y: 370 });
        let hit = false,
          staticHit = false;
        for (let n = 1; n <= 480; n++) {
          const dx = x - 360,
            dy = 370 - 712,
            length = Math.hypot(dx, dy);
          const t = n / 240,
            px = 360 + (dx * 1450 * t) / length,
            py = 712 + (dy * 1450 * t) / length;
          f.position(cage, t);
          if (Math.hypot(px - cage.x, py - cage.y) <= 55) hit = true;
          if (Math.hypot(px - 300, py - 370) <= 55) staticHit = true;
          if (py <= 264) break;
        }
        assert.equal(f.shot.impact === cage, hit);
        if (hit !== staticHit) changed++;
      }
      assert(changed > 0);
    },
    level,
  );
const contours = new Set();
for (let level = 1; level <= 10; level++)
  test("distinct well and one charged favor at level " + level, (f, c) => {
    f.form();
    const contour = f.read().board.map(b => b.r * 9 + b.c).sort((a, b) => a - b);
    assert.equal(new Set(contour).size, contour.length);
    contours.add(contour.join(","));
    const { shot } = definitions.bubbleWells[level - 1];
    if (shot === "bank") f.shot.bank = 1;
    if (shot === "ring") f.shot.thread = true;
    if (shot === "cut") f.awardDrop(3);
    const before = c.extraCoins;
    f.claimFavor(false, false, true);
    assert.equal(f.read().favor, false);
    f.prime();
    f.claimFavor(false, false, false);
    assert.equal(f.read().favor, false);
    f.claimFavor(false, false, true);
    assert.equal(f.read().favor, true);
    assert.equal(c.extraCoins, before + 2);
    assert.equal(c.progress, 0);
    f.claimFavor(false, false, true);
    assert.equal(c.extraCoins, before + 2);
  }, level);
assert.equal(contours.size, 10);
console.log(total, "checks");
