// Seed isolated wave states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { powerName: (c, s) => (c.banner = s) },
  "./field": {},
  "./horizons": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{point,damage,
    pay:(ok=true,k=0)=>{task="vent";vent=c.round();collect(ok?0:1,k)},
    advance:()=>{immune=0},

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
  for (let level = 1; level <= 10; level++) {
    const { s, tick, d, f, c } = setup(level);
    f.stopGuns();
    f.bug(0, d().open ? 1 : Math.floor(d().n / 2), 1);
    tick(1);
    for (let i = 0; i < d().n - Number(d().open); i++) {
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
test("long spikes strike before short spikes at each depth across all ten routes", () => {
  for (let level = 1; level <= 10; level++) {
    const a = setup(level),
      b = setup(level);
    for (const run of [a, b]) run.f.finish();
    a.d().spikes[0] = 0.86;
    b.d().spikes[0] = 0.31;
    a.tick(125);
    b.tick(125);
    assert.equal(a.d().crashes, 1);
    assert.equal(b.d().crashes, 0);
    b.tick(48);
    assert.equal(b.d().crashes, 1);
    for (const run of [a, b]) {
      assert.equal(run.c.lives, 2);
      assert(!run.c.wrong);
      run.f.jump(1);
      run.tick(200);
      assert(run.c.win);
    }
  }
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
    const { f, c, s, tick, d, heard } = setup(level, true);
    c.progress = c.goal;
    f.finish();
    tick(2);
    assert(d().dive);
    s.down({ x: 360, y: 920 });
    assert.equal(d().l, level + 2);
    const numbers = [
      T.blThree,
      T.blFour,
      T.blFive,
      T.blSix,
      T.blSeven,
      T.blEight,
      T.blNine,
      T.blTen,
    ];
    assert.equal(heard.at(-2), numbers[level - 1]);
    assert.equal(heard.at(-1), d().well);
    assert.equal(d().shape, level + 1);
    assert.equal(d().open, level === 5);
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
test("ten named wells with distinct routes and reachable rim stops", () => {
  const paths = new Set(),
    names = new Set();
  for (let level = 1; level <= 10; level++) {
    const { d, f, s, tick, heard } = setup(level, true);
    f.stopGuns();
    const { n, positions, well } = d();
    assert.equal(heard[0], well);
    names.add(well);
    paths.add(
      positions
        .map((p) => [Math.round(p.x), Math.round(p.y)].join(":"))
        .join(";"),
    );
    for (let i = 0; i < n; i++) {
      const p = f.point(i, 1);
      assert(
        p.x > 37 && p.x < 683 && p.y > 325 && p.y < 808,
        "rail bounds " + level + " " + i,
      );
      s.down(d().positions[i]);
      s.up();
      tick(8);
      assert(Math.abs(d().lane - i) < 0.01, "rim " + level + " " + i);
    }
  }
  assert.equal(paths.size, 10);
  assert.equal(names.size, 10);
});
test("star salvo ends after six seconds and leaves the longer split intact", () => {
  const { f, d, c, tick } = setup(6, true);
  f.pay();
  tick(1);
  assert.equal(new Set(d().shots).size, 5);
  assert.equal(c.banner, "5 beams · 6 s");
  c.progress = c.goal;
  tick(403);
  assert(!d().powerTime && d().split > 7 && new Set(d().shots).size === 3);
});
test("bridge turbo rewards one crossing before expiry", () => {
  const { f, s, d, tick, c } = setup(7, true);
  f.pay();
  assert.equal(d().bridgeEnd, 12);
  s.down(d().positions[12]);
  s.up();
  tick(45);
  assert(d().shield && c.extraCoins === 1 && d().lane === 12);
  tick(8);
  assert.equal(c.extraCoins, 1);
});
test("shield absorbs two hits, heart heals or banks relief, misses never power up", () => {
  for (let level = 6; level <= 10; level++) {
    const { f, d, c } = setup(level, true);
    f.pay(false);
    assert.equal(c.lives, 2);
    assert(
      !d().powerTime &&
        !d().medic &&
        !d().solar &&
        !d().armor &&
        d().bridgeEnd < 0,
    );
  }
  const { f, d, c } = setup(8, true);
  f.pay();
  for (let i = 1; i >= 0; i--) {
    f.advance();
    f.damage();
    assert.equal(d().armor, i);
    assert.equal(c.lives, 3);
  }
  f.advance();
  f.damage();
  assert.equal(c.lives, 2);
  assert(!c.wrong);
  const h = setup(9, true);
  h.c.lives = 2;
  h.f.pay();
  assert.equal(h.c.lives, 3);
  assert(!h.d().medic);
  h.f.pay();
  assert(h.d().medic);
  h.f.advance();
  h.f.damage();
  assert(!h.d().medic && h.c.lives === 3);
});
test("rotating solar rim burns spikes, slows hostiles and preserves cargo velocity", () => {
  const { f, d, tick } = setup(10, true);
  f.stopGuns();
  const start = d().positions[0].x;
  d().spikes.fill(0.65);
  f.pay();
  assert(!d().spikes.some(Boolean));
  const foe = f.bug(0, 2, 0.1, 0.2),
    friend = f.bug(5, 3, 0.1, 0.2);
  friend.cargo = {};
  tick(30);
  assert(Math.abs(foe.d - 0.15) < 0.001 && Math.abs(friend.d - 0.2) < 0.001);
  assert(d().positions[0].x > start + 15 && d().solar > 0);
});
