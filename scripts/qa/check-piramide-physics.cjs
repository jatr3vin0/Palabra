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
 place:(i)=>{at=to=i;jump=0;grace=0;shield=0;},count,complete,arrive,cast,reveal,launch,
 silence:()=>{pair=cross=nextBall=nextHunter=Infinity},pair:()=>pair=0,cross:()=>cross=0,spawn:()=>nextHunter=0,star:()=>{balls=2;nextBall=0},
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
const { jade } = load("games/jade");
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
  const s = jade(c, radio),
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
  h.f.silence();
  return h;
}
function gold(h) {
  for (const p of h.d().tiles) p.value = p.layers;
  h.f.count();
  h.f.complete();
}
test("gold alone never clears a peak", () => {
  const h = field(6),
    { c, d, f, tick } = h;
  gold(h);
  assert(!d().clear);
  tick(160);
  assert(d().word);
  f.place(d().marks[0]);
  f.arrive();
  assert(!d().left);
  f.cast();
  assert(!d().clear);
  tick(295);
  assert(d().word);
  f.place(d().marks[0]);
  f.cast();
  assert.equal(c.progress, 2);
  assert(d().clear);
  tick(132);
  assert.equal(d().board, 2);
  assert(!d().word && d().left > 0);
});
test("runes cannot bypass the gold route", () => {
  const { f, d, c } = field();
  for (let j = 0; j < 2; j++) {
    f.reveal();
    f.place(d().marks[0]);
    f.cast();
  }
  assert.equal(c.progress, 2);
  assert(!d().clear && d().left);
});
for (const n of [0, 1, 2])
  test("disc count, audio and one payout " + n, () => {
    const h = field(),
      { c, d, f, heard } = h;
    c.progress = 2;
    for (let i = n; i < 2; i++) d().lifts[i].y = 0;
    gold(h);
    f.complete();
    assert.equal(c.extraCoins, 2 + n + (n === 2 ? 4 : 0));
    assert.equal(d().dividend, c.extraCoins);
    assert.equal(heard.at(-1), [T.noneJade, T.oneJade, T.twoJade][n]);
  });
test("toggle, wrong layer and gold phase", () => {
  const { f, d } = field(7);
  const tiles = d().tiles,
    k = tiles.findIndex((x) => x.fragile);
  tiles[k].value = tiles[k].layers;
  f.place(k);
  f.arrive();
  assert.equal(tiles[k].value, 0);
  const i = tiles.findIndex((p) => p.layers === 2 && p.value === 0);
  f.place(i);
  f.arrive();
  assert.equal(tiles[i].value, 1);
  f.arrive();
  assert.equal(tiles[i].value, 0);
  for (const p of tiles) if (p.layers === 2) p.value = 1;
  tiles[i].value = 0;
  f.arrive();
  assert(d().goldPhase);
  f.arrive();
  assert.equal(tiles[i].value, 2);
});
test("hatch, follow one hop, signal the landing, stop when idle", () => {
  const { f, d, tick, s, heard } = field();
  f.spawn();
  tick(210);
  assert.equal(d().chasers, 1);
  const snake = d().enemies[0],
    before = snake.pos;
  s.dir("right");
  tick(2);
  assert(snake.sign && snake.sign === heard.at(-1));
  const dest = snake.dest;
  tick(90);
  assert.equal(snake.pos, dest);
  assert.notEqual(dest, before);
  assert.equal(snake.last, 1);
  tick(60);
  assert.equal(snake.pos, dest);
});
test("lure only the nearby serpent and preserve other threats", () => {
  const { d, s, c, f, tick } = field();
  f.place(3);
  d().enemies.push(
    { pos: 1, dest: 1, step: 0, period: 0.6, ball: false, last: 0 },
    { pos: 2, dest: 2, step: 0, period: 4, ball: true },
  );
  s.dir("left");
  assert(d().ride && d().fallHunter);
  tick(60);
  assert.equal(d().at, 0);
  assert.equal(c.extraCoins, 6);
  assert.equal(d().enemies.length, 1);
  assert(d().enemies[0].ball);
});
for (const good of [true, false])
  test("twin target " + good, () => {
    const { d, f, c, tick, heard } = field();
    const i = good ? d().chosen : 1 - d().chosen;
    f.pair();
    f.place(1 + i);
    tick(1);
    assert.equal(heard.at(-1), [T.cleanJade, T.dirtyJade][d().chosen]);
    if (good) {
      assert(d().thaw > 0 && d().enemies[0].ice);
      assert.equal(c.extraCoins, 3);
      tick(60);
      assert(d().enemies[0].ice > 2);
    } else {
      assert.equal(c.lives, 2);
      assert(!c.wrong && !c.extraCoins);
      tick(150);
      assert.equal(d().enemies.length, 2);
    }
  });
test("opposite side runs move across the same row", () => {
  const { d, f, tick } = field();
  f.cross();
  tick(63);
  const a = d().enemies[0];
  assert.equal(a.dest - a.pos, a.sidestep);
  assert.equal(d().tiles[a.dest].r, d().tiles[a.pos].r);
  f.cross();
  tick(63);
  const b = d().enemies[1];
  assert.equal(b.dest - b.pos, -a.sidestep);
});
test("spoken star gives shield and points", () => {
  const { d, c, f, tick, heard } = field();
  f.place(0);
  f.star();
  tick(1);
  assert.equal(heard.at(-1), T.starJade);
  assert.equal(c.extraCoins, 2);
  assert(d().shield && !c.progress);
});
test("100 variable-cadence attempts, both rune positions", () => {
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
    for (let i = 0; i < 1900 && !c.over; i++) {
      s.solve();
      tick(7 + Math.floor(random() * 6));
    }
    assert(
      c.over && !c.wrong,
      "stalled seed " + seed + " level " + level + " left " + d().left,
    );
    if (!c.win) losses.push(seed);
    else assert.equal(c.progress, c.goal);
  }
  console.log("losses", JSON.stringify(losses));
  assert.equal(losses.length, 0);
});
