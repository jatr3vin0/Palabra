// Seed isolated carrier states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./carrier": {},
  "./thumbs": { axes: (c) => c.pad },
  "./field": {
    retain: (a, keep) => {
      let n = 0;
      for (const v of a) if (keep(v)) a[n++] = v;
      a.length = n;
    },
  },
  "./horizons": {},
  "../draw": {
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
    rr: (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); },
  },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{hurt,flyers,launch,bomb,
    pilot:()=>{crewY=680;y=ty=680;x=tx=360},
    shoot:()=>{crewY=225;shots.push({x:360,y:241,vx:0,vy:-850})},
    expire:()=>{formation=groups;t=finalTime+1;sweeps=warned=2},
    crate:()=>{drop=c.round(2);dy=y;x=tx=180;},
    island:()=>{site=siteCall=1;siteY=y-230},
    deck:ok=>{landing=2.2;aligned=1.12;deck=c.round(2);x=tx=carrier();y=ty=694+(ok?1:-1)*offset(deck)}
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
Object.assign(mods["./field"], load("games/field"));
const { carrierCoast, coastlineIndex } = (mods["./carrierCoast"] = load("games/carrierCoast"));
const { crossing } = load("games/carrier");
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
  const s = crossing(c, radio),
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
test("pilot survives held fire and earns protection", () => {
  const { s, c, f, d, tick } = setup();
  s.down({ x: 90, y: 925 });
  f.pilot();
  tick(2);
  assert.equal(d().crew, 1);
  assert.equal(c.extraCoins, 6);
  assert(!d().lost);
  f.hurt();
  assert.equal(d().hull, 3);
});
test("friendly fire destroys the parachute without language credit", () => {
  const { f, d, tick, c } = setup();
  f.shoot();
  tick(2);
  assert.equal(d().lost, 1);
  assert(!c.wrong && !c.progress && !d().crew);
});
test("word quota gates the bomber after missed supplies", () => {
  const { d, tick, c, f } = setup();
  f.expire();
  tick(600);
  assert(d().drop && !d().ready && !d().tower && !c.progress);
  c.progress = c.goal;
  tick(1);
  assert(d().ready && d().tower);
});
test("loop spends stock and correct catch repairs", () => {
  const { f, d, s, c, tick } = setup();
  f.hurt();
  s.act();
  assert.equal(d().loops, 1);
  assert.equal(d().hull, 2);
  f.crate();
  tick(2);
  assert.equal(d().hull, 3);
  assert.equal(c.progress, 1);
  assert.equal(d().loops, 2);
  assert.equal(d().escort, 1);
  tick(190);
  f.hurt();
  assert(d().tag && !d().escort);
});
test("announced island cancels an air wave", () => {
  const { f, d, c } = setup();
  f.island();
  f.bomb();
  f.launch();
  assert.equal(d().formation, 1);
  assert.equal(f.flyers.length, 0);
  assert.equal(c.extraCoins, 3);
});
test("wrong deck costs armor and precision landing wins", () => {
  const { c, d, f, tick } = setup();
  f.deck(false);
  tick(1);
  assert.equal(d().deckHits, 1);
  assert.equal(d().hull, 2);
  assert(!c.win);
  f.deck(true);
  tick(1);
  assert(c.win && d().precision === 1);
});
test("hundred mixed flights collect all the cargo and defeat the mothership", () => {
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
            d().formation,
            d().landing,
            d().heavy,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});


test("Ten native coastlines have distinct outlines and cache their water paint", () => {
  const shapes = new Set();
  for (let level = 1; level <= 10; level++) {
    let gradients = 0;
    const shape = [];
    const g = new Proxy({}, {
      get(_, name) {
        if (name === "createLinearGradient") return () => { gradients++; return { addColorStop() {} }; };
        return (...args) => shape.push([name, ...args]);
      },
      set() { return true; },
    });
    const coast = carrierCoast(level);
    coast.sea(g);
    coast.art(g, 3.2);
    shapes.add(JSON.stringify(shape));
    coast.sea(g);
    assert.equal(gradients, 1);
    assert.equal(coastlineIndex(level + 10), coastlineIndex(level));
  }
  assert.equal(shapes.size, 10);
});
