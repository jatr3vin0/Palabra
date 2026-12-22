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
      `fixture:{press,buy,visit,setup,deal,secret:()=>secret,clock:value=>clock=value},dbg:()=>({`,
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
const { codeVault, wardOpen } = (mods["./codeVaults"] = load("games/codeVaults"));
mods["./codeLetters"] = load("games/codeLetters");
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
test("two locks stop the wolf once, seventh guess wins without a free grade", () => {
  const { d, f, c, tick } = setup();
  const secret = f.secret();
  enter(f, secret.slice(0, 3) + "Z");
  for (let i = 0; i < 3; i++) {
    f.visit(i);
    tick(100);
    assert.equal(d().tour, i + 1);
    assert.equal(d().limit, i ? 7 : 6);
  }
  assert.equal(d().wolfX, 0);
  assert.equal(c.progress, 0);
  for (let i = 0; i < 5; i++) miss(f, i);
  assert.equal(d().wolf, 5);
  enter(f, secret);
  assert.equal(c.progress, 1);
  assert.equal(c.lives, 3);
  assert.equal(d().rows.length, 7);
  assert.equal(d().altitude, 1);
  tick(60);
  assert.equal(d().altitude, 2);
});

test("ten wards have distinct route profiles and timing, with a safe base passage", () => {
  const layouts = new Set(), rhythms = new Set(), rewards = new Set();
  for (let level = 1; level <= 10; level++) {
    const route = codeVault(level);
    layouts.add(route.rails.join(","));
    rhythms.add(Array.from({ length: 100 }, (_, i) => Number(wardOpen(level, i * 0.05, 0))).join(""));
    rewards.add(route.reward);
    const { c, d, f, tick } = setup(level);
    const secret = f.secret();
    const wrong = ["Z", "Q", "X"].find((letter) => !secret.includes(letter));
    enter(f, secret[0] + wrong.repeat(secret.length - 1));
    const startCash = d().cash;
    f.visit(0);
    tick(100);
    assert.equal(d().tour, 1);
    assert.equal(d().cash, startCash + 1);
    assert.equal(c.lives, 3);
    assert.equal(c.wrong, 0);
  }
  assert.equal(layouts.size, 10);
  assert.equal(rhythms.size, 10);
  assert.equal(rewards.size, 10);
});

test("a green rush earns each real reward and red leaves the same word in play", () => {
  for (let level = 1; level <= 10; level++) {
    for (const safe of [false, true]) {
      const { c, d, f, heard, tick } = setup(level);
      const secret = f.secret();
      const wrong = ["Z", "Q", "X"].find((letter) => !secret.includes(letter));
      enter(f, secret[0] + wrong.repeat(secret.length - 1));
      const before = d().cash;
      f.visit(0);
      const time = Array.from({ length: 100 }, (_, i) => i * 0.05)
        .find((clock) => wardOpen(level, clock, 0) === safe);
      assert.notEqual(time, undefined);
      f.clock(time);
      f.buy(3);
      assert.equal(d().rush, safe ? 1 : -1);
      f.buy(3);
      tick(100);
      assert.equal(d().tour, 1);
      assert.equal(c.progress, 0);
      assert.equal(c.wrong, 0);
      assert.equal(c.lives, safe || level < 8 ? 3 : 2);
      assert.equal(f.secret(), secret);
      if (!safe) {
        assert.equal(d().cash, before + Number(level >= 8));
        continue;
      }
      if (level === 3) {
        assert(d().replayCoupon);
        f.buy(1);
        assert(!d().replayCoupon && c.assisted && heard.length > 0);
        assert.equal(d().cash, before + 1);
      } else if (level === 4) assert.equal(d().trap, "");
      else if ([5,8,10].includes(level)) assert(d().ward);
      else if (level === 6) assert.equal(d().wolf, 0);
      else if (level === 7) assert(c.assisted && d().clue.startsWith("·" + secret[1]));
      else if (level === 9) assert.equal(d().vaultClearBonus, 2);
      if (level === 10) assert.equal(d().wolf, 0);
      if (level === 1 || level === 2 || level === 8)
        assert.equal(d().cash, before + (level === 2 ? 3 : 2));
    }
  }
});
test("daily loss and revealed-word retry cannot award first-guess gold", () => {
  medals.clear();
  const { d, f, c, tick } = setup();
  for (let i = 0; i < 2; i++) {
    enter(f, f.secret());
    tick(150);
  }
  const word = f.secret();
  for (let i = 0; i < 5; i++) miss(f, i);
  assert.equal(d().dailyTurns, 5);
  assert.equal(d().altitude, 3);
  tick(60);
  assert.equal(d().altitude, 2);
  tick(90);
  assert.equal(f.secret(), word);
  enter(f, word);
  assert.equal(d().tier, 1);
  assert.equal(d().medal, 1);
  assert.equal(d().dailyTurns, 6);
  assert.equal(c.progress, 3);
  assert.equal(c.wrong, 1);
});
test("one picture starts the climb and purchases count as help", () => {
  const { d, f, c, tick } = setup();
  const words = c
    .pool()
    .slice(0, 4)
    .map((w, i) => ({ ...w, emoji: i ? "" : w.emoji, es: i ? w.es : "luna" }));
  c.pool = () => words;
  f.setup();
  assert(d().seen && d().pictured);
  f.buy(2);
  assert(c.assisted);
  enter(f, "LUNA");
  tick(150);
  assert.equal(f.secret(), "GATOS");
  enter(f, f.secret());
  tick(150);
  assert.equal(f.secret(), "VENTANA");
});
test("seven different daily seals and saved ranks survive a week", () => {
  medals.clear();
  const now = Date.now;
  try {
    const seals = new Set();
    for (let i = 0; i < 7; i++) {
      Date.now = () => 86400000 * (20000 + i);
      const { f, d, tick } = setup();
      for (let j = 0; j < 3; j++) {
        enter(f, f.secret());
        if (j < 2) tick(150);
      }
      seals.add(d().seal);
      assert.equal(d().album, i + 1);
    }
    assert.equal(seals.size, 7);
  } finally {
    Date.now = now;
  }
});
