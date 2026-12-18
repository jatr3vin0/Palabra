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
    `fixture:{bounce,gate,enemy,callTool,broadcast,milestone,pos,lose,
    place:(n,u,dh=0,speed=0)=>{ready=false;cam=rows[n][0].h;h=cam+dh;v=speed;x=aim=u;},
    guard:()=>armor=true, camp:n=>home=n,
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
const { ascent } = load("games/ascent");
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
  const s = ascent(c, radio),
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
test("tier calls survive skipping ledges without moving the platform at transition", () => {
  const { f, d, heard } = setup();
  const p = d().rows[4][0];
  for (const n of [11, 22, 31, 42]) {
    const before = d().rate,
      x = f.pos(p, 0);
    f.milestone(n);
    assert(d().rate > before);
    assert.equal(f.pos(p, 0), x);
    f.broadcast(2);
    f.broadcast(2);
  }
  assert.deepEqual(heard, [
    T.hundredA,
    T.twoHundredA,
    T.skyA,
    T.threeHundredA,
    T.spaceA,
    T.fourMaze,
  ]);
});
test("gear calls, charge limits, trampoline and spring", () => {
  const speeds = [];
  for (const n of [1, 8, 6, 13, 28]) {
    const { f, d, heard } = setup();
    const p = d().rows[n][0];
    f.bounce(p);
    speeds.push(d().v);
    if (n === 13 || n === 28) {
      for (let i = 0; i < 6; i++) f.broadcast(2);
      assert.equal(heard.at(-1), n === 13 ? T.hatA : T.rocketName);
      assert(d().thrust > 1);
      f.bounce(p);
      assert.equal(d().flights, 1);
    }
  }
  assert(
    speeds[0] < speeds[1] && speeds[1] < speeds[2] && speeds[3] < speeds[4],
  );
});
test("brown ledge fails without a bounce", () => {
  const { f, d, tick } = setup();
  const p = d().rows[2][1];
  assert(p.crack);
  f.place(2, p.x, 1, -200);
  tick(1);
  assert(p.gone && d().v < 0 && d().fragments === 1 && !d().bounces);
});
test("no grade from bypass or idle after a miss", () => {
  const { f, d, tick, c } = setup();
  f.place(6, d().rows[6][0].x, 1, -200);
  tick(1);
  assert(d().word && !d().bounces && !c.progress);
  f.place(5, 550);
  f.bounce(d().rows[5][1]);
  assert.equal(c.lives, 2);
  tick(65);
  assert(c.lives === 2 && c.wrong === 1 && d().retry);
  f.place(5, 170);
  f.bounce(d().rows[5][0]);
  assert(!c.progress);
});
test("unsteered pull persists, live correction counters it", () => {
  const { f, d, tick, s, heard, c } = setup();
  c.progress = 1;
  f.place(7, 275, 1, 190);
  tick(14);
  assert(d().x > 295 && d().danger > 0 && heard.includes(T.awayA));
  s.down({ x: 100, y: 800 });
  tick(12);
  assert(d().x < 195);
});
for (const armor of [true, false])
  test("vortex center with armor " + armor, () => {
    const { c, f, d, tick } = setup();
    c.progress = 2;
    f.camp(15);
    f.place(22, 355, 1);
    if (armor) f.guard();
    tick(2);
    assert.equal(c.lives, armor ? 3 : 2);
    assert(!d().armor && !c.wrong);
    if (!armor) {
      tick(80);
      assert(d().ready && d().h === d().rows[15][0].h);
    } else assert(d().shieldHits === 1 && d().phase > 0);
  });
for (const interaction of ["pulse", "stomp", "impact"])
  test("bat " + interaction, () => {
    const { c, s, f, d, tick } = setup();
    c.progress = 1;
    f.place(10, f.enemy(10), interaction === "stomp" ? 182 : 145, -120);
    if (interaction === "pulse") s.act();
    tick(1);
    assert(!c.wrong);
    if (interaction === "impact") assert.equal(c.lives, 2);
    else {
      assert.equal(c.lives, 3);
      assert.equal(d().cleared, 1);
      assert.equal(d().armor, interaction === "stomp");
    }
  });
test("100 varied ascents", () => {
  const losses = [];
  for (let seed = 1; seed <= 100; seed++) {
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
    c.speed = 0.8;
    for (let i = 0; i < 1100 && !c.over; i++) {
      s.solve();
      tick(6 + Math.floor(random() * 5));
    }
    assert(c.over, "stalled seed " + seed + " top " + d().top);
    if (!c.win) losses.push(seed);
    else assert.equal(c.progress, c.goal);
  }
  console.log("losses", JSON.stringify(losses));
  assert.equal(losses.length, 0);
});

test("the recovery net keeps the same word until a controlled landing", () => {
  const { d, c, f, tick, s } = setup();
  f.place(5, 550);
  f.callTool();
  f.bounce(d().rows[5][1]);
  const name = d().word;
  s.down({ x: 360, y: 720 });
  tick(57);
  assert.equal(d().nets, 1);
  assert(!c.progress && c.wrong === 1 && d().word === name);
  s.down({ x: 170, y: 720 });
  tick(62);
  assert(c.progress === 1 && c.lives === 2 && !d().word);
});
