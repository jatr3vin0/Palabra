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
    `fixture:{radius,opening,wind,beatPosition,medal,crash,feather,trail,echo,flap,
 place:(i,dx,offset=0,velocity=0)=>{passed=i;home=Math.floor(i/12)*12;z=gates[i].x-dx;y=gates[i].y+offset;v=velocity;ready=false;lock=0;},
 airTime:n=>air=n,guard:()=>shield=true,remember:(u,h)=>{z=u;y=h;trail()},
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
const { glide } = load("games/glide");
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
  const s = glide(c, radio),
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
test("verbs track actual motion in both directions", () => {
  const { f } = setup();
  for (const t of [0, 1.1, 2.55, 3.6]) {
    f.airTime(t);
    const a = f.radius(1),
      opening = f.opening(1);
    f.airTime(t + 0.01);
    assert.equal(f.radius(1) > a, opening);
  }
});
test("wind moves falling bird in both directions", () => {
  const { f, d, tick } = setup();
  f.place(3, 140);
  tick(2);
  const down = d().v;
  f.place(8, 140);
  tick(2);
  assert(down > 34 && d().v < 34);
});
test("gold ring pays only once on a clean line", () => {
  const { f, c, tick, heard } = setup();
  for (const offset of [29, 0, 0]) {
    f.place(0, 3, offset);
    tick(1);
    assert.equal(c.extraCoins, offset ? 0 : 2);
  }
  assert(heard.includes(T.centerG));
});
test("night and day at ten gates and medals announced on crash", () => {
  for (const n of [10, 20, 30]) {
    const { d, f, c, tick, heard } = setup();
    c.progress = c.goal;
    f.place(n - 1, -54);
    tick(1);
    assert.equal(d().passed, n);
    assert.equal(heard.at(-1), n === 20 ? T.dayG : T.nightG);
    tick(5);
    assert(n === 20 ? d().evening === 0 : d().evening > 0);
    f.crash();
    assert.equal(heard.at(-1), [T.bronzeG, T.silverG, T.powerGold][n / 10 - 1]);
    assert.equal(c.lives, 2);
    assert(!c.wrong);
  }
});
test("recorded trajectory follows exact gate spacing after buffer wrap", () => {
  const { f, d } = setup();
  f.place(5, 40);
  for (let n = 0; n <= 600; n += 5) f.remember(n, 340 + n * 0.5);
  assert.equal(d().samples, 96);
  assert(
    Math.abs(d().echo - (340 + (600 - d().gates[5].x + d().gates[4].x) * 0.5)) <
      0.01,
  );
});
test("cracked gate absorbs only one brush, stone and deep collisions hurt", () => {
  for (const i of [4, 3]) {
    const { f, d, c, tick } = setup();
    f.place(i, 26, f.radius(i) - 12);
    tick(1);
    if (i === 4) {
      assert.equal(c.lives, 3);
      assert(d().flash > 0);
      f.place(i, 20, f.radius(i) - 12);
      tick(1);
    }
    assert.equal(c.lives, 2);
    assert(!c.wrong);
  }
  const { f, c, tick } = setup();
  f.place(4, 26, f.radius(4) + 17);
  tick(1);
  assert.equal(c.lives, 2);
});
test("rhythm grid, four count, miss, bonus and preserving the active opening", () => {
  const { f, d, heard, tick, c } = setup();
  c.progress = 1;
  for (let i = 12; i < 24; i++) {
    f.place(i, 0);
    assert(Math.abs(f.beatPosition() - 2 * (i - 11)) < 0.001);
  }
  for (let b = 0; b < 4; b++) {
    f.place(12 + Math.floor(b / 2), 252 - 126 * (b % 2));
    tick(1);
  }
  assert.deepEqual(heard, [T.chargeOne, T.chargeTwo, T.chargeThree, T.count4]);
  f.place(12, 189);
  f.flap();
  assert.equal(d().wide, -1);
  f.place(12, 126);
  const r = f.radius(12);
  f.flap();
  assert.equal(f.radius(12), r + 19);
  f.place(12, 0);
  const a = f.radius(12);
  f.flap();
  assert.equal(f.radius(12), a);
  assert.equal(d().wide, 13);
});
test("miss, wrong, recovery, companion and one shield", () => {
  const { f, d, tick, c, heard } = setup();
  f.place(2, 14);
  tick(1);
  const name = d().pending;
  assert(name && !c.wrong && !c.progress);
  f.place(5, 14, 57);
  tick(1);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  assert.equal(d().pending, name);
  f.place(8, 14, -57);
  tick(1);
  assert(
    d().shield && c.progress === 1 && d().friend === 13 && d().bonusGate === 9,
  );
  assert.equal(heard.at(-1), T.friendG);
  f.crash();
  assert.equal(c.lives, 2);
  assert(!d().shield);
  f.crash();
  assert.equal(c.lives, 1);
  assert.equal(c.wrong, 1);
});
test("an incomplete stretch cannot bypass the quota or consume another life", () => {
  for (const i of [11, 23, 35]) {
    const { f, d, tick, c } = setup();
    c.progress = Math.floor(i / 12);
    f.place(i, -54);
    tick(1);
    assert(d().failedQuota && !c.over && c.lives === 3 && !c.wrong);
    tick(80);
    assert.equal(d().passed, i - 11);
    assert(d().ready);
  }
});
function stress(N = 100) {
  const losses = [],
    errors = [];
  let wins = 0,
    wrong = 0,
    hits = 0;
  for (let seed = 1; seed <= N; seed++) {
    let state = seed;
    const random = () =>
      (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    const level = ((seed - 1) % 10) + 1,
      { c, s, d, tick } = setup(level);
    c.goal = level < 3 ? 3 : level < 5 ? 5 : 6;
    const round = c.round.bind(c);
    c.round = () => {
      const r = round();
      if (random() < 0.5) r.options.reverse();
      return r;
    };
    c.speed = 0.8 * (1 + 0.06 * (level - 1));
    for (let i = 0; i < 1400 && !c.over; i++) {
      const before = c.lives,
        prev = c.wrong;
      s.solve();
      tick(seed <= 50 ? 8 : 6 + Math.floor(random() * 4));
      if (c.lives !== before)
        errors.push([level, d().passed, c.wrong === prev ? "impact" : "miss"]);
    }
    assert(c.over, "stalled seed " + seed + " passed " + d().passed);
    if (!c.win) losses.push(seed);
    else {
      assert.equal(c.progress, c.goal);
      wins++;
    }
    wrong += c.wrong;
    hits += 3 - c.lives;
  }
  console.log({ wins, wrong, hits, losses }, errors.slice(0, 12));
  assert.equal(losses.length, 0);
}
stress(500);

test("companion leaves after exactly five following openings", () => {
  const { d, f, tick } = setup();
  f.place(2, 14, -57);
  tick(1);
  assert.equal(d().remainingFlight, 5);
  for (let n = 2; n <= 7; n++) {
    f.place(n, -54);
    tick(1);
    assert.equal(d().remainingFlight, 7 - n);
  }
});
test("every breathing sign matches the gap through the full cycle", () => {
  for (let level = 1; level <= 10; level++) {
    const { f } = setup(level);
    for (let i = 1; i < 36; i += 4) {
      const drum = i >= 12 && i < 24;
      const phase = (k) => {
        f.airTime(k / (1.95 + 0.04 * level));
        f.place(i, 252 - (126 * k) / Math.PI);
      };
      for (let j = 0; j < 120; j++) {
        const k = ((j + 0.25) * Math.PI) / 60;
        phase(k);
        const r = f.radius(i),
          opens = f.opening(i);
        phase(k + 0.0001);
        assert.equal(
          f.radius(i) > r,
          opens,
          level + " gate " + i + " step " + j,
        );
        assert(r >= 96);
      }
      if (drum) {
        f.place(i, 0);
        const crossing = f.radius(i);
        f.place(i, 126);
        assert(crossing - f.radius(i) > 40);
      }
    }
  }
});
test("a cracked pipe or shield cannot farm center rings and streaks", () => {
  for (const i of [4, 0]) {
    const { f, c, tick, d } = setup();
    if (i === 0) f.guard();
    f.place(i, 30, f.radius(i) - 12);
    tick(1);
    assert(d().cracks + d().saves === 1);
    f.place(i, 2);
    tick(1);
    f.place(i, -54);
    tick(1);
    assert.equal(c.extraCoins, 0);
    assert.equal(d().perfect, 0);
    assert.equal(d().combo, 0);
  }
});
test("shield recentering cannot pick a feather by gravity", () => {
  const { f, c, tick, d } = setup();
  f.guard();
  f.place(2, 52, f.radius(2) - 5);
  tick(15);
  assert.equal(d().pending, "casa");
  assert(!c.wrong && !c.progress && c.lives === 3);
});
