// In-memory fixtures exercise the real scene, independent from its canvas, storage and speech hardware.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const noop = () => {},
  mods = {
    "../draw": { clamp: (v, a, b) => Math.min(b, Math.max(a, v)) },
    "./review": {
      stageIndex: (c) => c.level - 1,
      mission: (d) => d,
      tier: (c) => Math.floor((c.level - 1) / 3),
      onSurge: noop,
    },
    "./interrupt": { onInterrupt: () => noop },
    "./coach": { secondsUntil: (c, seconds) => seconds / c.speed },
  };
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({P,drums,flames,launch,resetThrow,kindle,move,jump,build,supply,ground,localReward,objectives,threats,pursuit,risk,done,lad,loose,bolts,kitBag,oil,hole,startStage:n=>{stage=n;start()},position:v=>{lift=v;velocity=0},protect:n=>P.inv=n,skip:()=>{passed=true},give:()=>{carrying=true},drop:()=>{escape=true;collapse=.02},setClock:v=>{clock=v}}),dbg:()=>({",
      ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const x = {};
  new Function("exports", "require", "window", js)(x, (k) => mods[k], {
    addEventListener: noop,
    removeEventListener: noop,
  });
  return x;
}
mods["../spoken"] = load("spoken");
mods["./radio"] = load("games/radio");
mods["./scenery"] = { setPiece: () => noop };
mods["./girderRoutes"] = load("games/girderRoutes");
const { barriles } = load("games/barriles");
function start(level = 1, simulate = false) {
  const held = new Set(),
    heard = [],
    words = ["sol", "mar", "río", "luna"].map((es, id) => ({ id, es }));
  const c = {
    level,
    t: 0,
    extraCoins: 0,
    lives: 3,
    wrong: 0,
    goal: simulate ? Math.min(14, 7 + Math.floor((level - 1) / 2) * 2) : 7,
    progress: 0,
    speed: simulate ? 0.8 * (1 + 0.06 * (level - 1)) : 1,
    held: (d) => held.has(d),
    say: (t, ended, valid, started) => {
      if (!valid || valid()) {
        heard.push(t);
        started?.();
        if (typeof ended === "function") ended();
      }
    },
    sfx: noop,
    fx: new Proxy({}, { get: () => noop }),
    round: () => ({ mode: "w2p", target: words[0], options: words }),
    hurt() {
      this.lives--;
      if (!this.lives) this.over = true;
    },
    answer(ok) {
      if (ok) this.progress++;
      else {
        this.wrong++;
        this.hurt();
      }
    },
    finish(win) {
      this.win = win;
      this.over = true;
    },
  };
  const scene = barriles.make(c),
    d = scene.dbg;
  function step(n = 1) {
    for (let i = 0; i < n && !c.over; i++) {
      c.t += 1 / 60;
      scene.update(c.speed / 60);
    }
  }
  return { step, c, d, scene, held, heard, ...scene.fixture() };
}
function test(label, body) {
  body();
  console.log("PASS", label);
}
test("Hammer blocks vertical travel, destroys a roller and expires", () => {
  const { P, lad, supply, held, jump, step, launch, drums, d } = start();
  P.x = lad[0];
  supply(1);
  held.add("up");
  jump();
  step(4);
  assert.equal(P.h, 0);
  assert.equal(P.rung, -1);
  launch(0, P.x - 20, 0, 1);
  step();
  assert.equal(drums[0].on, false);
  assert.equal(d().score, 350);
  step(204);
  assert.equal(d().tool, 0);
  assert.equal(P.rung, 0);
});
test("Boots keep jumping with no input", () => {
  const { supply, P, step } = start();
  supply(2);
  step(20);
  assert.ok(P.h > 90);
  step(48);
  assert.ok(P.h > 90);
});
test("Carried ladder slows travel, blocks jumps, pays for correct position and preserves the original", () => {
  const { P, held, build, move, jump, lad, loose, d } = start();
  const old = lad[0];
  build();
  jump();
  held.add("left");
  move(0.5);
  assert.equal(P.h, 0);
  assert.equal(P.x, 120);
  build();
  assert.equal(loose[0], 90);
  assert.equal(lad[0], old);
  assert.equal(d().score, 500);
});
test("Broken and one-way ladder enforce direction", () => {
  const { P, held, move } = start();
  P.x = 135;
  held.add("up");
  move(0.02);
  assert.equal(P.rung, -1);
  P.L = 1;
  P.x = 585;
  move(0.02);
  assert.equal(P.rung, 1);
  move(0.5);
  held.clear();
  held.add("down");
  move(0.2);
  assert.equal(P.rung, -1);
});
test("Lift responds to rider, ballast and controls", () => {
  const { P, held, position, launch, startStage, move, d, drums } = start();
  startStage(2);
  position(0.5);
  P.L = 2;
  P.x = 210;
  P.ride = 0;
  move(0.15);
  assert.ok(d().lift < 0.5);
  position(0.5);
  launch(0, 510, 2, -1);
  move(0.15);
  assert.ok(d().lift > 0.5);
  drums[0].on = false;
  held.add("up");
  for (let i = 0; i < 90; i++) move(1 / 60);
  assert.ok(d().passed && P.L === 3);
});
test("An unassisted hit costs one life and no word. Alcove protects.", () => {
  const { P, protect, launch, step, c } = start();
  protect(0);
  P.x = 653;
  launch(0, 640, 0, 1);
  step();
  assert.equal(c.lives, 3);
  P.x = 255;
  launch(1, 240, 0, 1);
  step();
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(c.progress, 0);
});
test("A barrel cannot hit through the girder above an airborne climber", () => {
  const { P, drums, startStage, protect, launch, threats, c, d } = start();
  startStage(3);
  Object.assign(P, { L: 3, x: 236, h: 82 });
  protect(0);
  launch(0, 236, 4, 1);
  threats(1 / 60);
  assert.equal(c.lives, 3);
  assert.ok(drums[0].on);
  assert.equal(c.progress + c.wrong, 0);
  // A barrel that has already landed on this deck still hits.
  Object.assign(P, { h: 0 });
  Object.assign(drums[0], { L: 3, x: P.x, drop: 0 });
  threats(1 / 60);
  assert.equal(c.lives, 2);
  assert.equal(d().impact, mods["../spoken"].T.brThrow);
});

test("Bomb splits, oil slides and heavy cracks create a descent", () => {
  const { launch, drums, threats, oil, hole, P, move, held } = start();
  launch(8, 325, 4, 1);
  threats(0.05);
  assert.equal(drums.filter((b) => b.on).length, 1);
  assert.ok(drums[0].fuse > 0);
  threats(0.45);
  assert.equal(drums.filter((b) => b.on).length, 1);
  threats(0.09);
  assert.equal(drums.filter((b) => b.on).length, 2);
  assert.equal(drums[1].d, -1);
  launch(7, 255, 3, 1);
  launch(6, 390, 4, 1);
  threats(0.05);
  P.L = 3;
  P.x = oil[3];
  assert.ok(P.x > 0);
  move(0.04);
  assert.ok(P.x > oil[3]);
  P.L = 4;
  P.x = hole[4];
  assert.ok(P.x > 0);
  held.add("down");
  move(0.02);
  assert.equal(P.L, 3);
});
test("Rivet reverses a drum and tilts the floor only once", () => {
  const { launch, startStage, drums, P, objectives, ground, d } = start();
  startStage(1);
  P.L = 1;
  P.x = 185;
  launch(0, 140, 1, 1);
  const a = ground(1, 185);
  objectives(0.01);
  objectives(0.01);
  assert.ok(ground(1, 185) !== a);
  assert.equal(drums[0].d, -1);
  assert.equal(d().earned, 1);
});
test("Zigzag crosses the ladder even with a large frame. Fire leaves a hunter.", () => {
  const { launch, lad, drums, threats, flames } = start();
  launch(3, lad[3] - 4, 4, 1);
  threats(0.05);
  assert.equal(drums[0].L, 3);
  assert.equal(drums[0].d, -1);
  launch(5, 685, 4, 1);
  threats(0.05);
  assert.ok(flames.some((f) => f.on && f.L === 3));
});
test("Roller cues play once, expire with a throw, and cancel when the windup is reset", () => {
  for (const rate of [0.5, 0.65, 0.8, 1.23]) {
    const { c, resetThrow, threats, drums } = start();
    const speech = [];
    c.speed = rate;
    c.say = (text, ended, valid) => speech.push({ text, valid });
    resetThrow(2);
    threats(0.45);
    threats(0.03);
    assert.deepEqual(speech.map((line) => line.text), ["¡Ahí va!"]);
    const announced = speech[0].valid;
    assert(announced(0.864));
    assert(!announced(1.512 / rate), "a longer clip must leave real time to move");
    threats(1.43);
    assert(!announced(0.1), "a delayed decode has missed the reaction window");
    threats(0.18);
    assert(drums.some((drum) => drum.on));
    assert(!announced(), "the old word expires when the barrel launches");

    resetThrow(1.5);
    threats(0.01);
    assert(speech.at(-1).valid());
    const postponed = speech.at(-1).valid;
    resetThrow(3);
    assert(!postponed(), "a jam cancels the old alert");
  }
});
test("A hunter releases its warning after the entire spoken line", () => {
  const { c, kindle, P, flames, pursuit } = start(10);
  let received;
  c.say = (text, ended, valid, started, rate, unavailable) => {
    received = { text, ended, valid, started, unavailable };
  };
  Object.assign(P, { L: 1, x: 300, inv: 0 });
  kindle(0, 389, 1);
  pursuit(1 / 60);
  assert.equal(received.text, "fuego");
  assert(received.valid(0.78), "the slow recording fits at the start");
  assert.equal(received.started, undefined);
  for (let frame = 0; frame < 35; frame++) pursuit(1 / 60);
  assert(!received.valid(0.78), "the slow recording no longer fits after a long radio delay");
  assert(!flames[0].lunge);
  received.ended();
  for (let frame = 0; frame < 24; frame++) pursuit(1 / 60);
  assert(!flames[0].lunge, "the player still gets the visible reaction window");
  for (let frame = 0; frame < 6; frame++) pursuit(1 / 60);
  assert(flames[0].lunge > 0);
});
test("The fire hunter telegraphs its lunge and a real jump avoids it", () => {
  for (const dodge of [false, true]) {
    const { P, c, d, kindle, flames, move, jump, pursuit } = start(10);
    Object.assign(P, {L: 1, x: 300, inv: 0});
    kindle(0, 389, 1);
    pursuit(1 / 60);
    assert(flames[0].warning > 0 && d().hunters.length === 1);
    assert.equal(c.lives, 3);
    for (let frame = 0; frame < 49; frame++) {
      if (frame === 19 && dodge) jump();
      move(1 / 60);
      pursuit(1 / 60);
      if (frame < 25) assert.equal(c.lives, 3);
    }
    assert.equal(c.lives, dodge ? 3 : 2, "only the active lunge can hurt");
    assert.equal(c.progress + c.wrong, 0, "fire damage is a physical hazard");
  }
});
test("The fire warning times out safely if the radio never replies", () => {
  const { P, c, kindle, flames, pursuit } = start(10);
  c.say = noop;
  Object.assign(P, { L: 1, x: 300, inv: 0 });
  kindle(0, 389, 1);
  pursuit(1 / 60);
  for (let i = 0; i < 52; i++) pursuit(1 / 60);
  assert(flames[0].warning > 0.4 && !flames[0].lunge, "the opening cue can wait");
  assert.equal(c.lives, 3);
  for (let i = 0; i < 75; i++) pursuit(1 / 60);
  assert.equal(c.lives, 2, "a missing clip cannot stall the threat");
});
test("A mirrored bomb has the same fuse and throws its echo rightward", () => {
  const { launch, drums, threats } = start(10);
  launch(8, 395, 4, -1);
  threats(0.07);
  assert(drums[0].fuse > 0);
  threats(0.46);
  assert.equal(drums.filter((b) => b.on).length, 1);
  threats(0.1);
  assert(drums[1].on && drums[1].kind === 1 && drums[1].d === 1);
});
test("An escape gate cannot spawn a roller on the player", () => {
  const { startStage, P, c, bolts, skip, objectives, threats, drums, d } = start(10);
  startStage(3);
  c.progress = c.goal;
  skip();
  for (const b of bolts) {
    P.L = b.L;
    P.x = b.x;
    objectives(0.01);
  }
  P.x = 590;
  objectives(0.01);
  assert(d().escape);
  const { launchX, escapeRoller } = d();
  P.x = launchX < 360 ? launchX + 50 : launchX - 50;
  threats(1.56);
  assert(drums.every(b => !b.on));
  P.x = 360;
  threats(0.3);
  assert.equal(drums[0].kind, escapeRoller);
  assert.equal(drums[0].d, launchX < 360 ? 1 : -1);
  assert.equal(drums[0].L, P.L);
  assert.equal(c.lives, 3);
});
test("Thief steals the ladder and can be intercepted", () => {
  const { give, kindle, P, flames, pursuit, build, loose } = start();
  give();
  kindle(2, P.x, 0);
  pursuit(0.02);
  assert.equal(flames[2].loot, 3);
  for (let j = 0; j < 42; j++) {
    P.x = flames[2].x;
    pursuit(1 / 60);
  }
  assert.equal(flames[2].on, false);
  build();
  assert.ok(loose[0] >= 0);
});
test("Risk rewards stack then expire", () => {
  const { d, risk, step, c } = start();
  risk();
  risk(true);
  assert.equal(d().chain, 2);
  assert.equal(c.extraCoins, 1);
  step(302);
  assert.equal(d().chain, 0);
});
test("Four collected items unlock the escape without a jump. Wrong item cannot open it", () => {
  const { startStage, kitBag, P, objectives, d, c, bolts, skip, scene } =
    start();
  for (let s = 0; s < 4; s++) {
    startStage(s);
    P.L = 1;
    P.x = s % 2 ? 623 : 97;
    objectives(0.01);
  }
  assert.equal(kitBag.size, 4);
  scene.down({ x: 486, y: 301 });
  assert.equal(d().door, 0);
  for (let i = 0; i < 4; i++) scene.down({ x: 390 + 88 * i, y: 301 });
  assert.equal(d().door, 4);
  assert.equal(kitBag.size, 0);
  c.progress = c.goal;
  skip();
  for (const b of bolts) {
    P.L = b.L;
    P.x = b.x;
    objectives(0.01);
  }
  P.x = 590;
  objectives(0.01);
  assert.ok(d().escape);
  P.x = 195;
  objectives(0.01);
  assert.equal(P.L, 2);
  P.x = 525;
  objectives(0.01);
  assert.equal(P.L, 0);
  P.x = 195;
  objectives(0.01);
  assert.ok(d().inter > 0);
});
test("Failing to move in the collapse costs a heart; expiry loses the mission", () => {
  const { P, drop, protect, objectives, setClock, c, step } = start();
  P.L = 4;
  drop();
  protect(0);
  objectives(0.04);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  setClock(0.01);
  step();
  assert.equal(c.win, false);
});
test("Rescue converts remaining time and awards challenge badges", () => {
  const { startStage, setClock, done, d } = start();
  startStage(3);
  setClock(20);
  done();
  assert.equal(d().badges, 7);
  assert.equal(d().score, 2450);
});

test("Jump across counterweights rewards a timed transfer once", () => {
  const { P, position, startStage, move, d, jump } = start();
  startStage(2);
  P.L = 2;
  P.x = 210;
  P.ride = 0;
  position(0.15);
  jump();
  assert.equal(P.ride, 0);
  position(0.49);
  jump();
  jump();
  assert.equal(P.ride, 1);
  move(0.16);
  assert.equal(P.x, 360);
  move(0.16);
  assert.equal(P.x, 510);
  assert.equal(d().score, 650);
});

// A separate stress mode varies prize positions while holding the vocabulary fixture fixed.
if (process.env.STRESS) {
  const original = Math.random;
  try {
    for (let level = 1; level <= 10; level++) {
      if (process.env.LEVELS && !process.env.LEVELS.split(",").includes(String(level))) continue;
      for (let seed = 1; seed <= Number(process.env.SEEDS || 50); seed++) {
        let n = seed + level * 65536;
        Math.random = () =>
          (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
        const { c, scene, step, d } = start(level, true);
        const hits = [];
        let lives = c.lives;
        let prev = "",
          stale = 0,
          longest = 0;
        for (let i = 0; i < 210 * 60 && !c.over; i += 8) {
          let p = scene.solve();
          if (p) scene.down(p);
          step(8);
          const a = d();
          if (c.lives < lives)
            hits.push([Math.round(c.t), a.stage, a.L, a.x, a.height]);
          lives = c.lives;
          const progress = [a.stage, a.limit, a.earned, c.progress, a.L].join(
            "-",
          );
          if (progress === prev) stale++;
          else stale = 0;
          prev = progress;
          longest = Math.max(stale, longest);
        }
        assert.ok(
          c.over && (c.win || c.lives === 0),
          "stalled at " + level + " seed " + seed,
        );
        assert.ok(longest < (15 * 60) / 8, "no progress for 15 seconds");
        assert.equal(c.wrong, 0);
        console.log(
          JSON.stringify({
            hits,
            level,
            seed,
            status: c.win ? "PASS" : !c.lives ? "LOSS" : "TIMEOUT",
            longest: Math.round((longest * 8) / 60),
            seconds: Math.round(c.t),
            ...(c.win ? {} : d()),
          }),
        );
      }
    }
  } finally {
    Math.random = original;
  }
}

test("Each course has a different scaffold and only pays its local prize reward once", () => {
  const { girderRoute } = mods["./girderRoutes"];
  const structures = new Set(),
    rewards = new Set();
  for (let level = 1; level <= 10; level++) {
    const { d, c, ground, localReward, launch, drums, protect, oil, hole } =
      start(level);
    const route = girderRoute(level - 1);
    structures.add(
      JSON.stringify([d().levels, d().liftsX, d().lad, route.exits]),
    );
    rewards.add(route.reward);
    for (let deck = 0; deck < 4; deck++)
      assert.ok(
        ground(deck, d().lad[deck]) - ground(deck + 1, d().lad[deck]) > 90,
      );
    launch(0, 360, 0, 1);
    protect(0);
    oil[0] = hole[0] = 210;
    const clock = d().clock;
    localReward(360, 600);
    assert.ok(d().reward);
    assert.equal(c.progress + c.wrong, 0);
    if (route.reward === "room") assert.equal(d().clock, clock + 3);
    if (route.reward === "brake") assert.equal(d().brake, 6);
    if (route.reward === "clear") assert.equal(oil[0], -1);
    if (route.reward === "brace" || route.reward === "rescue")
      assert.equal(d().brace, 2);
    if (route.reward === "reverse") assert.equal(drums[0].d, -1);
    if (route.reward === "rebuild") assert.equal(hole[0], -1);
    if (route.reward === "bounty") assert.equal(c.extraCoins, 4);
    if (route.reward === "ward") assert.equal(d().grace, 3);
    if (route.reward === "rescue") assert.equal(c.extraCoins, 3);
    const old = [c.extraCoins, d().clock, d().grace];
    localReward(360, 600);
    assert.deepEqual([c.extraCoins, d().clock, d().grace], old);
  }
  assert.equal(structures.size, 10);
  assert.equal(rewards.size, 10);
});
