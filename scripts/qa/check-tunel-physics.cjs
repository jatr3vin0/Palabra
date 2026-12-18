// Seed isolated wave states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": {},
  "./field": {},
  "./horizons": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{
 bug:(kind,x,d=.34,v=0)=>create(bugs,x,d,v,kind),shot:(x,d,center=true)=>{const s=create(rays,x,d,0,-1);s.center=center;s.intent=1},
 jump:x=>lane=target=x,stopGuns:()=>cool=1000,delay:()=>spawn=full-1,finish:()=>spawn=full,burst,
 friend:r=>{task="heart";vent=r;create(bugs,0,.8,.18,5).cargo=r},
 clear:()=>{bugs.length=rays.length=0},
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
const { descent } = load("games/vortex");
function setup(level = 1, radio = false) {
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
  const s = descent(c, radio),
    f = s.fixture;
  f.delay();
  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) s.update(1 / 60);
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(msg, fn) {
  fn();
  console.log("PASS", msg);
}
test("Zap warning leads damage by at least one second and leaving protects", () => {
  for (const stay of [true, false]) {
    const { c, tick, f, heard } = setup(1, true);
    f.stopGuns();
    f.bug(2, 0);
    tick(72);
    assert(heard.includes(T.zap));
    assert.equal(c.lives, 3);
    if (!stay) f.jump(2);
    tick(28);
    assert.equal(c.lives, stay ? 2 : 3);
    assert.equal(c.wrong, 0);
  }
});
test("Spikers telegraph, leave depth and yield to sustained fire", () => {
  const { s, tick, d, f, heard } = setup(1, true);
  f.bug(3, 3, 0.83);
  tick(65);
  assert(heard.includes(T.spines));
  assert.equal(d().spikes[3], 0);
  tick(33);
  assert(d().spikes[3] > 0.6);
  f.jump(3);
  tick(96);
  assert.equal(d().spikes[3], 0);
  assert(s.dbg().kills > 0);
});
test("Open V reflects the flipper and sends tanker children into distinct lanes", () => {
  const { tick, d, f } = setup(2);
  f.stopGuns();
  f.bug(0, 0, 0.55).flip = -1;
  tick(1);
  assert.equal(d().enemies[0].a, 1);
  f.clear();
  f.bug(1, 0);
  f.shot(0, 0.34);
  tick(1);
  assert.deepEqual(
    d().enemies.map((b) => b.a),
    [1, 2],
  );
});
test("Rim chase warns in both directions and allows point blank fire", () => {
  const { s, f, tick, c, d, heard } = setup(1, true);
  f.jump(2);
  f.bug(6, 0, 1);
  tick(24);
  assert(heard.includes(T.escapeRight));
  assert.equal(c.lives, 3);
  f.jump(10);
  tick(48);
  assert(heard.includes(T.escapeLeft));
  f.jump(0);
  s.act();
  tick(12);
  assert.equal(c.lives, 3);
  assert.equal(d().kills, 1);
});
test("Closed lap and open end-to-end run both shake off pursuit", () => {
  for (const level of [1, 2]) {
    const { s, tick, d, f, c } = setup(level);
    f.stopGuns();
    f.bug(0, level === 1 ? 6 : 1, 1);
    tick(1);
    for (let i = 0; i < 12; i++) {
      s.dir("right");
      tick(6);
    }
    assert.equal(d().escaped, 1);
    assert.equal(c.lives, 3);
  }
});
test("Rim grace expires, debits one hazard life and never grades", () => {
  const { tick, d, f, c } = setup();
  f.stopGuns();
  f.bug(0, 0, 1);
  tick(54);
  assert.equal(c.lives, 3);
  tick(14);
  assert.equal(c.lives, 2);
  assert(!c.wrong && !d().clean);
});
test("Wing beams pass through protected cargo, a direct shot costs points and spawns a Pulsar", () => {
  for (const protect of [true, false]) {
    const { d, f, c, tick } = setup();
    c.lives = 2;
    f.stopGuns();
    f.friend(c.round());
    f.shot(0, 0.8, !protect);
    tick(75);
    if (protect) {
      assert.equal(c.lives, 3);
      assert.equal(d().saves, 1);
    } else {
      assert.equal(c.score, 22);
      assert.equal(d().enemies[0].kind, 2);
    }
    assert(!c.wrong && !c.progress);
  }
});
test("Flare and vent never reload the spent charge", () => {
  const { s, f, c, tick, d } = setup(1, true);
  tick(110);
  s.down(d().markers[d().correct]);
  f.burst();
  c.power();
  tick(105);
  assert.equal(c.progress, 1);
  assert(d().split > 12);
  assert.equal(d().charges, 0);
});
test("Both open ends fire into three different lanes", () => {
  for (const x of [0, 12]) {
    const { f, c, tick, d } = setup(2);
    f.jump(x);
    c.power();
    tick(1);
    assert.equal(new Set(d().shots).size, 3);
  }
});
test("A late target holds the dive until credit is complete", () => {
  const { f, c, tick, d, s } = setup(3, true);
  f.finish();
  tick(470);
  assert(!d().dive && !c.over && !c.progress);
  for (let i = 0; i < 3000 && !c.over; i++) {
    if (i % 8 === 0) s.solve();
    tick(1);
  }
  assert(c.win && c.progress === 3 && !c.wrong);
});
test("Spike impact rolls back the dive and a safe lane then finishes", () => {
  const { f, c, tick, d } = setup();
  f.finish();
  d().spikes[0] = 0.8;
  tick(150);
  assert.equal(d().crashes, 1);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  f.jump(1);
  tick(200);
  assert(c.win);
});
test("A clean number gate changes the well, adds two real targets and completes the harder wave", () => {
  for (let level = 1; level <= 8; level++) {
    const { f, c, s, tick, d } = setup(level, true);
    c.progress = c.goal;
    f.finish();
    tick(2);
    assert(d().dive);
    s.down({ x: 360, y: 920 });
    assert.equal(d().l, level + 2);
    assert.equal(c.goal, 5);
    assert(!d().dive);
    for (let i = 0; i < 5400 && !c.over; i++) {
      if (i % 8 === 0) s.solve();
      tick(1);
    }
    assert(
      c.win && c.progress === 5 && !c.wrong && d().warpLeft === 0,
      "warp " + level,
    );
  }
});
test("Spent clears, damage and final worlds close the warp gate", () => {
  for (const mode of [1, 2, 9, 10]) {
    const { f, tick, s, d } = setup(mode);
    if (mode === 1) f.burst();
    if (mode === 2) {
      f.stopGuns();
      f.bug(0, 0, 1);
      tick(65);
    }
    f.finish();
    tick(2);
    s.act();
    assert(!d().warp && d().dive);
  }
});
