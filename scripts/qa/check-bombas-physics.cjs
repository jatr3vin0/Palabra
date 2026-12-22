// Seed isolated vault states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./vault": {},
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
  const src = fs
    .readFileSync("src/quest/" + path + ".ts", "utf8")
    .replace(
      "dbg: () => ({",
      `fixture:{at:n=>{pos=n;walk=0}, collect,kick:()=>{kick=true;seeds.push({pos:1,size:2,wait:.12});move(3)},chain:()=>{for(let i=0;i<3;i++)seeds.push({pos:i,size:1,wait:1});burst(seeds[0])},remote:()=>{burst({pos:41,size:2,wait:0});seeds.push({pos:19,size:2,wait:1});plant()},glove:()=>{wall[27]=0;pos=27},launch:()=>{pos=20;face=3;wall[21]=1;plant();plant()},ring:()=>{masks.length=0;left=10},trap:()=>{masks.length=0;burst({pos:36,wait:0,size:1})},wrong:()=>{pos=slots[1];collect()},last:()=>{stage=2;pos=exit;wall[exit]=0;masks.length=0;glow.fill(0)}},dbg:()=>({`,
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
const { vaultRoutes, vaultLayout } = (mods["./vaultRoutes"] =
  load("games/vaultRoutes"));
mods["./sparkGrid"] = load("games/sparkGrid");
const { vault } = load("games/vault");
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
  const s = vault(c, radio),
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
test("kick hits named crate, then upgrades blast length", () => {
  const { d, f, tick } = setup();
  f.kick();
  assert(d().seeds[0].kicked);
  tick(14);
  assert(d().protect && d().capacity === 2 && !d().wall[3]);
  f.at(3);
  tick(1);
  assert.equal(d().range, 3);
});
test("chain counts and awards the third link", () => {
  const { f, c, d, heard } = setup();
  f.chain();
  assert(
    d().linked === 2 && heard.includes(T.chargeThree) && c.extraCoins === 5,
  );
});
test("remote revealed by blast then triggers early", () => {
  const { d, f } = setup();
  f.remote();
  assert(d().remote && d().seeds[0].wait < 0);
});
test("glove throws over a solid block and opens the gate", () => {
  const { f, d, tick, heard } = setup();
  f.glove();
  tick(1);
  assert(d().glove && heard.includes(T.powerRed));
  f.launch();
  assert.equal(d().seeds[0].pos, 22);
  assert(!d().wall[40] && d().protect);
});
test("ten count closes perimeter in steps, timeout costs one life", () => {
  const { f, d, c, tick, heard } = setup();
  f.ring();
  tick(620);
  assert(
    heard.includes(T.count10) &&
      heard.includes(T.chargeOne) &&
      c.lives === 2 &&
      !c.wrong,
  );
  assert.equal(d().ringStep, 0);
});
test("trap creates a guard, exit requires words and wrong costs one", () => {
  const { d, c, f, tick } = setup();
  f.trap();
  assert(d().trap && d().masks.length === 1);
  f.wrong();
  assert(c.wrong === 1 && c.lives === 2 && d().tool === 0);
  f.last();
  tick(1);
  assert(!d().clear);
  c.progress = c.goal;
  tick(100);
  assert(c.win);
});

test("hundred mixed vault escapes", () => {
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
            d().stage,
            d().hits,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});

test("twenty vaults connect from spawn to every cache and exit once crates break", () => {
  const geometry = new Set();
  const wall = new Uint8Array(81);
  for (const [index, route] of vaultRoutes.entries())
    for (let stage = 1; stage <= 2; stage++) {
      const { exit, caches } = vaultLayout(index + 1, stage, wall);
      geometry.add(wall.join("") + exit);
      const seen = new Set([0]),
        q = [0];
      for (let k = 0; k < q.length; k++) {
        const cell = q[k],
          col = cell % 9;
        for (const other of [
          col ? cell - 1 : -1,
          col < 8 ? cell + 1 : -1,
          cell - 9,
          cell + 9,
        ]) {
          if (other < 0 || other >= 81 || seen.has(other) || wall[other] === 1)
            continue;
          seen.add(other);
          q.push(other);
        }
      }
      assert.equal(
        seen.size,
        Array.from(wall).filter((value) => value !== 1).length,
        route.name + " stage " + stage,
      );
      assert.equal(wall[exit], 2);
      assert(
        caches.flat().every((p) => wall[p] === 0),
        route.name +
          " " +
          stage +
          ": " +
          caches.flat().filter((p) => wall[p] !== 0),
      );
      for (const goal of caches[0]) {
        const other = caches[0].find((p) => p !== goal);
        const safe = new Set([0]),
          open = [0];
        for (let k = 0; k < open.length; k++) {
          const cell = open[k],
            col = cell % 9;
          for (const next of [
            col ? cell - 1 : -1,
            cell - 9,
            cell + 9,
            col < 8 ? cell + 1 : -1,
          ]) {
            if (
              next < 0 ||
              next >= 81 ||
              wall[next] ||
              next === other ||
              safe.has(next)
            )
              continue;
            safe.add(next);
            open.push(next);
          }
        }
        assert(
          safe.has(goal),
          route.name + " stage " + stage + " cannot walk to " + goal,
        );
      }
    }
  assert.equal(geometry.size, 20);
});
test("every vault grants the first correct tool favor, keeps a missed tool and avoids duplicate damage", () => {
  for (let level = 1; level <= 10; level++) {
    const { c, f, d } = setup(level);
    const order = d().call;
    f.at(d().slots[1]);
    f.collect();
    f.collect();
    assert(
      d().call === order &&
        !d().favor &&
        c.wrong === 1 &&
        c.lives === 2 &&
        !c.progress,
    );
    f.at(d().slots[0]);
    f.collect();
    assert(d().favor && c.progress === 1 && d().protect);
    const reward = vaultRoutes[level - 1].favor;
    assert.equal(d().remote, !!reward.remote);
    assert.equal(d().glove, !!reward.glove);
    assert.equal(d().holdClock, reward.hold ?? 0);
    assert.equal(d().daze, reward.daze ?? 0);
    assert.equal(c.extraCoins, reward.coins ?? 0);
    assert.equal(d().capacity, 2 + (reward.capacity ?? 0));
    assert.equal(d().range, 2 + (reward.range ?? 0));
  }
});
