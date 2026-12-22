// Seed isolated rapids states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onBoardInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./rapids": {},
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
    `fixture:{
    place:n=>{rock=rows[n][0];h=rock.h;x=aim=px(rock,t);age=breeze=0},
    arrive:(n,i)=>{const a=rows[n][i];x=px(a,t);h=a.h;land()},
    center:v=>{aim=v-wind();power=160;launch()},
    order:()=>{call=c.round(2);beacon=4}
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
const { rapids } = load("games/rapids");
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
  const s = rapids(c, radio),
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
test("reeds anticipate a gust and wind curves the jump", () => {
  const { d, tick, f, s } = setup();
  f.place(2);
  tick(6);
  assert(d().forecast && Math.abs(d().wind) === 9);
  tick(63);
  assert(!d().forecast && Math.abs(d().wind) > 40);
  s.act();
  tick(20);
  assert(
    Math.abs(d().drift) > 6 && Math.abs(d().drift) < Math.abs(d().gust) * 0.4,
  );
});
test("a wrong beacon repeats once before checkpoint credit", () => {
  const { d, c, f } = setup();
  f.place(3);
  f.order();
  const w = d().call.target;
  c.round = () => ({ target: w, options: [w, { es: "sol" }] });
  f.arrive(4, 1);
  assert.equal(c.lives, 2);
  assert.equal(d().rock.n, 3);
  assert.equal(d().call.target, w);
  f.arrive(4, 0);
  assert.equal(c.progress, 1);
  assert.equal(d().home, 4);
});
test("skipping a beacon is not a word error", () => {
  const { d, c, f } = setup();
  f.place(3);
  f.order();
  f.arrive(5, 0);
  assert.equal(c.wrong, 0);
  assert.equal(d().rock.n, 3);
  assert(d().call);
});
test("frog weight and leaf landing", () => {
  const { d, c, tick, f } = setup();
  f.place(4);
  f.arrive(5, 0);
  tick(30);
  assert(d().frog && d().age > 0.8);
  f.arrive(6, 0);
  assert(d().shield && !d().frog);
});
test("dragonfly carry and poison have separate outcomes", () => {
  const { d, f, tick } = setup();
  f.place(8);
  f.center(360);
  tick(42);
  assert.equal(d().rock.n, 10);
  f.place(3);
  f.center(405);
  assert(d().poison > 0);
});
test("final bank holds until quota", () => {
  const { d, c, f } = setup();
  f.place(29);
  f.arrive(30, 0);
  assert(!c.win && d().beacon === 29 && d().call);
  c.progress = c.goal - 1;
  f.arrive(29, 0);
  f.arrive(30, 0);
  assert(c.win);
});
test("hundred mixed crossings reach the opposite bank", () => {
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
            d().rock.n,
            d().landed,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
