// In-memory fixtures exercise the real scene, independent from its canvas, storage and speech hardware.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const noop = () => {},
  data = new Map();
const localStorage = {
  getItem: (k) => data.get(k),
  setItem: (k, v) => data.set(k, v),
};
const draw = {
  PAL: {},
  pilgrimLook: noop,
  clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  rng(seed) {
    let s = seed >>> 0 || 1;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  },
};
const mods = {
  "../draw": draw,
  "../store": { S: () => ({ lv: {} }) },
  "./interrupt": { onInterrupt: () => noop },
  "./thumbs": { axes: () => ({}) },
  "./review": { mission: (x) => x, tier: () => 0, onSurge: noop },
};
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({P,lev,addCoin,take,bridge,stockUse,equip,activate,doorX,answerGate,bumpTile,lifts,supplies,discover}),dbg:()=>({",
      ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const x = {};
  new Function("exports", "require", "window", "localStorage", js)(
    x,
    (k) => mods[k],
    { addEventListener: noop, removeEventListener: noop },
    localStorage,
  );
  return x;
}
mods["../spoken"] = load("spoken");
mods["./pilgrimRoad"] = load("games/pilgrimRoad");
const { aventura, sel, build } = load("games/platformer");
function start(w = 0, n = 0, choice = 0) {
  sel.world = w;
  sel.level = n;
  const held = new Set(),
    heard = [],
    words = [
      { id: 1, es: "sol" },
      { id: 2, es: "luna" },
      { id: 3, es: "río" },
    ];
  const ctx = {
    speed: 1,
    level: 1,
    lives: 3,
    t: 0,
    wrong: 0,
    correct: 0,
    extraCoins: 0,
    held: (d) => held.has(d),
    sfx: noop,
    say: (t) => heard.push(t),
    fx: new Proxy({}, { get: () => noop }),
    hurt() {
      this.lives--;
    },
    round: () => ({ target: words[choice], options: words }),
    answer(ok) {
      if (ok) this.correct++;
      else {
        this.lives--;
        this.wrong++;
      }
    },
    finish(win) {
      this.over = true;
      this.win = win;
    },
  };
  const scene = aventura.make(ctx),
    d = scene.dbg,
    dir = scene.dir,
    fixture = scene.fixture();
  const step = (n = 1) => {
    for (let j = 0; j < n && !ctx.over; j++) {
      ctx.t += 1 / 60;
      scene.update(1 / 60);
    }
  };
  scene.down({ x: d().road.short === 1 ? 140 : 545, y: 490 });
  step(245);
  assert(!d().navigating);
  return { d, dir, held, ctx, step, heard, scene, ...fixture };
}
function test(title, fn) {
  fn();
  console.log("PASS", title);
}
test("Alternating spring targets count eight rebounds and pay a life", () => {
  const { P, ctx, d, dir, step, held, heard } = start();
  P.x = 1380;
  dir("down");
  for (let j = 0; j < 560 && d().practice; j++) {
    held.clear();
    const delta = d().practiceX - P.x;
    if (Math.abs(delta) > 18) held.add(delta < 0 ? "left" : "right");
    step();
  }
  assert.equal(ctx.lives, 4);
  assert.equal(d().chain, 8);
  assert.ok(d().total >= 85 && heard.includes("¡Alto!"));
});
test("All chest carvings resolve once", () => {
  const { bumpTile, d, step, heard } = start();
  for (const col of [13, 15, 17, 19]) {
    bumpTile(col, 4);
    bumpTile(col, 4);
  }
  assert.equal(d().total, 8);
  assert.ok(d().bird && d().swarm && heard.includes("Muelle"));
});
test("Water runs expire, air drains, strokes lift and bubbles refill", () => {
  const { P, held, step, d, dir } = start(2);
  held.add("right");
  step(139);
  held.clear();
  assert.ok(d().gust > 0 && P.y <= 644);
  step(190);
  assert.ok(d().wet && d().air < 7);
  P.x = 1300;
  step();
  assert.equal(d().air, 7);
  P.y = 718;
  P.on = false;
  dir("up");
  assert.ok(P.vy < 0);
});
test("A charged crate opens a wall, enters the vault and rings a matching bell", () => {
  const { P, held, step, d, dir, supplies } = start();
  P.x = supplies[0].x;
  dir("down");
  assert.ok(d().held);
  held.add("down");
  dir("down");
  step(38);
  held.clear();
  step(12);
  assert.equal(d().cracked, 1);
  assert.equal(d().found, 1);
  step(270);
  assert.equal(d().bellCount, 1);
  assert.equal(d().unlocked, 1);
  P.x = d().bridge[0].x;
  dir("up");
  assert.equal(P.x, supplies[1].x - 72);
});
test("Mismatched bell stays locked", () => {
  const { P, step, d, dir, supplies } = start(0, 1);
  P.x = supplies[0].x;
  dir("down");
  dir("down");
  step(55);
  assert.equal(d().bellCount, 0);
  assert.equal(d().unlocked, 0);
});
test("One hundred coins buy a life only once across spending", () => {
  const { addCoin, scene, ctx, d } = start();
  addCoin(99);
  assert.equal(ctx.lives, 3);
  addCoin();
  assert.equal(ctx.lives, 4);
  scene.down({ x: 230, y: 868 });
  scene.down({ x: 270, y: 621 });
  assert.equal(d().reserve, "llave");
  assert.equal(d().coins, 93);
  scene.down({ x: 485, y: 868 });
  scene.down({ x: 360, y: 624 });
  assert.equal(d().unlocked, 1);
  addCoin(8);
  assert.equal(ctx.lives, 4);
});
test("Wardrobe switches without stopping, burns vines and sheds equipped gear on damage", () => {
  const { P, equip, d, step, scene, ctx } = start();
  equip(2, true);
  equip(3, true);
  scene.down({ x: 360, y: 868 });
  scene.down({ x: 360, y: 717 });
  assert.equal(d().gear, "antorcha");
  P.x = d().gearDrops[0].x + 68;
  step();
  assert.ok(!d().gearDrops[0].vine);
  P.y = 1210;
  step();
  assert.equal(ctx.lives, 2);
  assert.equal(ctx.wrong, 0);
  assert.equal(d().gearBits, 8);
});
test("Wrong door costs a life, same word retries and only the correct door awards gear", () => {
  const { P, lev, dir, ctx, d, activate, doorX } = start(0, 1);
  const g = lev.gates[0];
  activate(g);
  P.x = doorX(g, 1);
  dir("up");
  assert.equal(ctx.wrong, 1);
  assert.equal(ctx.lives, 2);
  assert.equal(d().target, "sol");
  assert.equal(d().gi, 0);
  P.x = doorX(g, 0);
  dir("up");
  assert.equal(ctx.correct, 1);
  assert.equal(d().gi, 1);
  assert.ok(d().gear);
});
test("Three lever outcomes: safe track, wrong track, no lever", () => {
  for (const input of [1, -1, 0]) {
    const { ctx, P, lifts, d, held, step, dir } = start();
    for (let i = 0; i < 12 && d().ride < 0; i++) {
      P.x = lifts[0].x;
      P.y = lifts[0].y - 3;
      P.vy = 200;
      held.add("down");
      step();
    }
    assert.equal(d().ride, 0);
    held.clear();
    if (input) {
      held.add(d().arrow * input < 0 ? "left" : "right");
      dir("down");
    }
    step(127);
    assert.equal(d().ride, -1);
    assert.equal(ctx.lives, input === 1 ? 3 : 2);
    assert.equal(ctx.wrong, 0);
  }
});
test("Armored foe survives a side hit and is defeated from below", () => {
  for (let l = 8; l < 32; l++) {
    const { lev, P, bumpTile, step, ctx } = start(l >> 2, l % 4);
    const e = lev.ens.find((e) => e.kind === "spiky");
    if (!e) continue;
    P.x = e.x;
    P.y = e.y;
    step();
    assert.equal(e.dead, 0);
    assert.equal(ctx.lives, 2);
    assert.equal(ctx.wrong, 0);
    bumpTile(Math.floor(e.x / 64), 5);
    assert.ok(e.dead > 0);
    return;
  }
  assert.fail("No armored enemy");
});
test("Ghost best is stage-specific and slower times do not overwrite it", () => {
  const { saveRun, bestRun } = mods["./pilgrimRoad"];
  const run = { time: 7, x: new Float32Array(210), y: new Float32Array(210) };
  saveRun("7-3-3", run);
  saveRun("7-3-3", { ...run, time: 10 });
  assert.equal(bestRun("7-3-3").time, 7);
  assert.ok(!bestRun("7-3-2"));
});
test("Manual guard dodges, key throws, late checkpoint and chase in every world", () => {
  for (let w = 0; w < 8; w++) {
    const { ctx, P, d, held, dir, step, lev, addCoin } = start(w, 3);
    P.x = d().lair;
    addCoin(10);
    for (let i = 0; i < 1100 && d().guardian; i++) {
      const { phase, attack } = d();
      if (phase === 0 && attack > 0.96) dir("down");
      if ((phase === 1 || phase === 2) && attack > 0.94 - w * 0.025 && P.on) {
        dir("up");
        held.add("up");
      }
      if (phase === 3 && P.on && !d().throwV) {
        dir("down");
      }
      step();
    }
    assert.ok(d().exitKey, "key " + w);
    held.clear();
    held.add("right");
    for (let j = 0; j < 180 && !d().chasing; j++) step();
    assert.ok(d().chasing);
    for (let j = 0; j < 1400 && d().chasing; j++) {
      const { kind, t, interval, destination, index, limit, paid } = d().chase;
      held.clear();
      if (!paid && index >= Math.floor(limit / 2)) dir("down");
      if (t / interval > 0.66 && t / interval < 0.69)
        dir(kind === 0 ? "up" : "down");
      if (kind === 2) held.add(destination > 0 ? "right" : "left");
      step();
    }
    assert.ok(d().chase.paid && d().win && !d().chase.misses);
    assert.equal(ctx.wrong, 0);
    assert.equal(ctx.correct, 0);
    assert.equal(ctx.lives, 3);
  }
});
test("32 physical stages with the correct target in each of three slots", () => {
  for (let l = 0; l < 32; l++)
    for (let slot = 0; slot < 3; slot++) {
      const { ctx, scene, step } = start(l >> 2, l % 4, slot);
      scene.solve();
      for (let j = 0; j < 12600 && !ctx.over && ctx.lives > 0; j++) step();
      assert.ok(
        ctx.win && ctx.lives > 0 && !ctx.wrong && ctx.correct === ctx.goal,
        "stage " + (l + 1) + " slot " + slot,
      );
    }
});
