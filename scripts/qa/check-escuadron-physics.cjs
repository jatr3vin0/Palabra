// Seed isolated squadron states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./squadron": {},
  "./squadronArt": {},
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
    `fixture:{units,shots,hit,banner,pickup,collect,
  next:(w)=>{units.length=0;wave=w-1;rd=undefined;spawn();},
  live:()=>beacon,
  carrier:()=>carrier,
  protect:()=>{fire=300;immune=300;next=300;volley=300;},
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
const { mission } = load("games/squadron");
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
  const s = mission(c, radio),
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
test("entry courier loops through both halves and pays two focus", () => {
  const cols = new Set();
  for (let l = 1; l <= 10; l++) {
    const { f, d, tick } = setup(l);
    f.protect();
    cols.add(d().entry);
    const u = f.units.find((a) => a.row === 1 && a.col === d().entry);
    tick(46);
    const a = u.x;
    tick(74);
    assert((a - 360) * (u.x - 360) < 0);
    f.hit(u, 10);
    assert.equal(d().entryHits, 1);
    assert.equal(d().focus, 2);
  }
  assert.equal(cols.size, 6);
});
test("a live flash freezes sway, the decoy cannot", () => {
  const { f, d, tick } = setup();
  f.next(4);
  f.protect();
  tick(163);
  const u = f.live();
  assert(u && f.banner(u).es === d().word);
  f.hit(u, 10);
  assert.equal(d().stops, 1);
  const at = d().drift;
  tick(115);
  assert.equal(d().drift, at);
  tick(78);
  assert(d().drift > at);
  for (let i = 0; i < 100 && d().beat % 2 === 0; i++) tick(1);
  const v = f.live();
  assert(v !== u && f.banner(v).es !== d().word);
  f.hit(v, 10);
  assert.equal(d().stops, 1);
});
test("a wrong pod costs one heart and repeats the call", () => {
  const { f, d, c, tick } = setup();
  f.pickup();
  const w = d().word;
  f.collect(1);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  tick(137);
  f.pickup();
  assert.equal(w, d().word);
  f.collect(0);
  assert.equal(c.progress, 1);
  assert(d().laser > 0);
});
test("challenge flight carries no hostile fire", () => {
  const { f, d, tick } = setup();
  f.next(3);
  for (let i = 0; i < 150; i++) {
    tick(2);
    assert.equal(d().enemyShots, 0);
  }
});
test("an unfinished order keeps the mothership alive", () => {
  const { f, d, tick, c } = setup();
  f.next(5);
  f.protect();
  tick(93);
  const u = f.units[0];
  f.hit(u, 1e4);
  assert.equal(u.hp, 1);
  for (let i = 0; i < c.goal; i++) {
    f.pickup();
    f.collect(0);
  }
  f.hit(u, 1);
  assert(!u.hp);
});
test("destroying the leader turns back the wingman", () => {
  const { f, d, tick } = setup();
  f.protect();
  tick(201);
  const a = f.units.find((u) => u.wingman);
  assert(a);
  const b = a.wingman;
  f.hit(a, 12);
  assert(!b.dive && d().deflected === 1);
});
test("hundred mixed flights collect all the cargo and defeat the mothership", () => {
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
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().wave,
            d().target,
            d().hp,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});

test("all ten opening fleets and cargo powers are physically distinct", () => {
  const formations = new Set(), gear = new Set();
  for (let level = 1; level <= 10; level++) {
    const { c, f, tick, d } = setup(level);
    f.protect();
    tick(151);
    formations.add(f.units.map(u => [u.row, u.col, Math.round(u.x), Math.round(u.y)].join(":")).join(","));
    f.pickup();
    f.collect(0);
    gear.add(d().gear);
    assert.equal(c.progress, 1);
    assert.equal(d().charge, 1);
    assert(d().laser >= 4.8);
    if (level === 1) assert(d().laser > 6);
    if (level === 3) assert(d().pulse > 3);
    if (level === 6) assert(d().freeze > 2.5);
    if (level === 7) assert.equal(d().focus, 4);
    if (level === 8) {
      f.pickup();
      assert(d().slower);
    }
  }
  assert.equal(formations.size, 10);
  assert.equal(gear.size, 10);
});
test("level ten mothership crosses both visible thresholds while staying cargo-gated", () => {
  const { c, d, f, tick } = setup(10);
  f.next(6);
  f.protect();
  tick(140);
  const u = f.units[0];
  f.hit(u, 48);
  assert.equal(d().nativePhase, 1);
  f.hit(u, 39);
  assert.equal(d().nativePhase, 2);
  f.hit(u, 999);
  assert.equal(u.hp, 1);
  assert.equal(c.progress, 0);
});

test("the last sector still supports a capture, rescue and escaped-carrier return", () => {
  for (const rescued of [true, false]) {
    const { c, f, s, tick, d } = setup(10);
    f.protect();
    for (let i = 0; i < 156 && !d().captured; i++) {
      s.solve();
      tick(1);
    }
    assert(d().captured, "the tractor beam can catch the wing ship");
    const first = f.carrier();
    for (let i = 0; i < 225 && !first.dive; i++) tick(1);
    assert(first.dive > 0, "the captured ship travels on the carrier's dive");
    if (rescued) {
      assert.equal(f.banner(first).es, d().word, "the rescue has its own marked window");
      f.hit(first, 5);
      assert(d().wing && !d().captured && d().rescues === 1);
    } else {
      for (let i = 0; i < 280 && d().escapes === 0; i++) tick(1);
      assert(d().captured && d().escapes === 1);
      f.next(2);
      assert(f.carrier() && f.carrier().dive > 0, "the next formation carries the same captive");
    }
    assert.equal(c.progress + c.wrong, 0, "the rescue stays separate from cargo grading");
  }
});
