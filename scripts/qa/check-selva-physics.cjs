// Seed isolated canopy states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./canopy": {},
  "./thumbs": { axes: (c) => c.pad },
  "./field": {
    retain: (a, keep) => {
      let n = 0;
      for (const v of a) if (keep(v)) a[n++] = v;
      a.length = n;
    },
  },
  "./screen": { mobile: () => false },
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{pits,clouds,drops,damage,supplies,move,hero,bridgeTick,milestone,
score:(v)=>{score=v;milestone()},risk:()=>{blink=0;coat=false},stage:(v)=>{zone=v;age=0;px=360},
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
const { canopyRoute } = (mods["./canopyRoutes"] = load("games/canopyRoutes"));
const { canopy } = load("games/canopy");
const routes = Array.from({ length: 10 }, (_, i) => canopyRoute(i + 1));
assert.equal(new Set(routes.map((r) => r.name)).size, 10);
assert.equal(new Set(routes.map((r) => r.pits.join(","))).size, 10);
assert.equal(new Set(routes.map((r) => r.ledges.join(","))).size, 10);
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
    say: (w, ended) => { heard.push(w); ended?.(); },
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
  const s = canopy(c, radio),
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

test("bridge warns then explodes panel by panel", () => {
  const { d, f, c, heard } = setup();
  const b = f.pits[0];
  f.hero.x = b.x - 70;
  f.bridgeTick(0.01);
  assert.ok(heard.includes(T.fallingBridge));
  assert.equal(b.lost, 0);
  for (let i = 0; i < 44; i++) f.bridgeTick(1 / 60);
  assert.ok(b.lost > 0 && b.lost < 4);
  for (let i = 0; i < 40; i++) f.bridgeTick(1 / 60);
  assert.equal(b.lost, 4);
  assert.equal(c.lives, 3);
});
test("ten thousand protects one hazard and announces immediately", () => {
  const { f, d, c, heard } = setup();
  f.score(9999);
  assert.ok(!d().rescue);
  f.score(10000);
  assert.ok(d().rescue && heard.includes(T.tenC));
  f.risk();
  f.damage(true);
  assert.equal(c.lives, 3);
  assert.ok(!d().rescue && d().retry);
  f.score(15000);
  assert.ok(!d().rescue);
});
test("two score thresholds restore or bank hearts exactly once", () => {
  const { f, d, c, heard } = setup();
  c.lives = 2;
  f.score(4999);
  assert.equal(c.lives, 2);
  f.score(5000);
  assert.equal(c.lives, 3);
  f.score(15000);
  assert.equal(d().reserveLives, 1);
  f.score(15001);
  assert.equal(d().reserveLives, 1);
  assert.equal(heard.filter(w => w === T.templeClipMil).length, 2);
  f.risk();
  f.damage(true);
  assert.equal(d().reserveLives, 1);
  assert.equal(c.lives, 3);
});
test("a wrong crate costs a life even with a rescue", () => {
  const { d, c, f, tick } = setup();
  f.score(10000);
  f.hero.x = 413;
  f.hero.y = 633;
  f.supplies();
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  assert.equal(d().box, 0);
  assert.ok(d().rescue);
  tick(90);
  assert.ok(d().signal);
  assert.equal(d().box, 0);
});
test("bypassed cache cannot be skipped", () => {
  const { d, c, f, tick } = setup();
  tick(1);
  f.hero.x = 510;
  f.supplies();
  assert.equal(c.wrong, 0);
  assert.equal(c.progress, 0);
  assert.equal(d().box, 0);
  assert.ok(d().retry);
});
test("turret fires a tracking fan", () => {
  const { f, tick } = setup();
  f.clouds.length = 1;
  Object.assign(f.clouds[0], { kind: 0, timer: 0 });
  tick(1);
  assert.ok(f.drops.length >= 3);
  assert.notEqual(f.drops[0].dy, f.drops[1].dy);
});
test("a decoy summons a guard while a matching core advances", () => {
  const { d, c, f, tick } = setup(1);
  f.stage(2);
  tick(202);
  assert.equal(d().room, 1);
  tick(174);
  assert.ok(d().guards.length > 0);
  assert.equal(c.wrong, 0);
});

test("hundred mixed routes through the jungle", () => {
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
            { es: "pan", id: 3 },
          ];
          options.pop();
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
            d().zone,
            c.lives,
            d().boss.hp,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
