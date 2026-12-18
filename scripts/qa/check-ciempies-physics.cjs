// Seed isolated spores states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./spores": {},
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
    `fixture:{caps,chains,cut,crawl,purge,poison,
    patch:()=>{chains.length=0;caps.fill(0);caps[42]=1;caps[43]=2;regrow()},
    head:()=>{solo=true;t=1;chains[0].body=[52];cut(chains[0],0)},
    last:()=>{chains.length=0;wave=total;spawn=100}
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
const { garden } = load("games/spores");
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
  const s = garden(c, radio),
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
test("damaged caps grow in three beats and pay once", () => {
  const { f, c, tick, d, heard } = setup();
  f.patch();
  assert.equal(d().beat, 1);
  tick(43);
  assert.equal(f.caps[42], 2);
  assert.equal(d().bonus, 0);
  tick(42);
  assert.equal(f.caps[42], 3);
  assert.equal(d().bonus, 6);
  assert.equal(c.score, 36);
  assert.deepEqual(heard.slice(-3), [T.chargeOne, T.chargeTwo, T.chargeThree]);
  tick(60);
  assert.equal(d().wave, 2);
  assert.equal(c.score, 36);
});
test("poison sends the head down", () => {
  const { f } = setup();
  const a = f.chains[0];
  f.poison.add(12);
  f.crawl();
  assert.equal(a.body[0], 24);
  assert.equal(a.fall, 12);
});
test("splitting named cargo releases a bunker key", () => {
  const { f, d } = setup();
  f.cut(f.chains[0], 3);
  assert.equal(d().splits, 1);
  assert(d().loot && f.chains.length === 2);
  assert(f.chains.every((a) => a.fall === 2));
});
test("closed head resists a shot", () => {
  const { f, d } = setup();
  f.head();
  assert.equal(d().kills, 0);
  assert.equal(f.caps[39], 2);
});
test("final chain alone cannot win", () => {
  const { f, d, c, tick } = setup();
  f.last();
  tick(135);
  assert(d().call && !c.over && !d().rest);
  c.progress = c.goal;
  tick(2);
  assert(d().rest > 0);
  tick(130);
  assert(c.win);
});
test("wrong bloom costs one and correct bloom repairs", () => {
  const { f, d, c, tick } = setup();
  tick(180);
  f.purge(1);
  f.purge(1);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  tick(185);
  f.purge(0);
  f.purge(0);
  assert.equal(c.progress, 1);
  assert.equal(d().barrier, 3);
});
test("hundred mixed gardens complete restoration", () => {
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
            d().wave,
            d().kills,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
