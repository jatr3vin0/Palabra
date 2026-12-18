// Seed isolated roost states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./roost": {},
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
    `fixture:{take,
    bonus:v=>{wave=v-1;rivals.length=0;eggs.length=0;round()},
    hatch:()=>{eggs[0].age=10;hero.x=eggs[0].x+260},
    grab:()=>{hero.safe=0;hit()},
    brake:()=>{skid=1;steer=-1;hero.vx=210;hero.flap=0;flap()},
    last:()=>{wave=waves;rivals.length=eggs.length=0},
    dive:v=>{wind=c.round(2);icon=v?0:1;marked={x:hero.x,y:hero.y,vx:0,vy:0,age:1,gone:false};plunge()}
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
const { roost } = load("games/roost");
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
  const s = roost(c, radio),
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
test("three ordered catches pay triple and a rescue", () => {
  const { c, d, f, heard } = setup();
  f.bonus(3);
  for (const n of [1, 2, 3]) f.take(n);
  assert.equal(d().ordinalBonus, 9);
  assert.equal(c.extraCoins, 9);
  assert(d().rescue);
  assert.deepEqual(heard.slice(-3), [T.firstEgg, T.secondEgg, T.thirdEgg]);
});
test("out of order skips an already caught egg", () => {
  const { c, d, f, heard } = setup();
  f.bonus(3);
  f.take(2);
  assert.equal(d().ordinal, 1);
  f.take(1);
  assert.equal(heard.at(-1), T.thirdEgg);
  f.take(3);
  assert.equal(c.extraCoins, 3);
  assert(!d().rescue);
});
test("sixth wave has moving ordinal eggs, hatching creates a hunter", () => {
  const { d, f, tick } = setup(10);
  f.bonus(6);
  assert.equal(d().eggs.length, 3);
  assert(d().eggs.every((e) => e.vx !== 0));
  f.hatch();
  tick(2);
  assert(d().hatched && d().rivals.some((r) => r.mind === 3));
});
test("low altitude loses defense and a counterflap arrests the skid", () => {
  const { f, d } = setup();
  f.grab();
  assert(!d().shield);
  f.brake();
  assert.equal(d().skid, 0);
  assert(d().hero.vx < 0);
});
test("dive wrong then right", () => {
  const { f, d, c } = setup();
  f.dive(false);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  assert(!d().shield);
  f.dive(true);
  assert.equal(c.progress, 1);
  assert(d().shield);
});
test("last arena needs its Spanish quota", () => {
  const { f, d, c, tick } = setup();
  f.last();
  tick(2);
  assert(!d().won && !c.win && d().rivals.length === 1);
  c.progress = c.goal;
  f.last();
  tick(100);
  assert(c.win);
});
test("hundred mixed tournaments clear the sky", () => {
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
        for (let i = 0; i < 8000 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().wave,
            d().duels,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
