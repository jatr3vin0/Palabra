// Seed isolated depot states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./depot": {},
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
    `fixture:{lab,labPlan,press,plan,load,deliver,
    at:i=>{room=i;load()},state:()=>s,clear:()=>clear,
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
const { depot } = load("games/depot");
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
    goal: level < 3 ? 2 : 4,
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
  const s = depot(c, radio),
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

test("solo ida applies to crates and both workers", () => {
  const { f } = setup();
  f.at(4);
  const s = f.state();
  assert.equal(f.lab({ ...s, m: 9 }, 0), null);
  assert.equal(f.lab({ ...s, m: 16 }, 1), null);
  assert.equal(f.lab({ ...s, m: 32, b: [11, 31] }, 0), null);
  assert.ok(f.lab({ ...s, m: 29, b: [11, 30] }, 3).b[1] === 32);
});
test("workers and cargo activate open, shut and light switches", () => {
  const { f } = setup();
  f.at(4);
  const s = f.state();
  assert.equal(f.lab({ ...s, m: 17 }, 3), null);
  assert.ok(f.lab({ ...s, m: 17, other: 11 }, 3));
  assert.equal(f.lab({ ...s, m: 36, other: 32 }, 3), null);
  assert.ok(f.lab({ ...s, m: 37 }, 0).lit);
  assert.ok(!f.lab({ ...s, m: 36, lit: true }, 3).lit);
});
test("one heavy shove, extra feather tile and assisted pull", () => {
  const { f } = setup();
  f.at(4);
  const s = f.state();
  const t = f.lab({ ...s, m: 9 }, 3);
  assert.ok(t.heavy && t.b[0] === 11);
  assert.equal(f.lab(t, 3), null);
  const p = f.lab({ ...s, m: 31, helper: true }, 3);
  assert.equal(p.b[1], 31);
  const q = f.lab({ ...s, m: 31 }, 3);
  assert.equal(q.b[1], 30);
});
test("fragile floor and worker-only gate transit", () => {
  const { f } = setup();
  f.at(4);
  const s = f.state();
  const v = f.lab({ ...s, m: 15 }, 3);
  assert.ok(v.crack);
  assert.equal(f.lab(v, 0), null);
  const u = f.lab({ ...s, m: 18, b: [11, 30] }, 3);
  assert.equal(u.m, 29);
  assert.ok(u.transit);
  assert.equal(f.lab({ ...s, m: 17, b: [11, 18] }, 3), null);
});
test("workshop solution includes a transfer and a lit pad", () => {
  const { d, f } = setup();
  f.at(4);
  const path = f.labPlan();
  assert.ok(path.includes(6));
  for (const i of path) f.press(i);
  assert.ok(d().lit && d().transit && d().clear);
});
test("every assignment has a legal named route before the lab", () => {
  for (let l = 1; l <= 10; l++)
    for (let j = 0; j < 2; j++) {
      const { c, d, f } = setup(l);
      c.goal = 4;
      const next = c.round;
      c.round = (n) => {
        const r = next(n);
        r.target = r.options[j];
        return r;
      };
      for (let i = 0; i < 4; i++) {
        f.at(i);
        const path = f.plan(true);
        assert.ok(path, l + " room " + i + " crate " + j);
        for (const k of path) f.press(k);
        assert.ok(d().paid && d().clear);
        assert.equal(c.wrong, 0);
      }
    }
});

test("both wrong identities rejected before opening in all forty rooms", () => {
  for (let l = 1; l <= 10; l++)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const { c, d, f } = setup(l);
        c.goal = 4;
        const next = c.round;
        c.round = (n) => {
          const r = next(n);
          r.target = r.options[j];
          return r;
        };
        f.at(i);
        f.deliver(1 - j);
        assert.equal(c.wrong, 1);
        assert.equal(c.lives, 2);
        assert.ok(!d().open && !d().paid && !d().clear);
        f.deliver(j);
        assert.equal(c.progress, 1);
        assert.ok(d().open && d().paid);
      }
});
test("hundred mixed warehouse routes", () => {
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
            d().room,
            c.lives,
            d().stuck,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
