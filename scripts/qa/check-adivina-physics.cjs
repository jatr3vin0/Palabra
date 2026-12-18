// Seed isolated race states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const medals = new Map();
global.localStorage = {
  getItem: (k) => medals.get(k) ?? null,
  setItem: (k, v) => medals.set(k, v),
};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": {},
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
      `fixture:{press,buy,visit,setup,deal,secret:()=>secret},dbg:()=>({`,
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
const { codes, grade } = load("games/codes");
function setup(level = 1, radio = true) {
  const heard = [],
    words = [
      "casa",
      "gatos",
      "tomate",
      "ventana",
      "pared",
      "camino",
      "caminos",
      "cama",
      "azul",
      "casa",
      "bosque",
      "queso",
      "helados",
      "lápices",
      "niño",
      "torres",
    ].map((es, id) => ({
      es,
      id: String(id),
      en: es,
      emoji: es === "cama" ? "" : "◆",
    }));
  const c = {
    lives: 3,
    score: 30,
    progress: 0,
    goal: 3,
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
    round(n, o) {
      const target = o.from[0];
      return { target, options: [target], mode: o.mode };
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
  const s = codes(c, radio),
    f = s.fixture;

  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) s.update(1 / 60);
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(name, fn) {
  fn();
  console.log("PASS", name);
}
function enter(f, text) {
  for (const k of text) f.press(k);
  f.press("OK");
}
function miss(f, i) {
  enter(f, "ZXQBVWJ"[i].repeat(f.secret().length));
}
test("letter counts, keyboard editing and duplicate submission", () => {
  assert.deepEqual(grade("CASA", "AAAA"), [0, 2, 0, 2]);
  const { d, f } = setup();
  f.press("Ñ");
  assert.equal(d().entry, "Ñ");
  f.press("Backspace");
  miss(f, 0);
  miss(f, 0);
  assert.equal(d().wolf, 1);
  assert.equal(d().rows.length, 1);
});
test("one tile per turn, door pays on arrival only and cannot be farmed", () => {
  const { d, f, tick } = setup();
  enter(f, f.secret()[0] + "Z".repeat(f.secret().length - 1));
  assert.equal(d().run, 1);
  assert.equal(d().wolf, 1);
  const before = d().cash;
  f.buy(3);
  assert.equal(d().cash, before);
  tick(80);
  assert.equal(d().tour, 1);
  assert.equal(d().cash, before + 1);
  f.buy(3);
  tick(80);
  assert.equal(d().cash, before + 1);
});
test("loss spends one heart and repeats the exact word on a lower floor", () => {
  const { d, c, f, tick } = setup();
  enter(f, f.secret());
  tick(150);
  const secret = f.secret();
  assert.equal(d().floor, 2);
  for (let i = 0; i < 6; i++) miss(f, i);
  assert.equal(d().floor, 1);
  assert.equal(d().wolf, d().limit);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  tick(150);
  assert.equal(f.secret(), secret);
  assert(d().seen);
  enter(f, secret);
  assert.equal(c.progress, 2);
});
test("early picture selection, 4–7 letters, shorter races and saved tier", () => {
  medals.clear();
  const { d, c, f, tick } = setup(1);
  const lengths = [];
  for (let i = 0; i < 3; i++) {
    lengths.push(d().length);
    assert(d().seen && d().pictured);
    enter(f, f.secret());
    if (i < 2) tick(150);
  }
  assert.deepEqual(lengths, [4, 5, 7]);
  assert.equal(d().tier, 3);
  assert.equal(d().medal, 3);
  tick(150);
  assert(c.win);
  const second = setup(1);
  assert.equal(second.d().medal, 3);
  for (let i = 0; i < 2; i++) {
    enter(second.f, second.f.secret());
    second.tick(150);
  }
  assert.equal(second.d().limit, 5);
  assert.equal(second.f.secret(), f.secret());
  for (let i = 0; i < 4; i++) miss(second.f, i);
  enter(second.f, second.f.secret());
  assert.equal(second.d().tier, 1);
  assert.equal(second.d().medal, 3);
});
test("spend hints once and avoid or trigger a warned trap", () => {
  const { d, f, heard } = setup(6);
  f.buy(0);
  f.buy(0);
  assert.equal(d().cash, 1);
  f.buy(1);
  assert.equal(d().cash, 0);
  miss(f, 0);
  assert.equal(d().trap, "Z");
  assert(heard.includes(T.trapLetter));
  enter(f, "Z" + "Q".repeat(f.secret().length - 1));
  assert.equal(d().limit, 5);
  assert.equal(d().wolf, 3);
});
