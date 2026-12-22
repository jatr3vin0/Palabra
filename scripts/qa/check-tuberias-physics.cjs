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
  };
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({P,en,pal,layout,laneAt,deck,jump,drop,shock,moveEnemy,launch,flip,team,rollShell,bump,points,spawn,movePlayer,race,hazards,steer,speak,regain,stepWave:i=>{phase=i-1;spawn()},enemies:()=>en,star:x=>star=x,rules:v=>rule=v,coins:i=>{bonus=20;coins=i},clock:n=>age=n,boost:n=>heat=n,weather:i=>{next=.3;hazard=i},last:()=>{answered=true},silent:()=>quiet=0,spend:()=>charges=0,ready:()=>{for(const e of en)e.delay=0},clear:()=>{for(const e of en)e.dead=true}}),dbg:()=>({",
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
mods["./scenery"] = { setPiece: () => noop };
mods["./field"] = new Proxy({}, { get: () => noop });
mods["./pipeArt"] = { beast: noop };
mods["./pipeRoutes"] = load("games/pipeRoutes");
mods["./horizons"] = { horizon: noop };
mods["../draw"].txt = noop;
mods["../draw"].card = noop;
const { tuberias } = load("games/retro");
function start(level = 1, simulate = false) {
  const held = new Set(),
    heard = [],
    recovery = [],
    words = ["sol", "mar", "río", "luna"].map((es, id) => ({ id, es }));
  const c = {
    level,
    t: 0,
    extraCoins: 0,
    lives: 3,
    wrong: 0,
    goal: simulate ? Math.min(12, 6 + Math.floor((level - 1) / 2) * 2) : 7,
    progress: 0,
    speed: simulate ? 0.8 * (1 + 0.06 * (level - 1)) : 1,
    held: (d) => held.has(d),
    say(t, done, valid) {
      heard.push(t);
      if (valid) recovery.push({ t, valid });
    },
    sfx: noop,
    setPrompt: noop,
    fx: new Proxy({}, { get: () => noop }),
    round: () => ({
      mode: "w2p",
      target: words[0],
      options: words.slice(0, 3),
    }),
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
  const scene = tuberias.make(c),
    d = scene.dbg;
  function step(n = 1) {
    for (let i = 0; i < n && !c.over; i++) {
      c.t += 1 / 60;
      scene.update(c.speed / 60);
    }
  }
  return { step, c, d, scene, held, heard, recovery, ...scene.fixture() };
}
function test(label, body) {
  body();
  console.log("PASS", label);
}
const T = mods["../spoken"].T;
test("Ordinary enemies give a grouped, timed countdown and stop stale cues", () => {
  for (let level = 1; level <= 10; level++) {
    const { en, moveEnemy, ready, recovery } = start(level);
    ready();
    const [a, b] = en.slice(1);
    for (const enemy of [a, b])
      Object.assign(enemy, { x: 75, y: 877, tier: 0, kind: 0, stun: 3.02 });
    for (const enemy of [a, b]) moveEnemy(enemy, 0.04);
    assert.deepEqual(
      recovery.map(({ t }) => t),
      [T.tbThree],
    );
    assert(recovery[0].valid());
    a.dead = true;
    assert(
      recovery[0].valid(),
      "the surviving member keeps the shared warning",
    );
    moveEnemy(b, 1.02);
    assert.deepEqual(
      recovery.map(({ t }) => t),
      [T.tbThree, T.tbTwo],
    );
    assert(!recovery[0].valid(), "the count cannot speak after its next beat");
    moveEnemy(b, 1.37);
    assert.equal(recovery.at(-1).t, T.tbRise);
    assert(
      recovery.at(-1).valid(),
      "rise warning starts before the enemy hits",
    );
    b.dead = true;
    assert(
      !recovery.at(-1).valid(),
      "a kicked enemy cancels the delayed warning",
    );
  }
});
test("Three intensity settings, no spend into empty air", () => {
  for (let k = 1; k <= 3; k++) {
    const { P, en, shock, d, ready } = start();
    shock(k);
    assert.equal(d().charges, 3);
    ready();
    P.x = 55;
    en[1].x = 341;
    en[2].x = 640;
    shock(k);
    assert.equal(d().charges, 3 - k);
    assert.equal(en.filter((e) => e.stun).length, k);
    assert.equal(d().slow > 0, k === 3);
  }
});
test("An armored crab accelerates before a second hit flips it", () => {
  const { en, flip, d } = start();
  const e = en[0],
    v = e.vx;
  e.kind = 1;
  e.armor = true;
  flip(e);
  assert(e.angry && Math.abs(e.vx) > v && !e.stun);
  assert.equal(d().call, T.tbAngry);
  flip(e);
  assert(e.stun);
});
test("A fly fakes a landing and a ghost needs its laugh window", () => {
  const { en, moveEnemy, flip, clock, ready } = start();
  ready();
  for (const kind of [2, 4]) {
    const e = en[0];
    e.stun = 0;
    e.kind = kind;
    let hits = 0,
      miss = 0;
    for (let i = 0; i < 150; i++) {
      clock(i / 60);
      moveEnemy(e, 0.001);
      flip(e);
      if (e.stun) hits++;
      else miss++;
      e.stun = 0;
    }
    assert(hits > 20 && miss > 20);
  }
});
test("Spike shatters even above a flooded floor", () => {
  for (let r = 0; r < 6; r++) {
    const { en, moveEnemy, flip, rules, ready, c } = start();
    rules(r);
    ready();
    const e = en[0];
    e.kind = 3;
    e.marked = false;
    flip(e);
    for (let i = 0; i < 72; i++) moveEnemy(e, 1 / 60);
    assert(e.dead);
    assert.equal(c.wrong + c.progress, 0);
  }
});
test("Countdown speaks in order, wakes dangerous and faster", () => {
  const { P, en, flip, heard, step, ready, held, c } = start();
  ready();
  en[1].dead = en[2].dead = true;
  const e = en[0];
  flip(e);
  step(295);
  assert(e.stun > 0);
  P.x = e.x;
  P.inv = 0;
  // Track recovery without the auto-kick by holding a juggle.
  held.add("up");
  e.last = true;
  const old = e.vx;
  P.x = 400;
  step(15);
  P.x = e.x;
  step(5);
  assert(e.angry && Math.abs(e.vx) > Math.abs(old));
  assert.equal(c.lives, 2);
  const sequence = heard.filter((w) =>
    [T.tbThree, T.tbTwo, T.tbRise].includes(w),
  );
  assert.deepEqual(sequence, [T.tbThree, T.tbTwo, T.tbRise]);
});
test("Right answer first earns protection. Wrong kick retains active target", () => {
  for (const wrong of [false, true]) {
    const { launch, en, c, d } = start();
    if (wrong) {
      launch(en[1]);
      assert.equal(c.lives, 2);
      assert.equal(c.wrong, 1);
      assert(!en[0].dead);
      assert(!en[1].dead);
    }
    launch(en[0]);
    assert.equal(c.progress, 1);
    assert.equal(d().shield, !wrong);
    assert(!en[2].marked);
    launch(en[2]);
    assert.equal(c.progress, 1);
  }
});
test("A recovery-window kick doubles points", () => {
  for (const late of [false, true]) {
    const { launch, en, d } = start();
    en[0].stun = late ? 0.4 : 2;
    launch(en[0]);
    assert.equal(d().score, late ? 2000 : 1000);
  }
});
test("Each course pays only for its named shell reaching the marked valve first", () => {
  for (let level = 1; level <= 10; level++) {
    for (const hit of [false, true]) {
      const f = start(level);
      const { valve } = f.d();
      const subject = f.en[0];
      Object.assign(subject, { x: 360, y: 877, tier: 0, armor: false, delay: 0, solid: true, kind: 0 });
      f.silent();
      f.flip(subject);
      assert(f.heard.includes(valve.side < 0 ? T.colTiltL : T.colTiltR));
      f.P.face = valve.side * (hit ? 1 : -1);
      f.launch(subject);
      const score = f.d().score, coins = f.c.extraCoins;
      assert.equal(f.c.progress, 1);
      assert.equal(f.d().valveSpent, false);
      f.rollShell(.6);
      assert.equal(f.d().valveSpent, hit);
      assert.equal(f.d().score, score + (hit ? 850 : 0));
      assert.equal(f.c.progress, 1);
      if (level === 2) assert.equal(f.c.extraCoins, coins + (hit ? 5 : 0));
      if (hit && level === 3) assert(f.d().slow >= 3);
      if (hit && level === 8) assert.equal(f.d().ice, 0);
      if (hit && level === 9) assert(f.d().heat >= 12);
      f.rollShell(2);
      assert.equal(f.c.progress, 1);
      assert.equal(f.d().valveSpent, hit);
    }
  }
});
test("Sliding shells can be ridden, chain three, bounce and recharge", () => {
  const { launch, rollShell, P, en, d, ready, scene, spend, c } = start();
  ready();
  spend();
  for (let j = 0; j < 3; j++)
    Object.assign(en[j], { x: 120 + 155 * j, tier: 0, stun: 4, y: 877 });
  P.x = 120;
  launch(en[0]);
  scene.down({ x: 90, y: 305 });
  for (let i = 0; i < 51; i++) rollShell(1 / 60);
  assert(P.x > 350);
  assert.equal(d().chain, 3);
  assert.equal(d().charges, 1);
  assert.equal(c.progress, 1);
  const old = d().shell;
  rollShell(0.12);
  assert(d().shell >= old);
  rollShell(0.3);
  assert(d().shell < old);
  rollShell(1);
  assert.equal(d().charges, 2);
});
test("Ten thousand and five-wave recharge keep separate bonus reserves", () => {
  const { points, d, spend, stepWave, heard } = start();
  spend();
  points(10000, 360, 400);
  assert.equal(d().charges, 1);
  assert(heard.includes(T.tbBig));
  stepWave(5);
  assert.equal(d().charges, 1);
  stepWave(6);
  assert.equal(d().charges, 3);
});
test("Strength reaches the adjacent platform and expires", () => {
  const { en, bump, boost, P, ready, step, d } = start();
  ready();
  const e = en[0];
  e.tier = 2;
  e.x = P.x;
  bump();
  assert(!e.stun);
  boost(15);
  bump();
  assert(e.stun);
  step(60);
  assert(Math.abs(d().heat - 14) < 0.001);
});
test("Flood lifts the kick zone and low gravity delays the fall", () => {
  for (const r of [0, 1, 2]) {
    const { en, ready, flip, moveEnemy, rules } = start();
    rules(r);
    ready();
    const e = en[0];
    flip(e);
    moveEnemy(e, 0.42);
    if (r === 1) assert(e.tier === 1);
    else assert.equal(e.y, r === 2 ? 831 : 877);
  }
});
test("Weather warnings precede acceleration, ice and gust displacement", () => {
  for (let i = 0; i < 3; i++) {
    const { weather, hazards, d, moveEnemy, en, ready, flip } = start();
    ready();
    weather(i);
    hazards(0.1);
    assert.equal(d().call, [T.tbFire, T.tbIce, T.tbWind][i]);
    hazards(0.21);
    if (!i) {
      let x = d().fire;
      hazards(0.3);
      const y = d().fire;
      hazards(0.3);
      assert(y - d().fire > x - y);
    }
    if (i === 1) {
      hazards(0.65);
      assert(d().ice > 0);
    }
    if (i === 2) {
      flip(en[0]);
      const x = en[0].x;
      moveEnemy(en[0], 0.1);
      assert.notEqual(en[0].x, x);
    }
  }
});
test("Reverse valve lifts a creature through the warning before contact", () => {
  const { enemies, stepWave, moveEnemy, P, c } = start();
  stepWave(6);
  const e = enemies()[0];
  P.x = e.x;
  P.inv = 0;
  assert.equal(e.tier, 0);
  moveEnemy(e, e.delay - 0.25);
  assert(e.y < 877 && e.delay > 0);
  moveEnemy(e, 0.3);
  assert.equal(e.tier, 1);
  assert.equal(c.lives, 3);
});
test("Ordered coin race rejects shortcuts and banks remaining time", () => {
  const { coins, race, P, d, c, heard } = start();
  coins(0);
  P.x = 260;
  race(0.01, 0);
  assert.equal(d().coins, 0);
  const xs = [90, 260, 445, 620, 500, 332, 165, 72],
    ys = [914, 914, 752, 752, 590, 590, 752, 914];
  for (let i = 0; i < 8; i++) {
    if (i) {
      P.x = 350;
      race(0.96, 0);
    }
    P.x = xs[i];
    P.y = ys[i];
    P.vy = 0;
    race(0.01, 0);
  }
  assert.equal(c.extraCoins, 8);
  assert.deepEqual(heard.slice(0, 8), [
    T.tbOne,
    T.tbTwo,
    T.tbThree,
    T.tbFour,
    T.tbFive,
    T.tbSix,
    T.tbSeven,
    T.tbEight,
  ]);
  assert.equal(d().bonus, 0);
  assert(d().bank > 0);
  assert.equal(c.progress, 0);
});
test("Ally can be thrown, stranded, rescued and cannot grade", () => {
  const { pal, scene, P, d, team, en, ready, c, clock } = start();
  ready();
  scene.down({ x: 600, y: 310 });
  scene.act();
  assert(pal.thrown > 0 && pal.vy < 0);
  pal.thrown = 0;
  clock(3);
  for (const e of en) {
    e.tier = 0;
    e.x = pal.x;
    e.stun = 3;
  }
  team(0.01);
  assert(pal.rescue);
  P.x = pal.x;
  P.y = 840;
  team(0.01);
  assert.equal(d().pal.saved, 1);
  assert.equal(c.progress, 0);
});
test("Three last-shell juggles raise the payoff without extra word credit", () => {
  const { P, en, last, bump, step, d, ready, held, c } = start();
  ready();
  last();
  held.add("up");
  en[1].dead = en[2].dead = true;
  Object.assign(en[0], {
    last: true,
    marked: false,
    tier: 0,
    y: 877,
    x: P.x,
    stun: 5,
  });
  for (let j = 1; j <= 3; j++) {
    bump();
    assert.equal(d().juggles, j);
    assert.equal(c.progress, 0);
    step(41);
  }
  assert(d().score >= 2100);
});
test("All eight spoken coins are reachable with movement and jump at all ten speeds", () => {
  for (let level = 1; level <= 10; level++) {
    const { coins, step, P, d, scene, held, heard, c } = start(level, true);
    coins(0);
    const xs = [90, 260, 445, 620, 500, 332, 165, 72],
      ys = [914, 914, 752, 752, 590, 590, 752, 914];
    for (let k = 0; k < 850 && d().bonus; k++) {
      const i = d().coins,
        dx = xs[i] - P.x;
      held.clear();
      if (Math.abs(dx) > 16) held.add(dx > 0 ? "right" : "left");
      if (P.y > ys[i] + 45 && Math.abs(dx) < 179 && !P.vy) scene.act();
      step(2);
    }
    assert.equal(d().coins, 8, "route " + level);
    assert.equal(c.progress, 0);
    assert.equal(c.extraCoins, 8);
    assert.deepEqual(heard.slice(0, 8), [
      T.tbOne,
      T.tbTwo,
      T.tbThree,
      T.tbFour,
      T.tbFive,
      T.tbSix,
      T.tbSeven,
      T.tbEight,
    ]);
  }
});
test("Ten full campaigns count only direct answers, clear each arena and restore titles after bonus rounds", () => {
  for (let level = 1; level <= 10; level++) {
    const { scene, c, step, d, heard } = start(level, true);
    scene.solve();
    step(10800);
    assert(c.win);
    assert.equal(c.wrong, 0);
    assert.equal(c.progress, c.goal);
    assert.equal(d().cleared, c.goal);
    assert.equal(d().bonusCount, Math.floor((c.goal - 1) / 5));
    assert.equal(heard.filter((w) => w.startsWith("Fase")).length, c.goal);
  }
});
test("Overtaking answers and a second valve warning keep clear of live words", () => {
  const { scene, c, en, ready } = start();
  const g = new Proxy({}, { get: () => noop });
  const positions = [],
    signs = [];
  c.item = (g, w, mode, x, y) => positions.push({ x, y });
  mods["../draw"].txt = (g, text, x, y) => {
    if (text === T.tbShell) signs.push({ x, y });
  };
  for (let x = 10; x <= 710; x += 10) {
    ready();
    for (const e of en) {
      e.x = x;
      e.y = 715;
    }
    positions.length = 0;
    scene.draw(g);
    assert.equal(positions.length, 3);
    for (let i = 0; i < 3; i++) {
      assert(positions[i].x >= 59 && positions[i].x <= 661);
      for (let j = 0; j < i; j++)
        assert(Math.abs(positions[i].x - positions[j].x) >= 118);
    }
    en[1].delay = 0.75;
    en[2].delay = 3;
    positions.length = signs.length = 0;
    scene.draw(g);
    assert.equal(positions.length, 1);
    assert(signs.some((s) => Math.abs(s.x - positions[0].x) >= 176));
  }
  mods["../draw"].txt = noop;
});
test("Shuffled answer slots in 100 seeded campaigns do not accidentally grade collateral hits", () => {
  let seed = 923;
  for (let trial = 0; trial < 10; trial++)
    for (let level = 1; level <= 10; level++) {
      const { scene, c, step, d, stepWave } = start(level, true);
      const base = c.round;
      c.round = () => {
        const r = base();
        for (let j = r.options.length - 1; j; j--) {
          seed = (seed * 16807) % 2147483647;
          const k = seed % (j + 1);
          [r.options[k], r.options[j]] = [r.options[j], r.options[k]];
        }
        return r;
      };
      stepWave(1);
      scene.solve();
      step(12600);
      assert(c.win);
      assert.equal(c.wrong, 0);
      assert.equal(c.progress, c.goal);
      assert.equal(d().cleared, c.goal);
    }
});

test("six chapters advance without rewinding and deliver the promised species or storm", () => {
  const names = [T.tbP1, T.tbP2, T.tbP3, T.tbP4, T.tbP5, T.tbP6];
  for (let level = 1; level <= 10; level++) {
    const { stepWave, enemies, c, d, step, scene, heard } = start(level, true);
    const seen = new Set();
    for (let wave = 1; wave <= c.goal; wave++) {
      stepWave(wave);
      const expected = Math.floor(((wave - 1) * 6) / c.goal);
      assert.equal(d().call, names[expected]);
      if (expected < 5) assert.ok(enemies().some((e) => e.kind === expected));
      else assert.equal(d().storm, true);
      assert.ok(enemies().every((e) => e.kind !== 3 || !e.marked));
      seen.add(d().waveLabel);
    }
    assert.equal(seen.size, c.goal);
    const run = start(level, true);
    run.scene.solve();
    for (let n = 0; n < 22000 && !run.c.over; n++) run.step();
    assert.deepEqual(
      run.heard.filter((t) => names.includes(t)),
      Array.from(
        { length: c.goal },
        (_, i) => names[Math.floor((i * 6) / c.goal)],
      ),
    );
  }
});

test("Every pipe course has a climbable opening, a landing and a deliberate drop", () => {
  const signatures = new Set();
  for (let level = 1; level <= 10; level++) {
    const { P, layout, deck, laneAt, rules, movePlayer, jump, drop } =
      start(level);
    signatures.add(JSON.stringify([layout.mid, layout.high]));
    rules(0);
    for (const tier of [1, 2]) {
      const spans = tier === 1 ? layout.mid : layout.high;
      const lower = tier === 1 ? [[27, 693]] : layout.mid;
      let climb;
      for (const span of spans) {
        for (const dir of [-1, 1]) {
          const edge = span[dir > 0 ? 0 : 1];
          const startX = edge - dir * 30;
          if (
            lower.some(([a, b]) => startX > a + 2 && startX < b - 2) &&
            !laneAt(tier, startX)
          )
            climb = { startX, dir };
        }
      }
      assert.ok(climb, level + " no opening to deck " + tier);
      Object.assign(P, { x: climb.startX, y: deck(tier - 1), v: 0, vy: 0 });
      jump();
      for (let i = 0; i < 90 && P.y >= deck(tier) - 3; i++)
        movePlayer(1 / 120, 0);
      assert.ok(
        P.y < deck(tier),
        level + " insufficient climb to deck " + tier,
      );
      for (let i = 0; i < 29; i++) movePlayer(1 / 120, climb.dir);
      for (let i = 0; i < 42 && P.vy !== 0; i++) movePlayer(1 / 120, 0);
      assert.equal(P.y, deck(tier), level + " landing on deck " + tier);
      assert.ok(drop());
      movePlayer(1 / 120, 0);
      assert.ok(P.y > deck(tier), level + " one-way drop through deck " + tier);
    }
  }
  assert.equal(signatures.size, 10);
});

test("A natural high-platform flip pays the local reward exactly once on its named kick", () => {
  const perks = new Set();
  for (let level = 1; level <= 10; level++) {
    const { P, en, layout, c, d, bump, launch, spend, ready } = start(level);
    const perk = layout.reward;
    perks.add(perk.badge);
    spend();
    ready();
    const e = en[0];
    P.x = (layout.high[0][0] + layout.high[0][1]) / 2;
    Object.assign(e, { x: P.x, y: 553, tier: 2, armor: false, solid: true });
    bump(2);
    assert.ok(e.overhead && e.stun > 0, "high bump " + level);
    launch(e);
    assert.equal(c.progress, 1);
    assert.equal(c.wrong, 0);
    assert.equal(c.extraCoins, perk.coins);
    assert.equal(d().charges, perk.charge);
    assert.equal(d().bank, perk.bank);
    assert.equal(d().heat, perk.heat);
    if (perk.thaw) assert.equal(d().ice, 0);
    assert.ok(d().shield);
    launch(e);
    assert.equal(c.progress, 1);
    assert.equal(c.extraCoins, perk.coins);
  }
  assert.equal(perks.size, 10);
});

test("A shell crosses a split deck by falling instead of walking over its gap", () => {
  const { en, layout, ready, moveEnemy } = start(2);
  ready();
  const shell = en[0];
  Object.assign(shell, {
    x: layout.mid[0][1] - 1,
    y: 715,
    tier: 1,
    vx: 160,
    vy: 0,
  });
  moveEnemy(shell, 1 / 60);
  assert.equal(shell.tier, 0);
  assert.ok(shell.y > 715);
  for (let i = 0; i < 30; i++) moveEnemy(shell, 1 / 60);
  assert.equal(shell.y, 877);
});
