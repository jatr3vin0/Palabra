// Seed isolated citadel states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./squadron": {},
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
    `fixture:{cease:()=>{gun=300},foes,bolts,medals,pulse,hurt,aim,vulnerable,destroy,
  tag:()=>signal.target,
  swap:()=>signal=c.round(2),
  fatal:()=>{rank=2;immune=0;hull=1;hurt()},
  clear:()=>{immune=300;wave=300;gun=300},
  set:(a,b)=>{x=tx=a;y=ty=b},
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
const { siege } = load("games/citadel");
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
  const s = siege(c, radio),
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
test("turret armor survives a bomb before the order and on a mismatched call", () => {
  const { f, tick, d } = setup();
  f.cease();
  tick(40);
  const a = f.foes[0];
  assert(a.ground && !f.vulnerable(a));
  f.pulse();
  assert.equal(a.hp, 6);
  tick(75);
  assert(f.vulnerable(a));
  const w = a.tag;
  f.swap();
  assert(!f.vulnerable(a));
  f.pulse();
  assert.equal(a.hp, 6);
  assert.equal(a.tag, w);
});
test("medals retain the destroyed turret's picture and double points on the matching call", () => {
  for (const match of [false, true]) {
    const { f, tick, d } = setup();
    f.cease();
    tick(63);
    const a = f.foes[0];
    f.destroy(a);
    const medal = f.medals[0];
    assert.equal(medal.tag, f.tag());
    if (!match) f.swap();
    f.set(medal.x, medal.y);
    tick(1);
    assert.equal(d().points, match ? 200 : 100);
  }
});
test("a bomb cancels incoming fire and damages only unlocked targets", () => {
  const { f, tick, d } = setup();
  f.cease();
  tick(62);
  f.aim(270, 350, 0);
  assert(d().bolts);
  f.pulse();
  assert.equal(d().bolts, 0);
  assert.equal(f.foes[0].hp, 2);
});
test("recovery stays on screen after a high death and restores partial or full power", () => {
  for (const full of [false, true]) {
    const { f, tick, d, c, heard } = setup();
    f.cease();
    tick(63);
    f.set(137, 433);
    f.fatal();
    assert.equal(c.lives, 2);
    assert.equal(d().rank, 0);
    assert(heard.includes(f.tag().es));
    const m = f.medals[0];
    assert(m.y >= 235);
    f.clear();
    f.set(550, 785);
    tick(full ? 146 : 85);
    f.set(m.x, m.y);
    tick(1);
    assert.equal(d().rank, full ? 2 : 1);
  }
});
test("missing the cargo deadline keeps orders active without spawning the fortress", () => {
  const { f, tick, d, c } = setup();
  f.clear();
  tick(2100);
  assert(!c.progress && !d().warning && d().arrival > d().t);
  assert(!c.over);
});
test("the Spanish warning precedes two curtains of fire and a collectible bomb", () => {
  const { c, f, tick, d, heard } = setup();
  c.progress = c.goal;
  f.clear();
  tick(1510);
  assert(heard.includes(T.bombAlert) && !d().storm);
  const b = f.medals.find((a) => a.kind === 1);
  assert(b);
  f.set(b.x, 550);
  tick(111);
  assert.equal(d().charges, 3);
  assert.equal(d().storm, 1);
  assert(d().bolts >= 10);
  f.cease();
  tick(40);
  assert.equal(d().storm, 2);
  assert(d().bolts >= 20);
});
test("hundred mixed flights finish all orders and the fortress", () => {
  for (let l = 1; l <= 10; l++)
    for (let k = 0; k < 10; k++) {
      const { c, s, tick, d, f } = setup(l);
      let n = 0,
        sides = 0;
      c.round = () => {
        const options = [
          { es: "sal", id: 1 },
          { es: "mar", id: 2 },
        ];
        return {
          target: options[((++n * 13 + k) % 7) % 2],
          options,
          mode: "w2e",
        };
      };
      c.speed = 0.55 + k * 0.05;
      for (let j = 0; j < 4800 && !c.over; j++) {
        s.solve();
        tick(3);
        const a = d();
        if (a.t >= a.arrival && (a.hp[0] || a.hp[1])) {
          const i =
            a.hp[0] && a.hp[1] ? ((n * 13 + k) % 7) % 2 : a.hp[0] ? 0 : 1;
          assert.equal(f.tag().id, i + 1);
          sides |= 1 << i;
        }
      }
      assert(
        sides === 3 && c.win && c.progress === c.goal && !c.wrong,
        JSON.stringify([l, k, c.progress, c.wrong, d().hp]),
      );
    }
});
