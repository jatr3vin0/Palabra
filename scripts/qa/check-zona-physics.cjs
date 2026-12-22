// Seed isolated delta states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./delta": {},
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
    `fixture:{plane,relays,ruins,mark,scan,hit,
  start:(v)=>{sector=v;reset()},set:(x,y,n)=>{plane.x=dest.x=x;plane.y=dest.y=y;scroll=n;cool=0;blink=99},
  core:t=>{cycle=t},wing:k=>{escort=true;wing=k;signal=undefined;silent=true},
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
const { deltaRoute } = (mods["./deltaRoutes"] = load("games/deltaRoutes"));
const { delta } = load("games/delta");
const routes = Array.from({ length: 10 }, (_, i) => deltaRoute(i + 1));
assert.equal(new Set(routes.map(r => r.ground.join(","))).size, 10);
assert.equal(new Set(routes.map(r => r.gift)).size, 10);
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
  const s = delta(c, radio),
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

test("gold sight hits the double station without steering", () => {
  const { s, c, d, f } = setup(1, false);
  const a = f.relays[0];
  f.set(a.x, 602, a.m + 230);
  s.down({ x: 630, y: 920 });
  s.up();
  assert.equal(d().score, 2);
  assert.equal(d().dest.x, a.x);
  assert.equal(c.wrong, 0);
});
test("wrong station costs one life but gives no points or clearance", () => {
  const { d, c, f, tick } = setup();
  const a = f.relays[1];
  f.set(a.x, 602, a.m + 230);
  f.mark();
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  assert.equal(d().cleared, 0);
  assert.equal(d().score, 0);
  assert.equal(a.off, false);
  tick(90);
  assert.ok(d().signal);
});
test("hidden citadel restores exactly one life", () => {
  const { d, c, f } = setup(2, false);
  c.lives = 1;
  const a = f.ruins[0];
  f.set(a.x, 602, a.m + 230);
  f.mark();
  assert.equal(c.lives, 2);
  assert.equal(d().hidden, 1);
});
test("a closed core blocks bombs until ahora", () => {
  const { d, c, f, tick, heard } = setup();
  c.progress = c.goal;
  f.start(2);
  f.set(360, 602, 1940);
  f.mark();
  assert.equal(d().guard, 3);
  tick(79);
  assert.ok(heard.includes(T.nowBomb));
  f.mark();
  assert.equal(d().guard, 2);
});
test("canyon calls precede both wall movements", () => {
  const { d, c, f, tick, heard } = setup();
  c.progress = c.goal;
  f.start(2);
  f.set(360, 602, 240);
  tick(1);
  assert.ok(heard.includes(T.narrowD));
  assert.equal(d().span, 0);
  f.set(360, 602, 1112);
  tick(1);
  assert.ok(heard.includes(T.wideD));
  assert.ok(d().span >= 72);
  f.set(360, 602, 1540);
  tick(1);
  assert.ok(d().span < 30);
});
test("wingman selects the matching second formation", () => {
  const { d, c, f, tick } = setup(1, false);
  f.wing(0);
  f.set(360, 602, 1250);
  tick(1);
  assert.equal(f.relays[2].off, true);
  assert.equal(f.relays[3].off, false);
});

test("hundred mixed flights through the canyon", () => {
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
            d().sector,
            c.lives,
            d().scroll,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
