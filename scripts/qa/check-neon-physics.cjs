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
  forecast,startForecast,advanceForecast,forecastStep,step:tick,drawAim,pad,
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
mods["./twinSticks"] = load("games/twinSticks");
let picturesReady = false;
mods["../pictos"] = { pictogramReady: () => picturesReady };
mods["./neonArt"] = load("games/neonArt");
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

test("ten arena layouts and correct-well rewards, with a same-order wrong retry", () => {
  const fields = new Set(), gear = new Set();
  for (let level = 1; level <= 10; level++) {
    const { c, d, f, tick } = setup(level);
    tick(2);
    f.reset();
    const start = d();
    fields.add(JSON.stringify([start.pylons, start.wells, start.gate]));
    gear.add(start.gear);
    tick(91);
    const wrong = d().wells[1 - start.target];
    f.shots.push({ ...wrong, vx: 0, vy: 0 });
    tick(1);
    assert.equal(c.wrong, 0, "a shot from before the call cannot choose a well");
    f.shots.length = 0;
    f.shots.push({ ...wrong, vx: 0, vy: 0, order: start.orderNumber });
    tick(1);
    assert.equal(c.lives, 2);
    assert.equal(c.wrong, 1);
    assert.equal(c.progress, 0);
    assert.equal(d().powerTime, 0);
    tick(186);
    assert.equal(d().word, start.word, "the same order returns");
    tick(91);
    assert.equal(d().target, start.target, "the original well remains the destination");
    f.shots.push({ ...wrong, vx: 0, vy: 0, order: start.orderNumber });
    tick(1);
    assert.equal(c.wrong, 1, "the reused word only accepts shots fired for its new attempt");
    f.shots.push({ ...d().wells[start.target], vx: 0, vy: 0, order: d().orderNumber });
    tick(1);
    assert.equal(c.progress, 1);
    assert.equal(c.wrong, 1);
    assert(d().powerTime > 5);
    if (level === 1) assert.equal(d().charges, 4);
    if (level === 4) assert(d().magnet > 7);
  }
  assert.equal(fields.size, 10);
  assert.equal(gear.size, 10);
});

test("the solid pillars constrain both a pilot and an active drone", () => {
  const { d, f, tick } = setup(2);
  tick(2);
  f.reset();
  const a = d().pylons[0];
  f.set(a.x + 5, a.y);
  f.spawn(0);
  const enemy = f.foes[0];
  Object.assign(enemy, { x: a.x - 5, y: a.y, age:1 });
  tick(1);
  const p = d();
  assert(Math.hypot(p.x - a.x, p.y - a.y) >= a.r + 17.9);
  assert(Math.hypot(enemy.x - a.x, enemy.y - a.y) >= a.r + 13.9);
});

test("both wells show a neutral trajectory that matches the real shot", () => {
  for (let level = 1; level <= 10; level++) {
    const { c, d, f, tick } = setup(level);
    tick(2);
    f.reset();
    const colors = [];
    for (const well of d().wells) {
      const { x, y } = d();
      const angle = Math.atan2(well.y - y, well.x - x);
      const u = Math.cos(angle), v = Math.sin(angle);
      f.pad(1, u, v);
      let segments = 0;
      f.drawAim({
        beginPath: noop, moveTo: noop, lineTo: () => segments++,
        stroke() { colors.push(this.strokeStyle); },
      });
      assert(segments > 1);
      f.pad(1, 0, 0);
      f.startForecast(u, v);
      const liveShot = { ...f.forecast };
      f.shots.push(liveShot);
      for (let sample = 0; sample < 17 && f.advanceForecast(); sample++) {
        f.step(f.forecastStep);
        assert.equal(liveShot.x, f.forecast.x);
        assert.equal(liveShot.y, f.forecast.y);
      }
      assert.equal(c.progress + c.wrong, 0);
      f.shots.length = 0;
    }
    assert.equal(colors.length, 2);
    assert.equal(colors[0], colors[1]);
  }
});

test("a delayed pictogram shows the clue and then reuses the picture card", () => {
  const previous = global.document, calls = [];
  const word = { es: "cama", en: "bed", emoji: "pic:1:1" };
  const asCanvas = { setTransform: noop };
  global.document = { createElement: () => ({ getContext: () => asCanvas }) };
  try {
    const card = mods["./neonArt"].neonCards({
      item: (g, _word, mode) => calls.push([g === asCanvas ? "offscreen" : "visible", mode]),
    });
    const g = { drawImage: () => calls.push(["cached", "w2p"]) };
    card(g, word, "w2p", 130, 340, 77);
    picturesReady = true;
    card(g, word, "w2p", 130, 340, 77);
    card(g, word, "w2p", 130, 340, 77);
    assert.deepEqual(calls, [["visible", "w2e"], ["offscreen", "w2p"], ["cached", "w2p"], ["cached", "w2p"]]);
  } finally {
    global.document = previous;
    picturesReady = false;
  }
});
