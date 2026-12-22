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
  "../store": { S: () => ({ lv: { "0-3": 1 } }) },
  "./interrupt": { onInterrupt: () => noop },
  "./coach": { secondsUntil: (_ctx, seconds) => seconds },
  "./radio": { timedCue: (ctx, word, remaining) => {
    ctx.queuedWarnings?.push({ word, remaining });
    if (remaining() > 0) ctx.say(word);
  } },
  "./thumbs": { axes: () => ({}) },
  "./review": { mission: (x) => x, tier: () => 0, onSurge: noop },
};
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({P,lev,setClock:seconds=>{elapsed=budget-seconds;lastSecond=budget;remix=1},complete,addCoin,take,bridge,stockUse,equip,activate,doorX,answerGate,bumpTile,lifts,supplies,discover}),dbg:()=>({",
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
mods["./pilgrimEntries"] = load("games/pilgrimEntries");
const { aventura, sel, build } = load("games/platformer");
function start(w = 0, n = 0, choice = 0, clean = false) {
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
  if (clean) scene.down({ x: 275, y: 898 });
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
  assert.equal(d().coins, 100);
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
    const { ctx, P, d, held, dir, step, lev, addCoin, scene } = start(w, 3);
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
      if (!paid && index === Math.floor(limit / 2))
        scene.down({ x: 360, y: 815 });
      const p = t / interval,
        { event, action } = d().chase;
      if (p > 0.34 && p < 0.36) {
        if (event === "crush") dir("down");
        if (event === "spring") dir("up");
      }
      if (p > 0.66 && p < 0.69) {
        if (action.endsWith("↑")) dir("up");
        else if (action.endsWith("↓")) dir("down");
      }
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
test("Load shifts each end of a seesaw and an empty beam levels out", () => {
  const { P, lifts, step } = start();
  const a = lifts[0];
  assert.equal(a.kind, 0);
  for (const side of [-1, 1]) {
    P.x = a.x + side * 55;
    P.y = a.y + a.tilt * side * 55;
    P.vx = P.vy = 0;
    P.on = true;
    step(20);
    assert(a.tilt * side > 0.21, "torque " + a.tilt);
    assert(P.on && P.y > a.y + 10, "runner on descending side " + P.y);
    P.x = a.x - 195;
    P.on = false;
    step(40);
    assert(Math.abs(a.tilt) < 0.02);
  }
});
test("A swimmer drifts without input and can swim against the current", () => {
  const { P, held, step, d } = start(2);
  P.x = 410;
  P.y = 744;
  P.vx = 0;
  P.on = true;
  step(26);
  assert(d().wet && P.x > 420 && P.vx > 0);
  held.add("left");
  step(15);
  assert(P.vx < 0);
});
test("River chase expires a warning from the previous checkpoint attempt", () => {
  const warnings = [], heard = [];
  const ctx = {
    queuedWarnings: warnings,
    say: (word) => heard.push(word),
    sfx: noop,
    hurt: noop,
    fx: { burst: noop },
  };
  const scene = mods["./pilgrimRoad"].pursuit(ctx, 2, {}, noop, noop, () => 0);
  scene.update(1 / 60, 0, false);
  const first = warnings[0];
  assert.equal(first.word, "¡Agáchate!");
  const start = first.remaining();
  scene.update(0.4, 0, false);
  assert(first.remaining() < start);
  scene.update(scene.stats().interval, 0, false);
  assert.equal(scene.mistakes(), 1);
  assert.equal(first.remaining(), 0);
  scene.update(1 / 60, 0, false);
  assert(warnings[1].remaining() > 0);
  assert.deepEqual(heard, ["¡Agáchate!", "¡Agáchate!"]);
});

test("All eight chases: separate buy, interrupted combo, checkpoint, no coin farming and tap recovery", () => {
  const { pursuit } = mods["./pilgrimRoad"];
  for (let world = 0; world < 8; world++) {
    for (const speed of [0.5, 0.8, 1, 1.54]) {
      let coins = 0,
        spent = 0,
        hits = 0,
        won = false,
        fail = false,
        clicked = false;
      const heard = [];
      const scene = pursuit(
        {
          say: (x) => heard.push(x),
          sfx: noop,
          hurt: () => hits++,
          fx: { burst: noop, confetti: noop },
        },
        world,
        {},
        () => {
          if (coins < 3) return false;
          coins -= 3;
          spent++;
          return true;
        },
        () => coins++,
        () => coins,
      );
      const step = () => scene.update(speed / 60, 0, false);
      scene.buy();
      assert.equal(spent, 0);
      for (let i = 0; i < 5200 && !won; i++) {
        const a = scene.stats(),
          p = a.t / a.interval;
        const half = Math.floor(a.limit / 2);
        if (!a.t) {
          clicked = false;
          if (a.index === half && !a.paid) {
            scene.low();
            assert.equal(spent, 0);
            scene.tap({ x: 360, y: 820 });
            scene.buy();
            assert.equal(spent, 1);
          }
          const n = heard.length;
          step();
          assert.deepEqual(heard.slice(n), [a.cue]);
          if (a.event === "dive") assert.deepEqual([a.action, heard[n]], ["↓", "¡Agáchate!"]);
          if (a.event === "pit") assert.deepEqual([a.action, heard[n]], ["↑", "¡Hoyo!"]);
          continue;
        }
        const deliberate = a.index === half + 1 && !fail;
        if (!deliberate) {
          const x = 360 + a.destination * 205;
          if (p > 0.22 && p < 0.27 && a.destination) scene.tap({ x, y: 599 });
          if (p > 0.34 && p < 0.39) {
            if (a.event === "spring" && !a.leaps) scene.tap({ x, y: 560 });
            if (a.event === "crush") scene.tap({ x, y: 710 });
          }
          if (p > 0.69 && !clicked) {
            scene.tap({ x, y: a.action.endsWith("↓") ? 712 : 550 });
            clicked = true;
          }
        }
        // Run into a hazard deliberately. A prior slide may carry into a
        // same-side lane in the snow, so oppose the required direction.
        if (deliberate && a.destination)
          scene.tap({ x: 360 - a.destination * 205, y: 712 });
        won = step();
        if (hits && !fail) {
          assert.equal(scene.stats().index, half, world + " " + a.event);
          assert.equal(coins, half + 1 - 3);
          fail = true;
        }
      }
      assert(
        won && fail && hits === 1,
        "world " +
          world +
          " speed " +
          speed +
          " hits " +
          hits +
          " " +
          JSON.stringify(scene.stats()),
      );
      assert.equal(coins, scene.stats().limit - 3);
      assert.equal(spent, 1);
    }
  }
});

test("Local podium persists top three by mode, with the correct ghost", () => {
  const road = mods["./pilgrimRoad"];
  const testRun = (time, coins, points) => ({
    time,
    coins,
    points,
    x: new Float32Array([100 * time, -250]),
    y: new Float32Array([600, 740]),
  });
  for (const mode of [0, 1, 2, 3]) {
    const key = "2-3-" + mode;
    for (const row of [
      [9, 44, 800],
      [8, 28, 770],
      [7, 37, 610],
      [6, 31, 700],
      [10, 42, 850],
    ])
      road.saveRun(key, testRun(...row));
    const fresh = load("games/pilgrimRoad");
    assert.deepEqual(
      fresh.standings(key).map((x) => x.time),
      [
        [6, 7, 8],
        [6, 7, 8],
        [10, 9, 8],
        [9, 10, 7],
      ][mode],
    );
    assert.equal(fresh.bestRun(key).x[0], fresh.standings(key)[0].time * 100);
    assert.equal(fresh.bestRun(key).x[1], -250);
  }
  data.set("pal.road.2.0-2-0", JSON.stringify({ time: 5, x: [220], y: [660] }));
  assert.equal(load("games/pilgrimRoad").standings("0-2-0")[0].time, 5);
});
test("Intacto guard requires timing and never cancels a vocabulary miss", () => {
  for (const kind of ["walker", "flyer", "spiky"])
    for (const early of [true, false]) {
      const { ctx, d, dir, step, P, lev } = start(0, 0, 0, true);
      assert.equal(d().remix, 2);
      const e = {
        kind,
        x: P.x + 194,
        y: P.y,
        ph: 0,
        dir: 1,
        x0: 0,
        x1: 720,
        dead: 0,
      };
      lev.ens.push(e);
      step();
      dir("down");
      assert(d().guardWindow > 0);
      if (early) step(32);
      e.x = P.x;
      e.y = P.y;
      e.ph = 0;
      step(3);
      assert.equal(ctx.wrong, 0);
      assert.equal(ctx.lives, early ? 2 : 3);
      assert.equal(d().blocks, early ? 0 : 1);
      assert.equal(!!ctx.over, early);
    }
  const { ctx, d, dir, step, P, lev, activate, answerGate } = start(
    0,
    0,
    0,
    true,
  );
  lev.ens.push({
    kind: "walker",
    x: P.x + 190,
    y: P.y,
    ph: 0,
    dir: 1,
    x0: 0,
    x1: 720,
    dead: 0,
  });
  dir("down");
  activate(lev.gates[0]);
  answerGate(lev.gates[0], 1, 0, 0);
  step(2);
  assert.equal(ctx.wrong, 1);
  assert.equal(ctx.lives, 2);
  assert.equal(ctx.win, false);
});
test("Casa quotes and replays before taking coins, including swaps and blocked purchases", () => {
  for (const [i, cost] of [3, 5, 7, 5].entries()) {
    const { ctx, d, scene, heard, addCoin, step } = start();
    const tap = (x, y) => scene.down({ x, y }),
      show = () => tap(236, 868);
    const choose = (v) => tap(v % 2 ? 470 : 250, v < 2 ? 520 : 618);
    const phrase = [
      "Tres monedas",
      "Cinco monedas",
      "Siete monedas",
      "Cinco monedas",
    ][i];
    show();
    choose(i);
    choose(i);
    assert(d().shop && d().coins === 0 && !d().chart && !d().reserve);
    ctx.lives = 2;
    addCoin(12);
    choose((i + 1) % 4);
    choose(i);
    assert.equal(heard.at(-1), phrase);
    const before = heard.length;
    tap(177, 425);
    assert.equal(heard.length, before + 1);
    assert.equal(heard.at(-1), phrase);
    assert.equal(d().coins, 12);
    tap(30, 512);
    assert(!d().shop);
    show();
    choose(i);
    assert.equal(d().coins, 12);
    const time = d().elapsed;
    step(5);
    assert(d().elapsed > time);
    choose(i);
    assert(!d().shop);
    assert.equal(d().coins, 12 - cost);
    assert.equal(ctx.extraCoins, 12 - cost);
    assert.equal(ctx.lives, i === 0 ? 3 : 2);
    assert.equal(d().chart, i === 1);
    assert.equal(d().reserve, ["", "", "llave", "escudo"][i]);
    show();
    choose(i);
    choose(i);
    assert.equal(d().coins, 12 - cost);
    assert.equal(ctx.correct + ctx.wrong, 0);
    if (i === 3) {
      tap(485, 868);
      tap(360, 624);
      assert(d().inv > 5.9 && !d().reserve);
    }
  }
});
test("Fourth descent calls Alto before five, only a timed jump opens the coin current", () => {
  for (let w = 0; w < 8; w++)
    for (let n = 0; n < 4; n++)
      for (const respond of [false, true]) {
        const { P, ctx, d, dir, step, held, heard, scene } = start(w, n);
        P.x = 1380;
        dir("down");
        let frames = 0;
        for (let j = 0; j < 600 && !d().sky && d().chain < 5; j++) {
          held.clear();
          const delta = d().practiceX - P.x;
          if (Math.abs(delta) > 18) held.add(delta < 0 ? "left" : "right");
          if (d().highCue) {
            assert.equal(d().chain, 4);
            if (++frames === 15 && respond) scene.down({ x: 371, y: 392 });
          }
          step();
        }
        const tag = JSON.stringify([w, n, respond, d().x, d().chain, frames]);
        assert(frames >= 24, tag);
        assert.equal(d().chain, 5, tag);
        assert.equal(!!d().sky, respond, tag);
        assert.deepEqual(
          heard
            .filter((x) =>
              ["uno", "dos", "tres", "cuatro", "¡Alto!", "cinco"].includes(x),
            )
            .slice(-6),
          ["uno", "dos", "tres", "cuatro", "¡Alto!", "cinco"],
          tag,
        );
        assert.equal(ctx.wrong + ctx.correct, 0);
        if (respond) {
          held.clear();
          held.add("right");
          step(152);
          assert.equal(
            d().skyTaken,
            12,
            tag + " " + d().x + " " + d().skyTaken,
          );
          assert.equal(ctx.wrong + ctx.correct, 0);
        }
      }
});
test("Midway pays once even when an auto-save lands on the same tile", () => {
  for (let l = 0; l < 32; l++) {
    const { ctx, P, lev, d, step, heard } = start(l >> 2, l % 4);
    const cp = lev.checks[0];
    P.x = cp;
    P.vx = P.vy = 0;
    const before = d().points;
    step();
    assert(
      d().midway && d().checkX >= cp && d().points >= before + 500,
      "flag " + l,
    );
    const paid = d().points;
    P.x = cp - 40;
    step();
    P.x = cp + 1;
    step();
    assert.equal(d().points, paid);
    assert.equal(heard.filter((t) => t === "¡Llegaste!").length, 1);
    assert.equal(ctx.wrong + ctx.correct, 0);
  }
});
test("Five-coin streaks reach the wallet, ten airborne multipliers cap and life awards persist", () => {
  const { ctx, P, step, d, lev, addCoin, heard } = start();
  addCoin(84);
  P.on = false;
  P.y = 510;
  P.vy = 0;
  lev.coins.length = 0;
  for (let i = 0; i < 12; i++)
    lev.coins.push({ x: P.x, y: P.y - 40, got: false });
  const before = d().points;
  step();
  assert.equal(d().points - before, 25 * (55 + 20));
  assert.equal(d().airCoins, 12);
  assert.equal(d().streakCoins, 6);
  assert.equal(d().coins, 102);
  assert.equal(ctx.extraCoins, 102);
  assert.equal(ctx.lives, 4);
  assert(d().chest > 0);
  assert.deepEqual(heard.slice(-2), ["¡Cincuenta!", "¡Cien!"]);
  step(50);
  assert.equal(d().airCoins, 0);
  assert.equal(ctx.lives, 4);
  assert.equal(d().coins, 102);
});
test("Finish clock, zero boundary and pursuit timeout use one time budget", () => {
  const exact = start();
  exact.setClock(0);
  exact.complete();
  exact.step(115);
  assert(exact.ctx.win);
  assert.equal(exact.d().timePoints, 0);
  const late = start();
  late.setClock(-0.01);
  late.complete();
  assert(late.ctx.over && !late.ctx.win && !late.d().placement);
  const early = start();
  early.setClock(9.75);
  early.complete();
  assert.equal(early.d().timePoints, 100);
  for (let world = 0; world < 8; world++) {
    const { ctx, scene, d, step, setClock, heard } = start(world, 3);
    scene.solve();
    for (let f = 0; f < 6000 && !d().chasing; f++) step();
    assert(d().chasing);
    const before = ctx.correct;
    setClock(9.3);
    const old = heard.length;
    step(570);
    assert(ctx.over && !ctx.win);
    assert.equal(d().placement, 0);
    assert.equal(ctx.correct, before);
    assert.equal(ctx.wrong, 0);
    assert(
      heard
        .slice(old)
        .some((s) =>
          [
            "nueve",
            "ocho",
            "siete",
            "seis",
            "cinco",
            "cuatro",
            "tres",
            "dos",
            "uno",
          ].includes(s),
        ),
      "count " + world,
    );
  }
});

test("Flag converts the time exactly once and speaks the closing Spanish countdown", () => {
  const words = [
    "diez",
    "nueve",
    "ocho",
    "siete",
    "seis",
    "cinco",
    "cuatro",
    "tres",
    "dos",
    "uno",
    "cero",
  ];
  for (let index = 0; index < 32; index++) {
    const game = start(index >> 2, index % 4);
    const { ctx, d, setClock, complete, step, heard } = game;
    const seconds = index % 2 ? 3 : 21;
    setClock(seconds - 0.25);
    const before = d().points,
      wallet = ctx.extraCoins,
      heardBefore = heard.length;
    complete();
    complete();
    assert.equal(d().finishEarned, 0);
    assert.equal(d().points - before, 500);
    assert.equal(d().finishLeft, seconds);
    let last = 0;
    for (let f = 0; f < 1600 && !ctx.over; f++) {
      step();
      assert(d().finishEarned >= last);
      last = d().finishEarned;
    }
    assert(ctx.win, "tally finish at stage " + (index + 1));
    assert.equal(d().finishLeft, 0);
    assert.equal(d().finishEarned, seconds * 10);
    assert.equal(d().points - before, seconds * 10 + 500);
    assert.equal(ctx.extraCoins - wallet, Math.floor(d().points / 1000));
    assert.deepEqual(
      heard.slice(heardBefore).filter((s) => words.includes(s)),
      words.slice(Math.max(0, 10 - seconds)),
    );
    assert.equal(ctx.correct + ctx.wrong, 0);
  }
});

test("Boots land two separate impacts while the standard slam and words retain their rules", () => {
  for (const boots of [false, true]) {
    for (const world of [0, 3, 7]) {
      const { P, lev, d, dir, step, equip, supplies, ctx } = start(world);
      const x = Array.from({ length: 20 }, (_, i) => 1800 + i * 52).find(
        (px) => !supplies.some((box) => Math.abs(px - box.x) < 102),
      );
      assert(x !== undefined);
      lev.tiles.fill(0);
      for (let col = 0; col < lev.W; col++) lev.tiles[col * 12 + 8] = 1;
      lev.coins.length = 0;
      const enemy = (at, kind) => ({
        kind,
        x: at,
        y: 744,
        dir: 1,
        dead: 0,
        x0: at,
        x1: at,
        ph: 0,
      });
      const near = enemy(x + 85, "walker"),
        far = enemy(x + 290, "walker"),
        word = enemy(x + 275, "wbug"),
        armor = enemy(x + 270, "spiky");
      lev.ens.splice(0, lev.ens.length, near, far, word, armor);
      if (boots) equip(0, true);
      P.x = x;
      P.y = 590;
      P.vx = P.vy = 0;
      P.on = false;
      const score = d().points;
      dir("down");
      for (let i = 0; i < 30 && !near.dead; i++) step();
      assert(
        near.dead && !far.dead && Boolean(d().stompTime) === boots,
        JSON.stringify({
          world,
          boots,
          x,
          near,
          far,
          P,
          stompTime: d().stompTime,
        }),
      );
      assert.equal(d().points - score, 150);
      step(16);
      assert.equal(Boolean(far.dead), boots);
      assert.equal(d().points - score, boots ? 300 : 150);
      assert(!word.dead && !armor.dead);
      assert.equal(ctx.correct + ctx.wrong, 0);
    }
  }
});
