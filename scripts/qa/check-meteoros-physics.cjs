// Seed isolated wave states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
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
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{
 raid:(n,time,aim=0)=>{raids=n-1;hostile=0;raid(.001);saucer=time;burstTime=0;jam=aim;raid(.001)}, crack,deliver,hurt,jump,resetInput,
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
const { orbit } = load("games/orbit");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id }));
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
    round() {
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
  const s = orbit(c, radio),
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
function field(level = 1) {
  const h = setup(level);
  h.tick(99);
  assert(h.d().call);
  return h;
}
const bolt = (x = 0, y = 0, vx = 0) => ({
  x,
  y,
  vx,
  vy: 0,
  life: 2,
  wrapped: false,
});
test("wrap shot", () => {
  const { d, tick } = field();
  d().rocks.splice(0, 0, { x: 6, y: 20, vx: 0, vy: 0, size: 1 });
  d().bolts.push(bolt(719, 20, 531));
  tick(1);
  assert.equal(d().cross, 1);
});
for (const escape of [true, false])
  test("family, escape=" + escape, () => {
    const { d, tick, f } = field(),
      r = d().ore[0],
      a = d().rocks;
    assert(f.deliver(r));
    const group = r.family;
    f.crack(a.indexOf(r), bolt());
    assert.equal(a.filter((x) => x.family === group).length, 2);
    if (escape) {
      Object.assign(a.at(-1), { x: 719, vx: 300 });
      tick(1);
    }
    const w = d().warp;
    while (a.some((x) => x.family === group))
      f.crack(
        a.findIndex((x) => x.family === group),
        bolt(),
      );
    assert.equal(d().warp, w + Number(!escape));
  });
test("beacon pulse protects the rock from trailing shots", () => {
  const { d, tick, f } = field(10),
    r = d().ore[0],
    a = d().ore[1];
  Object.assign(a, { x: r.x + 60, y: r.y });
  assert(!f.deliver(r));
  assert.equal(a.vx, 112);
  assert.equal(d().pulses, 1);
  d().bolts.push(bolt(r.x, r.y));
  tick(1);
  assert(d().rocks.includes(r));
});
for (const jam of [0, 6])
  test("sniper aim jam=" + jam, () => {
    const { d, f } = field();
    Object.assign(d().ship, { x: 360, y: 340 });
    f.raid(2, 2.25, jam);
    const s = d().bolts.at(-1);
    assert.equal(d().snipes, 1);
    assert.equal(d().scatter, Number(!!jam));
    assert(s.hostile && Math.abs(s.vx) < 1 === !jam);
  });
for (const raid of [1, 3])
  test("cut and fly through cargo raid=" + raid, () => {
    const { d, c, tick, f } = field();
    f.raid(raid, 2.25);
    const w = d().warp;
    d().bolts.push(bolt(290, 107));
    tick(1);
    assert(d().loose && d().severed === 1);
    Object.assign(d().ship, { x: d().tow.x, y: d().tow.y });
    tick(1);
    if (raid === 1) {
      assert.equal(d().warp, w + 1);
      assert.equal(c.progress, 0);
    } else {
      assert.equal(c.lives, 2);
      assert.equal(c.wrong, 1);
      tick(215);
      assert.equal(d().call, "casa");
    }
  });
test("hull collision and wreck recovery", () => {
  const { d, tick, c } = field();
  const r = d().rocks[0];
  Object.assign(d().ship, { x: r.x, y: r.y });
  r.vx = r.vy = 0;
  tick(102);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(d().wreck.word.es, "casa");
  tick(75);
  const w = d().warp;
  if (d().wreck) {
    Object.assign(d().ship, { x: d().wreck.x, y: d().wreck.y });
    tick(1);
    assert.equal(d().warp, w + 1);
  }
  assert.equal(d().saves, 1);
});
test("blind jump risk vs named jump", () => {
  const old = Math.random;
  try {
    Math.random = () => 0;
    const { c, f } = setup();
    f.jump();
    assert.equal(c.lives, 2);
    assert(!c.wrong);
    const h = field();
    h.f.jump();
    assert.equal(h.c.lives, 3);
    assert.equal(h.d().ship.y, h.d().ore[0].y);
  } finally {
    Math.random = old;
  }
});
test("reset cuts thrust and targeting", () => {
  const { d, s, f, tick } = field();
  s.down({ x: 216, y: 925 });
  f.resetInput();
  tick(4);
  assert(!d().shooting && d().button === -1 && !d().ship.vy);
});
test("100 seeded three-wave flights with variable aim intervals", () => {
  const original = Math.random;
  try {
    for (let seed = 1; seed <= 100; seed++) {
      let state = seed;
      Math.random = () =>
        (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
      const level = 1 + ((seed - 1) % 10),
        { s, c, d, tick } = setup(level);
      c.goal = level < 3 ? 3 : level < 5 ? 5 : 6;
      c.speed = 0.8;
      for (let i = 0; i < 1400 && !c.over; i++) {
        s.solve();
        tick(8 + Math.floor(6 * Math.random()));
      }
      assert(
        c.win && c.progress === c.goal && !c.wrong,
        "seed " +
          seed +
          " level " +
          level +
          " lives " +
          c.lives +
          " field " +
          d().wave +
          " progress " +
          c.progress,
      );
    }
  } finally {
    Math.random = original;
  }
});
