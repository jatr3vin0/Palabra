// Seed isolated classic states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./classic": {},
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
    `fixture:{roads,dist,stars,dots,hunters,collect,hunt,targetFor,guide,catchUp,move,drop,
    place:(v,i)=>{a=from=v;d=i;grace=0},
    fear:v=>{fright=v},
    next:()=>{map=2;setup()},
    scatter:()=>{mode=true;t=11},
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
const { chase } = load("games/classic");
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
  const s = chase(c, radio),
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

test("direct chase, interception, flank and retreat differ", () => {
  const { f } = setup();
  f.place(160, 3);
  f.hunters[3].a = 159;
  assert.equal(f.targetFor(0), 160);
  assert.equal(f.targetFor(1), 164);
  assert.ok(![160, 164].includes(f.targetFor(2)));
  assert.ok(f.dist[160][f.targetFor(3)] > 8);
  f.scatter();
  assert.deepEqual([0, 1, 2, 3].map(f.targetFor), [156, 12, 168, 0]);
});
test("four edible hunters pay the entire number ladder then return home", () => {
  const { d, f, heard } = setup();
  f.place(162, 0);
  f.fear(6);
  for (const h of f.hunters) h.a = 162;
  f.catchUp();
  assert.equal(d().points, 3000);
  assert.deepEqual(heard.slice(-4), [
    T.twoHundredA,
    T.fourMaze,
    T.eightMaze,
    T.sixteenMaze,
  ]);
  assert.ok(f.hunters.every((h) => h.retreat > 0 && h.a === 84));
});
test("hunters pause at the tunnel, player crosses immediately", () => {
  const { d, f } = setup();
  f.place(78, 0);
  f.hunters[0].a = 78;
  f.move();
  assert.equal(d().a, 90);
  f.hunt();
  assert.equal(f.hunters[0].a, 78);
  assert.ok(f.hunters[0].pause);
});
test("hint ignores eyes and uses connected corridor steps to remaining dots", () => {
  const { d, f } = setup();
  f.dots.clear();
  f.dots.add(12);
  f.guide();
  assert.equal(d().route.length, 0);
  f.hunters[3].retreat = 2;
  f.guide();
  const path = d().route;
  assert.equal(path[path.length - 1], 12);
  let at = 162;
  for (const b of path) {
    assert.ok(f.roads[at].includes(b));
    at = b;
  }
});
test("second board has fewer stars and different walls", () => {
  const { f } = setup();
  const first = f.roads.map((v) => v.length);
  assert.equal(f.stars.size, 6);
  f.next();
  assert.equal(f.stars.size, 4);
  assert.notDeepEqual(
    first,
    f.roads.map((v) => v.length),
  );
});
test("incorrect pickup has no points and last dot waits for quota", () => {
  const { c, d, f } = setup();
  f.drop(4);
  f.place(d().fruit[1], 0);
  f.collect();
  assert.equal(c.wrong, 1);
  assert.equal(d().points, 0);
  f.place(162, 0);
  f.dots.clear();
  f.dots.add(161);
  f.move();
  assert.equal(d().wait, 0);
  assert.equal(c.progress, 0);
});

test("three correct pickups bank a single shield", () => {
  const { d, f, c } = setup(6);
  for (let i = 0; i < 3; i++) {
    f.place(162, 0);
    f.drop(4);
    f.place(d().fruit[0], 0);
    f.collect();
  }
  assert.ok(d().ward);
  f.fear(0);
  f.hunters[0].a = d().a;
  f.catchUp();
  assert.equal(c.lives, 3);
  assert.ok(!d().ward);
});
test("hundred mixed routes clear both mazes", () => {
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
            d().map,
            c.lives,
            d().left,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
