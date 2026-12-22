// Seed isolated burrow states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./burrow": {},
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
    `fixture:{beasts,rocks,step,ground,path,pump,capture,
  set:i=>{pos=prev=i;walking=0;blink=200;tap=held=-1;way=-1;},
  clear:()=>{rocks.length=beasts.length=0;blink=200},
  load:(r)=>{depth=r-1;setup()},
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
const { mine } = load("games/burrow");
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
  const s = mine(c, radio),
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
test("three distinct strata name the supply and pay increasing rewards", () => {
  for (let i = 1; i <= 3; i++) {
    const { d, f, c, tick, heard } = setup();
    f.load(i);
    f.clear();
    assert.equal(d().zone, i - 1);
    assert.equal(Math.floor(d().bins[0] / 27), i - 1);
    assert(heard.includes([T.brAbove, T.middleF, T.brBelow][i - 1]));
    f.set(d().bins[0]);
    tick(1);
    assert.equal(c.extraCoins, i - 1);
    assert.equal(d().drill, 6 + i * 2);
  }
});
test("only the downward cut collapses the bridge and stalls pursuit", () => {
  const { d, f, tick } = setup();
  const b = f.beasts[0],
    j = d().bridge;
  f.clear();
  f.set(j);
  f.ground[j] = 1;
  f.step(0);
  assert.equal(d().bridge, j);
  f.set(j);
  b.pos = j - 9;
  b.delay = 0;
  f.beasts.push(b);
  f.step(2);
  assert.equal(d().seal, j);
  assert(!f.ground[j]);
  assert(b.delay >= 2.5);
  assert.equal(d().trap, 1);
  assert.notEqual(f.path(j - 9, j + 9, true), 2);
  tick(310);
  assert.equal(d().seal, -1);
});
test("carrying disables the pump and slower digging still reaches the lift", () => {
  const { f, d, tick, s } = setup();
  f.clear();
  f.set(d().miner);
  tick(1);
  assert(d().carrying);
  f.pump();
  assert(!d().pumping);
  const dir = d().miner % 9 < 4 ? 3 : 0;
  f.ground[d().miner + (dir === 3 ? 1 : -1)] = 0;
  f.step(dir);
  assert.equal(d().walking, 0.49);
  s.down({ x: 360, y: 364 });
  s.up();
  tick(620);
  assert(!d().carrying && d().pos === 4);
  assert.equal(d().depth, 1);
});
test("a wrong canister cannot count as a delivery", () => {
  const { f, c, d, tick } = setup();
  f.clear();
  f.set(d().bins[1]);
  tick(1);
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  assert.equal(d().supply, 0);
});
test("the lift waits for the order, miner and clearance", () => {
  const { d, f, tick } = setup();
  f.clear();
  f.set(d().miner);
  tick(1);
  f.set(4);
  tick(151);
  assert.equal(d().depth, 1);
  f.set(d().bins[0]);
  tick(1);
  f.set(4);
  tick(151);
  assert.equal(d().depth, 2);
});
test("an indefinitely warned rock cannot leave a tapped route stuck", () => {
  const { s, d, f, c, tick } = setup();
  f.clear();
  f.set(4);
  const blocked = d().bins[0];
  f.rocks.push({ pos: blocked, warn: 120, fall: 0, speed: 0, gone: false });
  s.down({ x: 72 + (blocked % 9) * 72, y: 364 + Math.floor(blocked / 9) * 59 });
  assert.equal(d().way, blocked);
  tick(84);
  assert.equal(d().way, -1);
  assert.equal(c.progress, 0);
  assert.equal(c.lives, 3);
  s.dir("down");
  tick(20);
  assert.equal(d().pos, 13);
});
test("a new arrow cancels a tapped route", () => {
  const { d, s } = setup();
  s.down({ x: 72, y: 482 });
  s.up();
  assert.equal(d().way, 18);
  s.dir("right");
  assert.equal(d().way, -1);
});
test("hundred mixed rescues complete their supplies", () => {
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
        for (let i = 0; i < 7200 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().depth,
            d().pos,
            d().beasts.length,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
test("direct tap auto-aims through a tunnel and earns a hose only for the tank", () => {
  for (const tagged of [true, false]) {
    const { s, c, f, tick, d } = setup();
    const b = f.beasts.find((b) => (b.pos === d().tank) === tagged);
    f.clear();
    f.set(40);
    f.ground.fill(1);
    Object.assign(b, { pos: 42, from: 42, delay: 5 });
    f.beasts.push(b);
    let beats = 0;
    c.sfx = (n) => {
      if (n === "tick") beats++;
    };
    s.down({ x: 504, y: 600 });
    s.up();
    tick(22);
    assert.equal(d().hook, 42);
    assert.equal(beats, 1);
    tick(26);
    assert.equal(beats, 4);
    assert.equal(d().popped, 1);
    assert.equal(d().hose, tagged ? 5 : 3);
    assert.equal(c.progress, 0);
  }
});
test("dirt stops direct targeting, releasing a sustained press provokes pursuit", () => {
  const { s, c, f, tick, d } = setup();
  for (const kind of [0, 2]) {
    const b = { ...f.beasts[0], kind };
    f.clear();
    f.set(40);
    f.ground.fill(1);
    f.ground[41] = 0;
    Object.assign(b, { pos: 42, from: 42, delay: 5, kind });
    f.beasts.push(b);
    s.down({ x: 504, y: 600 });
    assert(!d().pumping);
    s.up();
    f.set(40);
    f.ground[41] = 1;
    s.down({ x: 504, y: 600 });
    tick(21);
    const fill = b.fill;
    assert(fill > 0);
    s.up();
    assert(!d().pumping);
    tick(6);
    assert(b.fill < fill && b.rage > 0);
    if (kind === 2) {
      assert(b.fire > 1);
      assert.equal(b.pos, 42);
    } else assert.equal(b.pos, 41);
  }
  assert.equal(c.wrong, 0);
});
test("a double fall waits for radio space before starting the food clock", () => {
  for (const level of [1, 2]) {
    const { s, c, f, tick, d, heard } = setup();
    f.load(level);
    f.clear();
    f.set(39);
    f.ground.fill(1);
    for (const pos of [1, 2])
      f.rocks.push({ pos, warn: 0.05, fall: 0, speed: 0, gone: false });
    tick(20);
    assert.equal(d().falls, 2);
    assert(d().food <= 0);
    tick(108);
    assert(d().food > 7.8);
    assert.equal(d().fruitCell, 40);
    assert.equal(
      heard.filter((x) => x === (level === 1 ? T.carrotExc : T.tomatoExc))
        .length,
      1,
    );
    s.down({ x: 360, y: 600 });
    s.up();
    tick(20);
    assert(d().food <= 0);
    assert.equal(d().helmet, 1);
    assert.equal(c.wrong, 0);
    assert.equal(c.progress, 0);
  }
});
