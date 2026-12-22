// Seed isolated crossings states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./crossings": {},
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
      `fixture:{select,buy,write,unlock,last:()=>{board=2;setup()}},dbg:()=>({`,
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
mods["./codeLetters"] = load("games/codeLetters");
mods["./crossGrid"] = load("games/crossGrid");
const { crossings } = load("games/crossings");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = [
      "casa",
      "pan",
      "sal",
      "sol",
      "castillo",
      "cesta",
      "café",
      "pato",
      "ala",
      "sapo",
      "silla",
      "copa",
    ].map((es, id) => ({ es, id, en: es, emoji: es }));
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
    pool: () => words,
    round(n) {
      const target = words[count++ % 4];
      return {
        target,
        options: words.slice().sort(() => Math.random() - 0.5),
        mode: "w2p",
      };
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
  const s = crossings(c, radio),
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
test("walk to a clue and hear it without grading", () => {
  const { s, c, d, heard, tick } = setup();
  const w = d().sites[1];
  s.down(w);
  tick(160);
  assert.equal(heard.at(-1), w.word);
  assert.equal(d().tx, w.x + 40);
  assert.equal(c.progress, 0);
});
test("shop buys permanent letter and raises price", () => {
  const { f, d } = setup();
  f.buy();
  assert.equal(d().money, 0);
  assert.equal(d().cost, 3);
  assert(d().cells.some((t) => t.letter));
});
test("cracks disappear after paced delay", () => {
  const { f, d, tick } = setup();
  f.write("Z");
  assert(d().cells.some((t) => t.bad));
  tick(180);
  assert(!d().cells.some((t) => t.bad || t.letter));
});
test("dry ink requires a correct refill", () => {
  const { d, tick, f } = setup();
  tick(4000);
  f.write("Z");
  assert.equal(d().ink, 0);
  f.write(d().entries[0].slots[0].k);
  assert.equal(d().ink, 40);
});
test("one shared letter opens two streets and pays time", () => {
  const { d, f } = setup();
  const [a, b] = d().entries;
  const j = a.slots.findIndex((t) => b.slots.includes(t));
  for (const t of [...a.slots, ...b.slots])
    if (t !== a.slots[j]) t.letter = t.k;
  f.select(0, j);
  f.write(a.slots[j].k);
  assert.equal(d().combo, 1);
  assert.equal(d().left, 200);
  assert(!d().gate);
});
test("locked center resists early selection and opens after branches", () => {
  const { f, d, s } = setup();
  f.last();
  s.down(d().sites[0]);
  assert(d().locked && d().current);
  for (const e of d().entries.slice(1)) for (const t of e.slots) t.letter = t.k;
  f.unlock();
  assert(!d().locked);
  s.down(d().sites[0]);
  assert.equal(d().current, 0);
});
test("hundred mixed grids walk through all three gates", () => {
  for (let l = 1; l <= 10; l++)
    for (let k = 0; k < 10; k++) {
      const { s, c, d, tick } = setup(l);
      c.speed = 0.55 + 0.05 * k;
      const seen = new Set();
      for (let i = 0; i < 5000 && !c.over; i++) {
        s.solve();
        tick(3);
        if (d().gate) seen.add(Math.min(2, d().board));
      }
      assert(c.win && c.progress === c.goal && !c.wrong);
      assert.equal(seen.size, 3);
    }
});
