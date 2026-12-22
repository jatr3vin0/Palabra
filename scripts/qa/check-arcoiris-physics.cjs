// Seed isolated prism states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./prism": {},
  "./thumbs": { axes: (c) => c.pad },
  "./field": {
    retain: (a, keep) => {
      let n = 0;
      for (const v of a) if (keep(v)) a[n++] = v;
      a.length = n;
    },
  },
  "./horizons": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{claim,ledge:i=>{high=shelf=i;spawn();crabs.length=0;},
    near:()=>{high=2;spawn();hero.x=entrance()+128;arcs.push({x:entrance(),h:land[2].h,sink:1,ink:2,life:2,span:240})},
    enter:()=>{hero.x=entrance()},
    room:()=>{high=2;spawn();door=true;cave()},
    colors:()=>{for(let i=0;i<7;i++)arcs.push({x:100,h:0,sink:1,life:2,ink:i,span:270})},
    top:()=>{peak=peaks;high=tiers;spawn();cache=undefined;crabs.length=0}
  },dbg:()=>({`,
  );
  const out = {};
  new Function(
    "exports",
    "require",
    ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
  )(out, (k) => mods[k]);
  return out;
}
const { T } = (mods["../spoken"] = load("spoken"));
const { prismLedge, prismRoutes } = (mods["./prismRoutes"] = load("games/prismRoutes"));
const { prism } = load("games/prism");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id }));
  const c = {
    lives: 3,
    t: 0,
    pad: { wide: 1, x: 0, y: 0 },
    score: 30,
    progress: 0,
    goal: level < 3 ? 3 : level < 5 ? 5 : 6,
    wrong: 0,
    level,
    speed: 1,
    extraCoins: 0,
    ptr: { down: false },
    held: () => false,
    fx: { popup: noop, burst: noop },
    say: (w) => heard.push(w),
    sfx: noop,
    setPrompt: noop,
    round(n) {
      const target = words[count++ % 4];
      return { target, options: [target, words[count % 4]], mode: "w2p" };
    },
    answer(ok) {
      if (ok) this.progress++;
      else {
        this.wrong++;
        this.hurt();
      }
    },
    hurt() {
      if (!--this.lives) this.finish(false);
    },
    finish(win) {
      this.over = true;
      this.win = win;
    },
  };
  const s = prism(c, radio),
    f = s.fixture;

  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) {
      c.t += 1 / 60;
      s.update(1 / 60);
    }
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(name, fn) {
  fn();
  console.log("PASS", name);
}
test("collapse reveals the falls, stepping in freezes hazards", () => {
  const { f, d, c, tick } = setup();
  f.near();
  tick(2);
  assert(d().door && !d().secret);
  f.enter();
  tick(2);
  assert(d().secret && d().bonus > 0);
  const h = d().sea;
  tick(55);
  assert.equal(d().sea, h);
  assert.equal(c.lives, 3);
});
test("three called jewels earn six coins and a spring", () => {
  const { f, d, c, s, tick } = setup();
  f.room();
  const n = c.extraCoins;
  for (let j = 0; j < 240 && d().bonus > 0; j++) {
    s.solve();
    tick(3);
  }
  assert(d().shortcut && d().treasure === 3);
  assert.equal(c.extraCoins - n, 6);
  assert.equal(d().stone, 2);
});
test("timeout exits without full prize", () => {
  const { f, d, tick, c } = setup();
  f.room();
  tick(425);
  assert(!d().bonus && !d().treasure && d().stone === 2);
  assert.equal(c.lives, 3);
});
test("only a matching live arc drops a physical gem, and a missed pickup pays nothing", () => {
  const { f, d, tick, c, s } = setup();
  f.colors();
  tick(2);
  assert.equal(d().jewelDrop.ink, 0);
  assert.equal(d().points, 150);
  assert.equal(c.extraCoins, 0);
  assert.equal(d().order, 0);
  const start = d().jewelDrop.h;
  tick(24);
  assert(d().jewelDrop.h < start);
  d().jewelDrop.age = 6;
  tick(1);
  assert.equal(d().jewelDrop.ink, -1);
  assert.equal(c.extraCoins, 0);
  assert.equal(d().order, 0);
  assert.equal(c.progress, 0);
  assert.equal(c.wrong, 0);
});
test("ten levels reject expired and mismatched arcs and announce each earned color once", () => {
  const words = [
    T.powerRed,
    T.orangeP,
    T.goldBell,
    T.pigmentGreen,
    T.powerBlue,
    T.indigoP,
    T.violetP,
  ];
  assert.equal(new Set(words).size, 7);
  for (let level = 1; level <= 10; level++) {
    const { s, d, tick, c, heard } = setup(level);
    s.fixture.claim(d().cache.options.indexOf(d().cache.target));
    const credits = c.progress;
    const place = (ink, life) =>
      d().arcs.push({ x: 100, h: 0, sink: 0, life, ink, span: 270 });
    place(0, 0);
    tick(1);
    place(1, 2);
    s.dir("down");
    tick(1);
    assert.equal(d().order, 0);
    assert.equal(c.extraCoins, 0);
    for (let i = 0; i < 7; i++) {
      place(i, 2);
      s.dir("down");
      tick(2);
      assert.equal(d().order, i);
      assert.equal(d().jewelDrop.ink, i);
      assert.equal(c.extraCoins, i);
      d().hero.x = d().jewelDrop.x;
      const start = heard.length;
      s.dir("down");
      tick(36);
      assert.equal(d().order, i + 1);
      assert.equal(c.extraCoins, i === 6 ? 17 : i + 1);
      assert.deepEqual(
        heard.slice(start).filter((w) => words.includes(w)),
        [words[(i + 1) % 7]],
      );
    }
    assert.equal(c.progress, credits);
    assert.equal(c.wrong, 0);
    assert.equal(c.lives, 3);
  }
});
test("a missed gem returns and the right one stops the water", () => {
  const { f, d, c } = setup();
  const w = d().cache.target;
  c.round = () => ({ options: [w, { es: "uva" }], target: w });
  f.claim(1);
  assert.equal(c.lives, 2);
  assert.equal(d().cache.target, w);
  f.claim(0);
  assert.equal(c.progress, 1);
  assert.equal(d().frost, prismRoutes[0].frost);
});
test("final summit holds for outstanding words", () => {
  const { f, d, tick, c } = setup();
  f.top();
  tick(100);
  assert(d().cache && d().shelf === d().high && !c.over);
  for (let j = 0; j < c.goal; j++) {
    const a = d().cache;
    assert(a && !c.over);
    f.claim(a.options.indexOf(a.target));
    assert.equal(c.progress, j + 1);
    tick(1);
  }
  assert.equal(d().cache, undefined);
  tick(100);
  assert(c.win);
});
test("hundred mixed island routes reach the summit", () => {
  const failures = [];
  let seed = 883;
  const orig = Math.random;
  try {
    Math.random = () =>
      (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    for (let l = 1; l <= 10; l++)
      for (let k = 0; k < 10; k++) {
        const { c, s, tick, d } = setup(l);
        let n = 0;
        c.speed = 0.55 + k * 0.05;
        c.round = () => {
          const options = [
            { es: "sol", id: 1 },
            { es: "mar", id: 2 },
            { es: "pan", id: 3 },
          ];
          options.pop();
          return { options, target: options[(k + 13 * ++n) % 2], mode: "w2p" };
        };
        for (let i = 0; i < 4500 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().peak,
            d().high,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
test("both ledge edges can target either crystal without grading the blocker", () => {
  for (let level = 1; level <= 10; level++)
    for (const side of [-1, 1])
      for (const target of [0, 1]) {
        const { s, d, c, tick } = setup(level);
        const round = d().cache;
        round.target = round.options[target];
        d().hero.x = 360 + side * 243;
        s.down({ x: target ? 505 : 215, y: 654 });
        s.up();
        for (let i = 0; i < 110 && !c.progress && !c.wrong; i++) tick(1);
        assert.equal(c.wrong, 0);
        assert.equal(c.progress, 1);
        assert.equal(d().boosts, 1);
      }
});
test("tap the revealed waterfall, walk inside, carry the treasure back without consuming the pending drop", () => {
  for (let level = 1; level <= 10; level++) {
    const { s, d, f, c, tick, heard } = setup(level);
    f.near();
    tick(2);
    assert(d().door);
    const x = d().land[2].left + 56;
    s.down({ x, y: 696 });
    s.up();
    tick(4);
    assert(d().approachDoor && !d().secret && d().hero.x > x + 44);
    tick(24);
    assert(d().secret && d().bonus > 0);
    const tide = d().sea;
    Object.assign(d().jewelDrop, {
      ink: 0,
      x: 580,
      h: d().hero.h + 130,
      age: 0.15,
    });
    for (let t = 0; t < 3; t++) {
      s.down({ x: 180 + 180 * d().roomColor, y: 550 });
      s.up();
      for (let i = 0; i < 100 && d().treasure === t; i++) tick(1);
      assert.equal(d().treasure, t + 1);
    }
    assert.equal(c.extraCoins, 6);
    assert.equal(c.wrong, 0);
    assert.equal(c.progress, 0);
    assert(d().shortcut && d().frost === 8 && d().sea <= tide);
    assert.equal(d().jewelDrop.ink, 0);
    assert.equal(d().jewelDrop.age, 0.15);
    assert.equal(heard.at(-1), d().cache.target.es);
  }
});
test("both approaches to every raised ledge preserve the chosen crystal", () => {
  let count = 0;
  for (let level = 1; level <= 10; level++)
    for (
      let ledge = 1;
      ledge <= 6 + Number(level >= 4) + Number(level >= 8);
      ledge++
    )
      for (const side of [-1, 1])
        for (const target of [0, 1]) {
          const { s, d, c, tick, f } = setup(level);
          f.ledge(ledge);
          const round = d().cache;
          round.target = round.options[target];
          const { left, right } = d().land[ledge];

          d().hero.x = side < 0 ? left + 12 : right - 12;
          s.down({ x: (left + right) / 2 + (target ? 87 : -87), y: 654 });
          s.up();
          for (let i = 0; i < 100 && !c.progress && !c.wrong; i++) tick(1);
          assert.equal(c.wrong, 0);
          assert.equal(c.progress, 1);
          assert.equal(d().boosts, 1);
          count++;
        }
  assert.equal(count, 280);
});

test("each of the ten route layouts applies its own frozen arc reach and tide drop", () => {
  const routes = new Set();
  for (const [index, route] of prismRoutes.entries()) {
    const { s, d, tick } = setup(index + 1);
    assert.equal(d().route, route.name);
    const tide = d().sea;
    s.fixture.claim(d().cache.options.indexOf(d().cache.target));
    assert.equal(d().frost, route.frost);
    assert.equal(d().sea, tide - route.release);
    s.act();
    tick(1);
    assert.equal(Math.abs(d().arc.span), route.span);
    routes.add(JSON.stringify(Array.from({ length: 4 }, (_, peak) =>
      Array.from({ length: 7 }, (_, ledge) => prismLedge(route, peak + 1, ledge)))));
  }
  assert.equal(routes.size, 10);
});
