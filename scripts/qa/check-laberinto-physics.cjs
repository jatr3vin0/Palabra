// Seed isolated maze states in the production scene. No live player or save data.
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
  const src = fs
    .readFileSync("src/quest/" + path + ".ts", "utf8")
    .replace(
      "dbg: () => ({",
      `fixture:{setup,step,guard,danger,neighbor,place:(n)=>{me=from=n;shield=cool=0;},floor:n=>{floor=n;setup()},},dbg:()=>({`,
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
const { garden } = load("games/garden");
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
  const s = garden(c, radio),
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
test("30 layouts, 60 hammer routes and locked shortcuts", () => {
  const layouts = new Set();
  for (let i = 1; i <= 10; i++)
    for (let floor = 1; floor <= 3; floor++) {
      const { d, f, c } = setup(i, false);
      f.floor(floor);
      layouts.add(d().walls.sort().join());
      f.place(107);
      f.step(3);
      assert(d().hammer);
      for (const [j, n] of [82, 38].entries()) {
        assert(!d().walls.includes(n + 11));
        f.place(n + 11);
        f.step(1);
        assert(d().walls.includes(n));
        const a = d().tools[j];
        f.place(a + 11);
        f.step(1);
        f.place(n + 11);
        f.step(1);
        assert(!d().walls.includes(n));
      }
      assert.equal(c.extraCoins, 2);
    }
  assert.equal(layouts.size, 30);
});
test("both key orders re-lock and preserve the other key on all later floors", () => {
  for (let l = 1; l <= 10; l++)
    for (let floor = 2; floor <= 3; floor++)
      for (let alt = 0; alt < 2; alt++) {
        const { d, f } = setup(l, false);
        f.floor(floor);
        f.step(2);
        const target = d().tools[0];
        f.place(target + 11);
        f.step(1);
        assert.equal(d().inventory, 3);
        const gate = alt ? d().alt : d().gates[0];
        assert(!d().walls.includes(gate));
        f.place(gate);
        f.step(1);
        const used = d().primary ^ alt;
        assert.equal(d().spent, 1 << used);
        assert.equal(d().inventory, 1 << (1 - used));
        assert.equal(d().checkpoint, gate - 11);
        assert(
          d().walls.includes(gate) &&
            d().walls.includes(d().alt) &&
            d().walls.includes(d().gates[0]),
        );
        assert.equal(d().gates[1], used ? 34 : 42);
        assert(!d().walls.includes(d().gates[1]));
        f.place(d().gates[1]);
        f.step(1);
        assert.equal(d().spent, 3);
        assert.equal(d().inventory, 0);
      }
});
test("spare cannot bypass an outstanding word", () => {
  const { c, d, f } = setup();
  c.goal = 6;
  c.progress = 2;
  f.floor(2);
  f.step(2);
  f.place(99);
  f.step(1);
  f.place(d().alt);
  f.step(1);
  assert.equal(d().keys, 1);
  assert(d().walls.includes(d().gates[1]));
  f.place(55);
  f.step(1);
  assert.equal(c.progress, 4);
  assert.equal(d().keys, 2);
});
test("wrong chest costs exactly one life, same target can be recovered", () => {
  const { d, f, c } = setup();
  const w = d().word;
  for (const n of [109, 109, 99]) {
    f.place(n);
    f.step(1);
    if (n === 109) assert.equal(d().word, w);
  }
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  assert.equal(c.progress, 1);
});
test("guard pursuit, fixed sentry beam, moving patrol, alarm and moss", () => {
  const { f, d, tick, c } = setup();
  f.place(44);
  const x = d().chaser;
  tick(30);
  assert(d().chaser < x);
  assert.equal(f.guard(1, 4), 0);
  assert(!f.danger(12, 2) && f.danger(12, 4) && !f.danger(17, 4));
  assert.notEqual(f.guard(9, 1), f.guard(9, 3));
  f.place(102);
  f.step(0);
  assert.equal(d().alarm, 10);
  f.place(106);
  f.step(3);
  assert(!d().alarm && d().shield);
  f.place(11);
  tick(1);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("torch, gust shelter and two map halves, only gold pays", () => {
  const { f, c, d, tick, heard } = setup();
  f.floor(3);
  f.place(99);
  f.step(3);
  assert.equal(d().reach, 290);
  // Test the gust in an exposed corridor outside the new pursuit route.
  f.place(89);
  tick(430);
  assert.equal(d().reach, 144);
  assert(heard.includes(T.windF));
  f.place(44);
  assert.equal(d().reach, 290);
  const a = d().gold,
    b = 120 - a;
  f.place(b - 1);
  f.step(3);
  assert(!c.extraCoins && !d().shield);
  assert([1, 2].includes(d().fragments));
  f.place(a - 1);
  f.step(3);
  assert.equal(c.extraCoins, 2);
  assert.equal(d().fragments, 3);
  assert.equal(d().shield, 6);
});
test("flood crosses the displayed line and high ground stops it", () => {
  const { c, d, f, tick } = setup();
  f.floor(2);
  tick(600);
  assert(!d().water);
  f.step(2);
  tick(120);
  assert(d().flood > 818);
  tick(30);
  assert(d().dead);
  assert.equal(c.wrong, 0);
  tick(70);
  assert(!d().water);
  f.place(34);
  f.step(1);
  tick(1200);
  assert(d().high && !d().water);
});
test("exit guardian locks on, hits, then accepts three movements without new grades", () => {
  const { c, d, f, tick } = setup();
  c.progress = 2;
  f.floor(3);
  f.place(99);
  f.step(1);
  const a = d().tools[1];
  f.place(a + 11);
  f.step(1);
  f.place(d().gates[1]);
  f.step(1);
  f.place(27);
  tick(165);
  assert.equal(d().attack, 27);
  tick(60);
  assert.equal(c.lives, 2);
  tick(70);
  for (let i = 0; i < 3; i++) {
    f.place(d().pad + 11);
    f.step(1);
    assert.equal(d().duel, i + 1);
  }
  assert.equal(c.progress, 3);
  assert.equal(c.wrong, 0);
});

test("Side corridors capture without grading and the tracker respects junctions", () => {
  for (let l = 1; l <= 10; l++)
    for (let floor = 1; floor <= 3; floor++)
      for (const cell of [45, 75]) {
        const { f, c, d, tick } = setup(l);
        f.floor(floor);
        f.place(cell);
        assert(!d().walls.includes(cell));
        for (let i = 0; i < 480 && !d().dead; i++) {
          tick(1);
          if (d().chaseRow !== 5) assert.equal(d().chaser, cell % 11);
        }
        assert(d().dead);
        assert.equal(c.lives, 2);
        assert.equal(c.wrong, 0);
        assert.equal(c.progress, 0);
        tick(80);
        assert(!d().dead);
        assert.equal(d().me, 104);
      }
});
test("Chase turns, silent refuge, reacquisition and once-only evasion payout", () => {
  for (let l = 1; l <= 10; l++) {
    const { f, c, d, tick } = setup(l);
    f.place(75);
    c.power();
    for (let i = 0; i < 330 && d().chaseRow < 5.5; i++) tick(1);
    assert(d().chaseRow >= 5.5);
    f.place(63);
    f.step(0);
    assert(d().evaded && d().hiddenFor === 2.5);
    assert.equal(c.extraCoins, 1);
    tick(240);
    assert.equal(d().chaseRow, 5);
    assert.equal(d().hiddenFor, 2.5);
    f.step(0);
    tick(16);
    f.step(3);
    assert.equal(c.extraCoins, 1);
    tick(16);
    f.step(0);
    tick(120);
    assert(d().hiddenFor > 0 && !d().dead);
    tick(75);
    assert(!d().hiddenFor);
    assert(d().chaser < 9);
  }
});
test("Gold adds six real seconds to an existing shield, never pays twice", () => {
  for (let l = 1; l <= 10; l++)
    for (let floor = 1; floor <= 3; floor++) {
      const { f, c, d, tick } = setup(l);
      f.floor(floor);
      const n = d().gold;
      f.place(n - 1);
      c.power();
      f.step(3);
      assert.equal(d().shield, 12);
      assert.equal(c.extraCoins, 2);
      c.power();
      assert.equal(d().shield, 12);
      tick(16);
      f.step(0);
      tick(16);
      const prev = d().shield;
      f.step(3);
      assert.equal(d().shield, prev);
      assert.equal(c.extraCoins, 2);
      assert.equal(c.progress, 0);
    }
});
test("A wrong chest under pursuit costs one life with time to escape", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, c, d, tick } = setup(level);
    c.goal = 6;
    f.floor(1);
    f.place(99);
    f.step(1);
    const word = d().word;
    f.place(65);
    c.power();
    tick(290);
    assert.equal(d().chaser, 10);
    f.step(1);
    tick(42);
    assert.equal(c.wrong, 1);
    assert.equal(c.lives, 2);
    assert.equal(d().word, word);
    assert(!d().dead);
    assert.equal(c.progress, 1);
    f.place(55);
    f.step(1);
    assert.equal(c.progress, 2);
  }
});
let failed = 0;
for (let l = 1; l <= 10; l++)
  for (let i = 0; i < 10; i++) {
    const { c, s, f, tick, d } = setup(l);
    c.goal = l < 3 ? 3 : l < 5 ? 5 : 6;
    c.speed = [0.8, 0.6, 1][i % 3];
    const orig = c.round.bind(c);
    let n = i;
    c.round = () => {
      const r = orig();
      if (n & 1) r.options.reverse();
      n = (n * 31 + 13) % 29;
      return r;
    };
    f.floor(1);
    const seq = [];
    let prev = "",
      same = 0;
    for (let k = 0; k < 1200 && !c.over; k++) {
      s.solve();
      tick(8);
      const a = d(),
        v = [
          a.floor,
          a.me,
          a.keys,
          a.tools[a.keys] ?? a.pad,
          a.dead ? "-" : "",
        ].join(":");
      if (v !== prev) {
        prev = v;
        same = 0;
        seq.push(v);
      } else if (++same > 65) break;
    }
    if (!c.win || c.progress !== c.goal) {
      if (++failed < 6)
        console.log(
          l,
          i,
          seq.slice(-10).join(" "),
          d().chaser,
          d().gates,
          d().shield,
        );
    }
  }
assert.equal(failed, 0);
console.log("PASS 100 mixed speed, goal and chest sequences");
