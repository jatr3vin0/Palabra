// Seed isolated swarm states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./swarm": {},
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
    `fixture:{foes,gems,gemsTick,shots,spawn,gate,ready,panic,
  set:(a,b)=>{x=a;y=b},
  reset:()=>{foes.length=0;shots.length=0;gems.length=0;immune=10;spawnT=500;},
  enter:()=>{unlocked=true;t=46;x=gate.x;y=gate.y},
  score:(n)=>mult=n,
  tag:()=>signal.target,
  change:()=>{signal=c.round(2)},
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
const { swarm } = load("games/swarm");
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
  const s = swarm(c, radio),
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
test("only a live matching foe doubles gem value", () => {
  for (const age of [-0.25, 0.8]) {
    const { d, tick, f } = setup();
    tick(2);
    f.reset();
    f.spawn(0);
    const a = f.foes[0];
    a.tag = f.tag();
    a.age = age;
    f.gems.push({ x: d().x, y: d().y, ttl: 5, bonus: false });
    f.gemsTick(0.01);
    assert.equal(d().mult, age < 0 ? 2 : 3);
    assert.equal(d().double, age >= 0);
  }
});
test("a tier call survives a pending well", () => {
  const { d, f, tick, heard } = setup();
  tick(2);
  f.score(7);
  f.gems.push({ x: d().x, y: d().y, ttl: 5, bonus: false });
  f.gemsTick(0.01);
  assert.equal(d().tier, 1);
  assert(heard.includes(d().word));
});
test("a one-second matching gate preserves its three drops through a changed order", () => {
  const { d, tick, f } = setup();
  tick(2);
  f.reset();
  f.spawn(0);
  f.spawn(1);
  f.spawn(0);
  assert(f.foes.every((a) => a.tag));
  const a = f.foes[2];
  assert(a.rich);
  tick(52);
  assert(a.age < 0);
  tick(12);
  assert(a.age > 0);
  f.change();
  f.shots.push({ x: a.x, y: a.y, vx: 0, vy: 0 });
  tick(1);
  assert.equal(d().richDrops, 1);
  assert.equal(d().gems, 3);
  assert.equal(d().named, 0);
});
test("portal cannot swallow a pending well at the end", () => {
  const { f, tick, c, d } = setup();
  tick(2);
  f.reset();
  f.enter();
  tick(2);
  assert(!c.over && d().target >= 0);
  c.progress = c.goal;
  tick(1);
  assert(c.win);
});
test("three named kills supply a pulse", () => {
  const { f, tick, d } = setup();
  tick(2);
  f.reset();
  for (let i = 0; i < 3; i++) {
    f.spawn(0);
    const a = f.foes[0];
    a.tag = f.tag();
    a.age = 1;
    f.shots.push({ x: a.x, y: a.y, vx: 0, vy: 0 });
    tick(1);
  }
  assert.equal(d().charges, 3);
  f.panic();
  assert.equal(d().charges, 2);
});
test("death resets multiplier and the matching gem restores half", () => {
  const { f, tick, d } = setup();
  tick(2);
  f.score(20);
  f.spawn(0);
  const a = f.foes[0];
  a.x = d().x;
  a.y = d().y;
  a.age = 1;
  tick(1);
  assert.equal(d().mult, 0);
  tick(69);
  f.gems.push({ x: d().x, y: d().y, ttl: 5, bonus: true, word: f.tag() });
  tick(1);
  assert(d().mult >= 11);
});
test("hundred mixed routes unlock the extraction gate", () => {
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
          ];
          return { options, target: options[(k + 13 * ++n) % 2], mode: "w2p" };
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
            d().t,
            d().target,
            d().unlocked,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
