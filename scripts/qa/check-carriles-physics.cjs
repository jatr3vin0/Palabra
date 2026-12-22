// Seed isolated ravine states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onBoardInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop, secondsUntil: (c, courseSeconds) => courseSeconds / c.speed },
  "./radio": { timedCue: (c, word, lead) => { if (lead() > 0) c.say(word); } },
  "./ravine": {},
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
    `fixture:{track,check,input,route,
  set:(n,v)=>{next=n;turns=Math.floor(n/7);lane=aim=v;z=track[n].z-83;jump=slide=0},
  duck:v=>{slide=v},press:v=>{pressure=v},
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
const { ravine } = load("games/ravine");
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
  const s = ravine(c, radio),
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

test("three glancing slides trigger the boost once", () => {
  const { d, f, heard } = setup();
  for (let i = 0; i < 3; i++) {
    f.duck(0.16);
    f.check(f.track[1]);
  }
  assert.equal(d().near, 0);
  assert.ok(d().turbo > 3 && d().armor === 1);
  assert.equal(heard.filter((w) => w === T.almostR).length, 3);
});
test("clean vaults and centered gaps never count as near misses", () => {
  const { f, d } = setup();
  f.duck(0.56);
  f.check(f.track[1]);
  f.set(5, 0);
  f.check(f.track[5]);
  assert.equal(d().near, 0);
});
test("a gentle lean holds while repeated shoves break balance", () => {
  const { d, f, tick, c } = setup();
  f.set(12, 0);
  f.input("left");
  tick(11);
  assert.ok(d().lane < 0 && d().lane > -0.42);
  f.input("right");
  tick(18);
  assert.ok(Math.abs(d().lane) < 0.42);
  f.input("left");
  f.input("left");
  f.input("left");
  tick(60);
  assert.ok(d().falls > 0);
  assert.equal(c.wrong, 0);
});
test("missed fork takes just one life with no perfect or turn", () => {
  const { d, c, f } = setup();
  f.set(6, 1);
  f.route();
  f.press(0.78);
  f.check(f.track[6]);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  assert.equal(c.progress, 0);
  assert.equal(d().turns, 0);
  assert.equal(d().perfect, 0);
});
test("coin statue protects one pursuit hit", () => {
  const { d, f, c } = setup();
  f.set(10, f.track[10].lane);
  f.check(f.track[10]);
  assert.ok(d().revive);
  f.press(0.8);
  f.check(f.track[1]);
  assert.ok(!d().revive);
  assert.equal(c.lives, 3);
});
test("six safe trail segments produce a magnet", () => {
  const { d, f } = setup();
  for (let i = 0; i < 6; i++) {
    f.duck(0.45);
    f.check(f.track[1]);
  }
  assert.ok(d().magnet > 0);
});

test("hundred mixed routes clear all forks", () => {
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
            d().turns,
            c.lives,
            d().next,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
