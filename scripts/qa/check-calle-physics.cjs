// Seed isolated ferry states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./ferry": {},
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
    `fixture:{safe,full,lane,launch,hop,ride,
    place:(x,r,at)=>{p=from={x,r};t=at;cool=0;delay=0},
    escort:()=>{guest=true;fly=0},
    theft:()=>{clock=8.01;full.add(2)},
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
const { ferry } = load("games/ferry");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol", "mar"].map((es, id) => ({ es, id }));
  const c = {
    lives: 3,
    t: 0,
    pad: { wide: 1, x: 0, y: 0 },
    score: 30,
    progress: 0,
    goal: level < 3 ? 4 : level < 5 ? 6 : 8,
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
        options: Array.from(
          { length: n },
          (_, i) => words[(count - 1 + i) % 5],
        ),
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
  const s = ferry(c, radio),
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

test("truck horn precedes a continuous position and faster speed", () => {
  const { d, tick, f, heard } = setup();
  tick(160);
  assert.ok(d().horns === 1 && !d().fast && heard.includes(T.flyFast));
  tick(75);
  assert.ok(d().fast);
  const x = (t) => f.lane(5, t).phase;
  assert.ok(Math.abs(x(3.41) - x(3.4)) > Math.abs(x(1.41) - x(1.4)) * 1.5);
  assert.ok(Math.abs(x(3.201) - x(3.199)) < 1);
});
test("wrong bay returns to a safe median with the same order", () => {
  const { d, f, c, tick } = setup();
  const w = d().call.target;
  f.place(216, 1, 2);
  f.hop("up");
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  tick(70);
  assert.equal(d().p.r, 4);
  assert.ok(f.safe(d().p, d().t));
  assert.equal(d().call.target, w);
});
test("croc costs one life and no Spanish error", () => {
  const { f, c } = setup();
  f.place(72, 1, 1);
  f.hop("up");
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("passenger and fly stack at a free dock", () => {
  const { f, c } = setup();
  f.place(72, 1, 2);
  f.escort();
  f.hop("up");
  assert.equal(c.progress, 1);
  assert.ok(c.extraCoins >= 7);
});
test("otter can steal or be driven off", () => {
  for (const save of [true, false]) {
    const { f, d, tick } = setup();
    f.theft();
    tick(1);
    assert.equal(d().otter, 2);
    if (save) {
      f.place(360, 1, 2);
      f.hop("up");
    }
    tick(310);
    assert.equal(f.full.has(2), save);
  }
});
test("diving support becomes unsafe on schedule", () => {
  const { f } = setup();
  let checked = false;
  for (let i = 0; i < 2000; i++) {
    const t = i * 0.01,
      a = f.lane(2, t);
    if (a.cycle > 5)
      for (let k of [-2, 1]) {
        const x = a.phase + k * a.gap;
        if (x > 25 && x < 693) {
          checked = true;
          assert.ok(!f.safe({ r: 2, x }, t));
        }
      }
  }
  assert.ok(checked);
});
test("hundred mixed crossings preserve orders and both banks", () => {
  let failures = [];
  for (let level = 1; level <= 10; level++)
    for (let j = 0; j < 10; j++) {
      const { c, d, tick, s } = setup(level);
      const next = c.round;
      c.round = (n) => {
        const a = next(n);
        a.target = a.options[(j + level + c.progress * 7) % n];
        return a;
      };
      c.speed = 0.55 + 0.05 * j;
      for (let i = 0; i < 2300 && !c.over; i++) {
        s.solve();
        tick(8);
      }
      if (!c.win || c.progress !== c.goal || c.wrong || d().bank !== 2)
        failures.push([level, j, c.progress, c.wrong, d().bank, d().loss]);
    }
  console.log(failures.length, failures.slice(0, 12));
  assert.equal(failures.length, 0);
});
