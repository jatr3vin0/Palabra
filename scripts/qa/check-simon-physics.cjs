// Seed isolated chimes states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./chimes": {},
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
    `fixture:{strike,fail,step,seq,set,
    bossAt:n=>{rounds=n;boss=true;phase="listen";timer=.01;index=0;solo=-1;shield=false;seq.length=3},
    soloAt:()=>{phase="echo";timer=.01;index=solo=0},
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
mods["./choir"] = load("games/choir");
const { T } = (mods["../spoken"] = load("spoken"));
const { chimes } = load("games/chimes");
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
    goal: level < 3 ? 2 : 4,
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
      return { target, options: [...words], mode: "w2p" };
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
  const s = chimes(c, radio),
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

test("early beat is physical and shield can absorb it", () => {
  const { s, c, d, tick, f } = setup();
  f.bossAt(11);
  tick(2);
  assert.ok(!d().live);
  c.power();
  f.strike(d().seq[0]);
  assert.equal(c.lives, 3);
  assert.equal(c.wrong, 0);
  assert.ok(!d().shield);
});
test("expired solo is not a vocabulary error", () => {
  const { d, c, tick, f } = setup();
  f.soloAt();
  tick(2);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(d().phase, "retry");
});
test("boss window opens and closes at different speeds", () => {
  for (const v of [0.55, 0.8, 1]) {
    const { c, d, tick, f } = setup(10);
    c.speed = v;
    f.bossAt(11);
    tick(2);
    assert.ok(!d().live);
    for (let i = 0; i < 320 && !d().live; i++) tick(1);
    assert.ok(d().live);
    f.strike(d().seq[0]);
    assert.equal(d().index, 1);
    assert.equal(c.wrong, 0);
  }
});
test("a missed boss beat costs one life and repeats the same note", () => {
  const { d, c, f, tick } = setup();
  f.bossAt(7);
  tick(2);
  const word = d().spoken;
  for (let i = 0; i < 320 && c.lives === 3; i++) tick(1);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  for (let i = 0; i < 320 && d().phase !== "echo"; i++) tick(1);
  assert.equal(d().spoken, word);
});
test("final tempo accelerates and remains legible", () => {
  const { d, f } = setup(10);
  f.bossAt(10);
  const p = f.step();
  f.bossAt(11);
  assert.ok(f.step() < p && f.step() >= 0.29);
});
test("three perfect phrases earn protection and the fifth rotates words", () => {
  const { d, c, f, s, tick } = setup(4);
  const first = f.set.options[0];
  for (let i = 0; i < 3600 && d().rounds < 5; i++) {
    s.solve();
    tick(3);
    if (d().rounds === 3) assert.ok(d().shield);
  }
  assert.equal(d().rounds, 5);
  for (let i = 0; i < 160 && d().phase === "extend"; i++) tick(1);
  assert.notEqual(f.set.options[0], first);
  assert.equal(c.wrong, 0);
});
test("hundred mixed melodies finish their coda", () => {
  const orig = Math.random;
  let seed = 111;
  Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  try {
    for (let l = 1; l <= 10; l++)
      for (let k = 0; k < 10; k++) {
        const { d, c, s, tick } = setup(l);
        c.speed = 0.55 + 0.05 * k;
        for (let i = 0; i < 6000 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        assert.ok(
          c.win && c.lives === 3 && c.progress === c.goal && !c.wrong,
          JSON.stringify([l, k, d().phase, d().rounds, c.progress, c.lives]),
        );
      }
  } finally {
    Math.random = orig;
  }
});
test("duet: the spoken beat costs a life even through a shield and repeats the same word", () => {
  for (let l = 1; l <= 10; l++) {
    const { c, d, f, s, tick, heard } = setup(l);
    for (
      let i = 0;
      i < 6500 &&
      !(
        d().duet &&
        d().phase === "echo" &&
        d().index === (d().solo === 1 ? 3 : 2) &&
        !d().lock
      );
      i++
    ) {
      s.solve();
      tick(1);
    }
    const a = d(),
      pos = a.solo === 1 ? 3 : 2,
      word = f.set.options[a.seq[pos]].es,
      credit = c.progress;
    assert(a.duet && a.shield && !a.reverse && a.index === pos);
    const before = heard.length;
    f.strike((a.seq[pos] + 1) % 4);
    assert.equal(c.wrong, 1);
    assert.equal(c.lives, 2);
    assert.equal(c.progress, credit);
    for (let i = 0; i < 1800 && d().phase !== "echo"; i++) tick(1);
    assert(heard.slice(before).includes(word));
    assert.equal(f.set.options[d().seq[pos]].es, word);
    for (let i = 0; i < 1600 && d().rounds === 4; i++) {
      s.solve();
      tick(1);
    }
    assert.equal(c.progress, c.goal);
    assert.equal(c.wrong, 1);
    assert.equal(c.lives, 2);
  }
});

test("surge extends the response without delaying or closing a boss beat", () => {
  for (const before of [true, false]) {
    const { d, c, tick, f } = setup(10);
    c.speed = 1;
    f.bossAt(11);
    tick(2);
    if (before) c.power();
    tick(62);
    assert.ok(d().live);
    if (!before) c.power();
    assert.ok(d().live);
    tick(145);
    assert.ok(d().live);
    f.strike(d().seq[0]);
    assert.equal(d().index, 1);
  }
});
