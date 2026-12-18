// Seed isolated rope states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./rope": {},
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
  const src = fs
    .readFileSync("src/quest/" + path + ".ts", "utf8")
    .replace(
      "dbg: () => ({",
      `fixture:{choose,listen,penalty,star:()=>bonus=-1,flood:()=>{water=1;rope=1}},dbg:()=>({`,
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
const { rescue } = load("games/rope");
function setup(level = 1, radio = true, firstWord) {
  let count = 0;
  const heard = [],
    words = [
      "gato",
      "plato",
      "pato",
      "rato",
      "dato",
      "trato",
      "relato",
      "zapato",
      "formato",
      "contrato",
      "casa",
    ].map((es, id) => ({ es, id, en: es, cat: "casa" }));
  const c = {
    lives: 3,
    t: 0,
    pad: { wide: 1, x: 0, y: 0 },
    score: 30,
    progress: 0,
    goal: 5 + Math.min(5, Math.floor((level - 1) / 2) * 2),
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
    pool: () => words,
    round(n, { from }) {
      const target = from.find(w => w.es === firstWord) ?? from[Math.floor(Math.random() * from.length)];
      return { target, options: [target] };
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
  const s = rescue(c, radio),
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
test("family persists to blind final bridge", () => {
  const { c, d, s, tick, heard } = setup();
  let n = 0;
  const set = new Set();
  for (let i = 0; i < c.goal; i++) {
    assert.equal(d().family, "ATO");
    set.add(d().code);
    assert.equal(d().boss, i === c.goal - 1);
    if (d().boss) assert.equal(n, heard.length);
    n = heard.length;
    while (d().done === i && !c.over) {
      s.solve();
      tick(20);
    }
    tick(121);
  }
  assert.equal(set.size, c.goal);
  assert(c.win);
});
test("a lost rope pushes the traveler back until a new letter", () => {
  // Z is correct in zapato, and T appears twice in trato and contrato.
  for (const word of ["gato", "zapato", "trato", "contrato"]) {
    const { d, f, tick } = setup(1, true, word);
    assert.equal(d().code, word.toUpperCase());
    f.choose("T");
    tick(90);
    const x = d().walk;
    const steps = d().steps;
    assert.equal(steps, word.split("t").length - 1);
    f.choose("B");
    tick(110);
    const back = d().walk;
    assert(back < x && d().steps === steps - 1);
    f.choose("A");
    tick(60);
    assert(d().walk > back);
  }
});
test("rescue economics", () => {
  const { d, f } = setup();
  f.star();
  f.choose("T");
  assert.equal(d().coins, 4);
  f.choose("A");
  assert.equal(d().coins, 3);
  f.listen();
  assert.equal(d().rope, 6);
  assert(d().peek > 0);
});
test("flood retries without a word debit", () => {
  const { c, d, tick, f } = setup();
  const w = d().word;
  f.flood();
  tick(2);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  tick(160);
  assert.equal(d().word, w);
});
test("exhausted ropes cost one life and repeat the word", () => {
  const { c, d, tick, f } = setup();
  const w = d().word;
  f.penalty(7);
  tick(160);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  assert.equal(d().word, w);
  assert(!d().done);
});
test("full solve stakes", () => {
  const { d, f } = setup();
  f.choose("✎");
  for (const k of d().code) f.choose("Z");
  f.choose("✓");
  assert.equal(d().rope, 5);
  f.choose("✎");
  for (const k of d().code) f.choose(k);
  f.choose("✓");
  assert.equal(d().spans[0], 2);
});
test("hundred mixed bridges", () => {
  for (let l = 1; l <= 10; l++)
    for (let k = 0; k < 10; k++) {
      const { s, c, d, tick } = setup(l);
      c.speed = 0.55 + 0.05 * k;
      for (let i = 0; i < 5000 && !c.over; i++) {
        s.solve();
        tick(3);
      }
      assert(c.win && c.progress === c.goal && !c.wrong);
      assert.equal(d().spans.length, c.goal);
    }
});
