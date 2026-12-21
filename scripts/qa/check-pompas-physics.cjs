// Seed isolated lagoon states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop, effect: noop },
  "./lagoon": {},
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
    `fixture:{contact:v=>{blink=0;hero.vy=v;wave=0;armor=false;hit()},beasts,bubbles,sparks,move,drift,pop,flight,resolve,
  finale:()=>{room=5;setup()},
  protect:()=>{blink=200},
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
const { lagoon } = load("games/lagoon");
function setup(level = 1, radio = true, cargoOrder) {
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
      if (cargoOrder !== undefined) {
        const slot = Math.floor(cargoOrder / 3 ** count++) % 3;
        return { target: words[slot], options: words.slice(0, 3), mode: "w2p" };
      }
      const target = words[count++ % 4];
      return {
        target,
        options: [target, words[count % 4], words[(count + 1) % 4]],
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
  const s = lagoon(c, radio),
    f = s.fixture;

  let recovery = 0;
  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) {
      c.t += 1 / 60;
      if (cargoOrder === undefined) s.update(1 / 60);
      else {
        // Match the coach's short recovery slowdown after losing a heart.
        recovery = Math.max(0, recovery - 1 / 60);
        const before = c.lives;
        s.update((1 - 0.48 * recovery) / 60);
        if (c.lives < before) recovery = 0.95;
      }
    }
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(name, fn) {
  fn();
  console.log("PASS", name);
}

test("LUNA requires four in order and awards a life", () => {
  const { d, f, c } = setup();
  c.lives = 2;
  for (const rune of [2, 0, 0, 1, 2, 3]) {
    Object.assign(d().hero, { x: 320, y: 700, vy: 100 });
    f.bubbles.push({ x: 320, y: 721, age: 1, rune });
    f.move(1 / 60);
    if (rune !== 3) assert.equal(c.lives, 2);
  }
  assert.equal(c.lives, 3);
  assert.equal(d().awarded, 1);
});
test("guardian rejects the wrong color and takes delayed contact only", () => {
  const { f, d } = setup(1, false);
  f.finale();
  for (const ok of [false, true, true, true]) {
    const hp = d().hp;
    f.pop({
      caught: f.beasts[4 - hp + (ok ? 1 : 0)],
      x: 300,
      y: 801,
      color: ok ? d().color : 1 - d().color,
    });
    assert.equal(d().hp, hp);
    for (let i = 0; i < 65; i++) f.flight(1 / 60);
    assert.equal(d().hp, hp - Number(ok));
  }
});
test("guardian replenishes ammunition and cannot clear early", () => {
  const { d, f, tick } = setup(2, false);
  f.finale();
  f.beasts.length = 0;
  tick(2);
  assert.equal(f.beasts.length, 2);
  assert.equal(d().clear, 0);
});
test("wrong cargo takes one life and prevents a clear", () => {
  const { d, c, f, tick } = setup();
  f.resolve(f.beasts[2], true, 210, 310);
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  f.beasts.length = 0;
  tick(2);
  assert.ok(d().signal);
  assert.equal(d().clear, 0);
});
test("late prisoner escapes angry", () => {
  const { f, d } = setup(3, false);
  const a = f.beasts[0];
  a.trapped = true;
  f.bubbles.push({ caught: a, age: 6.6, x: 100, y: 333 });
  f.drift(0.01);
  assert.ok(a.angry && !a.trapped);
  assert.equal(d().freed, 1);
});
test("chain detonates both prisoners and boosts the cargo", () => {
  const { f, c, d } = setup();
  const a = { x: 320, y: 410, caught: d().source };
  f.bubbles.push(a, { x: 405, y: 400, caught: f.beasts[1] });
  f.pop(a);
  assert.equal(d().chain, 1);
  assert.equal(c.progress, 1);
  assert.ok(c.extraCoins >= 4);
});

test("cargo protects the ascent only",()=>{
 const {c,f,d}=setup();
 f.resolve(d().source,true,360,400);
 f.contact(-160);assert.equal(c.lives,3);
 f.contact(160);assert.equal(c.lives,2);assert.equal(c.wrong,0);
});

test("a physical hit moves the retry to a free mooring and clears only nearby sparks", () => {
  const { c, f, d, tick } = setup(7);
  const source = d().source;
  for (const [i, a] of f.beasts.filter(a => a.bar === d().bars[0]).entries()) {
    a.x = 320 + i * 80;
    a.dir = i ? -1 : 1;
  }
  f.sparks.push({ x: 145, y: 818, vx: 0, vy: 0 }, { x: 665, y: 234, vx: 0, vy: 0 });
  f.contact(100);
  tick(48);
  assert.notEqual(d().hero.x, 360);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(d().source, source);
  assert.equal(f.sparks.length, 1);
  assert.equal(f.sparks[0].y, 234);
});
test("hundred mixed runs clear cargo and guardian", () => {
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
          return { options, target: options[(k + 13 * ++n) % 3], mode: "w2p" };
        };
        for (let i = 0; i < 4500 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([l, k, c.progress, c.wrong, d().room, c.lives, d().hp]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});

test("six level-seven rooms clear with all 729 sequences of three carrier positions", () => {
  for (let order = 0; order < 3 ** 6; order++) {
    const { c, s, d, tick } = setup(7, true, order);
    c.speed = (1 + 0.06 * 6) * 0.8;
    for (let step = 0; step < 1575 && !c.over; step++) {
      s.solve();
      tick(8);
    }
    assert(c.win && c.progress === c.goal && !c.wrong,
      `carrier order ${order}, room ${d().room}, progress ${c.progress}/${c.goal}, lives ${c.lives}`);
  }
});

test("distant moon gives no armor and a spent bubble cannot trap a creature", () => {
  const { d, f } = setup();
  Object.assign(d().hero, { x: 320, y: 260 });
  f.bubbles.push({ x: 320, y: 730, age: 1, moon: true });
  f.drift(1 / 60);
  assert.equal(d().armor, false);
  const a = f.beasts[0];
  f.bubbles.push({ x: a.x, y: a.y, age: 1, gone: true });
  f.drift(1 / 60);
  assert.equal(a.trapped, false);
});

test("only a moon bounce opens the upper ledge, paid once per room", () => {
  for (let level = 1; level <= 10; level++) {
    const { d, f, c } = setup(level);
    const ledge = d().bars[4];
    const x = (ledge.left + ledge.right) / 2;
    const land = () => {
      Object.assign(d().hero, { x, y: ledge.y - 1, vy: 180 });
      f.move(1 / 60);
    };
    land();
    assert(d().hero.y > ledge.y);
    Object.assign(d().hero, { x, y: 411, vy: 100 });
    f.bubbles.push({ x, y: 432, age: 1, moon: true });
    f.move(1 / 60);
    assert(d().hero.vy < -800 && d().armor);
    for (let i = 0; i < 70 && d().hero.y !== ledge.y; i++) f.move(1 / 60);
    assert.equal(d().hero.y, ledge.y);
    assert.equal(c.extraCoins, 7);
    land();
    assert.equal(c.extraCoins, 7);
    assert.equal(c.progress, 0);
  }
});

test("moon call leaves the current order audible and plays once it is resolved", () => {
  const { d, f, heard } = setup();
  function bounce() {
    Object.assign(d().hero, { x: 320, y: 700, vy: 100 });
    f.bubbles.push({ x: 320, y: 721, age: 1, moon: true });
    f.move(1 / 60);
  }
  bounce();
  assert(!heard.includes(T.moonL));
  f.resolve(d().source, true, 360, 400);
  bounce();
  assert.equal(heard.filter((line) => line === T.moonL).length, 1);
});
