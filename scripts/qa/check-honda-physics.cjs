// Seed isolated cascade states in the production scene. No live player or save data.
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
    `fixture:{collide,pieces,breakPiece,make,act,shoot,
  reset:()=>{blocked=false;first=-1;boost=wild=false;},
  init:(n)=>{stage=n;make()},
  lock:()=>clock=2.3,
  pick:(v)=>{chosen=verb=v},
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
const { cascade } = load("games/cascade");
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
    goal: level < 3 ? 2 : 4,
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
  const s = cascade(c, radio),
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
test("wrong tower keeps the call, stones and walls intact until a new shot", () => {
  const { f, c, d } = setup();
  const w = d().word;
  const a = f.pieces.find((p) => p.col === 1),
    b = f.pieces[0];
  f.collide(a);
  f.collide(b);
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  assert(a.hp && b.hp);
  assert.equal(d().word, w);
  f.reset();
  f.collide(b);
  assert.equal(c.progress, 1);
  assert.equal(d().refunds, 1);
});
test("a rotating lock blocks even a precise hit", () => {
  const { f, c, d } = setup();
  f.lock();
  f.collide(f.pieces.find((p) => p.kind === "gem"));
  assert(!c.wrong && !c.progress && d().blocked);
});
test("a clean crystal awards a golden stone and a star", () => {
  const { f, d } = setup();
  f.collide(f.pieces.find((p) => p.kind === "gem"));
  assert(d().gold && d().medal & 4);
});
test("the announced material must break, a glancing shot cannot earn it", () => {
  const { f, d, heard, tick } = setup(2);
  f.init(3);
  tick(240);
  assert(heard.includes(T.stoneH));
  assert.equal(d().goalKind, 2);
  f.pick(1);
  const a = f.pieces.find((p) => p.kind === "stone" && p.col === 2);
  f.collide(a);
  assert.equal(a.hp, 1);
  assert(!(d().medal & 1));
  f.pick(0);
  f.collide(a);
  assert(d().medal & 1);
});
test("the featured explosive needs activation for the verb star", () => {
  for (const active of [false, true]) {
    const { f, d } = setup(3);
    f.pick(2);
    f.shoot({ x: 80, y: 829 });
    if (active) f.act();
    f.collide(f.pieces[0]);
    assert.equal(!!(d().medal & 2), active);
  }
});
test("three different banner arcs grant a timed preview and it expires", () => {
  const hit = new Set();
  for (let x = 22; x < 151 && hit.size < 3; x += 7)
    for (let y = 723; y < 880 && hit.size < 3; y += 7) {
      const { f, tick, d } = setup();
      f.shoot({ x, y });
      tick(102);
      if (d().sign >= 0) {
        hit.add(d().sign);
        assert(d().reveal > 0);
        tick(510);
        assert(d().reveal <= 0);
      }
    }
  assert.equal(hit.size, 3);
});
test("hundred mixed tower routes clear the order and all five layouts", () => {
  const failures = [];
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
        return { options, target: options[(k >> (n++ % 4)) & 1], mode: "w2p" };
      };
      let stalls = 0;
      for (let i = 0; i < 2600 && !c.over; i++) {
        s.solve();
        tick(4);
        const a = d();
        if (!a.orb && !a.cool && !a.clear) {
          if (++stalls > 25) break;
        } else stalls = 0;
      }
      if (!c.win || c.wrong || c.progress !== c.goal)
        failures.push([
          l,
          k,
          c.progress,
          c.wrong,
          d().stage,
          d().target,
          d().stock,
        ]);
    }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
