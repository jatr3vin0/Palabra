// Exercise the shipped racing scene with a fixed clock and isolated words, storage and speech.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const noop = () => {},
  store = new Map(),
  storage = {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
  };
const mods = {
  "../store": { S: () => ({ muted: true }) },
  "../draw": { clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
  "./review": {
    stageIndex: (c) => c.level - 1,
    tier: (c) => Math.floor((c.level - 1) / 3),
    mission: (d) => d,
    onSurge: (c, f) => (c.super = f),
  },
};
function load(file) {
  const s = fs
    .readFileSync("src/quest/" + file + ".ts", "utf8")
    .replace(
      "dbg: () => ({",
      "fixture:{traffic,rivals,garage,plan,hit,near,shop,world,guide,charge,raceAI,draft,driveTraffic,supply,finish,gate,pickup,patrolStep,record,setX:v=>x=aim=v,setSpeed:v=>speed=v,setClock:v=>clock=v,setFuel:v=>fuel=v,clear:()=>inv=air=ram=0,setPlace:v=>place=v,setTime:v=>time=v,road:v=>{meters=checkpoint+v;scroll=meters},sector:n=>{split=n;checkpoint=n*leg;meters=scroll=checkpoint;final=n>=ctx.goal;plan()}},dbg:()=>({",
    );
  const js = ts.transpileModule(s, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const x = {};
  new Function("exports", "require", "localStorage", js)(
    x,
    (k) => mods[k],
    storage,
  );
  return x;
}
const T = (mods["../spoken"] = load("spoken")).T;
const highway = (mods["./highway"] = load("games/highway"));
const { carrera } = load("games/carrera");
function start(level = 1, seed = 0, keep = false) {
  if (!keep) store.clear();
  const heard = [],
    hits = [],
    words = ["sol", "pan", "leche"].map((es, id) => ({ es, id }));
  const c = {
    level,
    t: 0,
    progress: 0,
    goal: Math.min(16, 8 + 2 * Math.floor((level - 1) / 2)),
    lives: 3,
    wrong: 0,
    extraCoins: 0,
    over: false,
    speed: 0.8 * (1 + 0.06 * (level - 1)),
    fx: new Proxy({}, { get: () => noop }),
    setPrompt: noop,
    say: (s) => heard.push(s),
    sfx: noop,
    round() {
      const target = words[seed % 3];
      seed = (seed * 16807) % 2147483647;
      return { mode: "w2p", target, options: words };
    },
    hurt() {
      const a = d();
      hits.push([a.section, Math.round(a.p), Math.round(a.x), a.final]);
      if (!--c.lives) c.over = true;
    },
    answer(ok) {
      if (ok) c.progress++;
      else {
        c.wrong++;
        c.hurt();
      }
    },
    finish(win) {
      c.win = win;
      c.over = true;
    },
  };
  const s = carrera.make(c),
    d = s.dbg;
  function tick(n = 1, solve = false) {
    for (let i = 0; i < n && !c.over; i++) {
      if (solve && !(i % 8)) {
        const pt = s.solve();
        if (pt) s.down(pt);
      }
      c.t += 1 / 60;
      s.update(c.speed / 60);
    }
  }
  return { s, d, c, tick, hits, heard, ...s.fixture };
}
function test(label, f) {
  f();
  console.log("PASS", label);
}
if (process.env.TRACE)
  for (let l = 1; l <= 10; l++) {
    const { c, tick, d, hits } = start(l, 159);
    tick(12000, true);
    const a = d();
    console.log(
      l,
      c.win,
      c.wrong,
      a.progress,
      a.place,
      a.time.toFixed(1),
      a.fuel.toFixed(1),
      a.clock.toFixed(1),
      a.reason,
      JSON.stringify(hits),
    );
  }
test("Vehicle and part purchases survive re-entry, locked and duplicate purchases do not debit", () => {
  const { garage, shop, d } = start();
  shop(504, 490);
  assert.equal(garage.model, 0);
  garage.wins = 3;
  garage.credit = 60;
  shop(504, 490);
  assert.equal(garage.model, 3);
  for (let i = 0; i < 3; i++) {
    shop(112 + i * 240, 706);
    assert(!highway.buy(garage, i));
  }
  assert.equal(garage.parts, 7);
  assert.equal(garage.credit, 0);
  assert.equal(d().fuel, 136);
  assert.deepEqual(start(2, 0, true).garage, garage);
  store.set("pal.carrera.garage.1", '{"wins":-1}');
  assert.equal(highway.loadGarage().model, 0);
});
test("A dedicated finale pays the native garage prize only once", () => {
  const race = start(10);
  const cashIn = highway.deferGaragePrize(race.c);
  race.setPlace(1);
  race.setTime(40);
  race.finish();
  assert.equal(highway.loadGarage().wins, 0);
  cashIn();
  cashIn();
  assert.equal(highway.loadGarage().wins, 1);
  assert.equal(highway.loadGarage().credit, 20);
});
test("Direction call and blinker lead the lane change", () => {
  for (const j of [1, 5]) {
    const { sector, traffic, setSpeed, setX, tick, heard } = start();
    tick(231);
    sector(j);
    setSpeed(225);
    setX(43);
    const o = traffic.find((t) => t.kind === 2);
    assert(o);
    for (let i = 0; i < 390 && !o.signal && o.dy > 0; i++) tick();
    assert(o.signal && o.x === o.start);
    assert(heard.includes(o.signal === 1 ? T.crRight : T.crLeft));
    for (let i = 0; i < 680 && !o.passed; i++) tick();
    assert(o.passed);
    assert.equal(o.x, o.to);
    assert.equal(o.signal, 0);
  }
});
test("Bus opens into the adjacent shoulder and a truck physically occupies two lanes", () => {
  const { traffic, driveTraffic, sector, setX, setSpeed, c } = start();
  sector(3);
  setSpeed(200);
  const o = traffic[0];
  setX(360);
  while (o.dy > 98) driveTraffic(1 / 60);
  assert.equal(o.stop, 1);
  assert.equal(o.doors, 92);
  sector(4);
  setX(traffic[0].x + 206);
  while (!o.passed) driveTraffic(1 / 60);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("Opposing traffic closes faster than same-direction vehicles", () => {
  const { traffic, driveTraffic, sector, setSpeed } = start();
  sector(6);
  setSpeed(207);
  const a = traffic[0].dy,
    b = traffic[1].dy;
  driveTraffic(0.1);
  assert(b - traffic[1].dy > a - traffic[0].dy);
});
test("A close shave slows time and banks nitro. A crash breaks the chain", () => {
  const { d, near, hit, charge, clear, c } = start();
  near(64);
  const far = d().nitro;
  near(12);
  assert(d().nitro > 2 * far && d().focus === 1);
  near(9);
  charge();
  assert.equal(d().nitro, 0);
  assert(d().boost >= 3.5);
  clear();
  hit(-12, 744);
  assert.equal(d().streak, 0);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("Draft releases only after holding the wake", () => {
  const { d, draft, heard } = start();
  draft(true, 0.3);
  draft(false, 0.1);
  assert.equal(d().slings, 0);
  draft(true, 0.91);
  assert(heard.includes(T.crPass));
  draft(false, 0.15);
  assert.equal(d().slings, 1);
  assert(d().boost > 1);
});
test("Rival chooses a block, physically slows a tailgater and can draft", () => {
  const { rivals, setSpeed, setX, raceAI, d, heard, road } = start();
  const r = rivals[0];
  r.d = 170;
  setX(154);
  setSpeed(240);
  raceAI(0.01);
  assert(r.block > 0 && heard.includes(T.crBlock));
  road(109);
  raceAI(0.01);
  assert(d().speed < 220);
  road(r.d + 100);
  raceAI(0.5);
  assert(r.draft > 0);
});
test("Shortcut requires holding a narrow line. Safe route refuels and repairs", () => {
  for (const x of [154, 565]) {
    const { world, sector, setX, setFuel, d, hit, clear, c } = start();
    sector(1);
    setX(x);
    setFuel(27);
    hit(-24, 767);
    clear();
    world(0.01, 408, 410);
    if (x === 154) {
      assert(d().shortcut);
      setX(420);
      world(0.01, 545, 550);
      assert.equal(c.lives, 1);
    } else {
      assert(!d().shortcut && d().fuel > 27 && d().pull === 0);
    }
    assert.equal(c.wrong, 0);
  }
});
test("Repair wrench removes steering pull. Water is a decoy. Fuel affects range", () => {
  const { supply, d, clear, hit, c, setFuel } = start();
  hit(3, 767);
  assert(d().brakes > 0);
  clear();
  hit(-48, 767);
  assert(d().pull > 0);
  setFuel(39);
  supply(1);
  assert.equal(d().fuel, 39);
  supply(0);
  assert(d().fuel > 39);
  supply(2);
  assert.equal(d().pull + d().brakes, 0);
  assert.equal(c.progress + c.wrong, 0);
});
test("Scrapes spin the bike, a truck can ram once per cooldown, three hits wreck", () => {
  for (const m of [1, 2, 3]) {
    const { garage, hit, c, d, clear } = start();
    garage.model = m;
    if (m === 1) {
      hit(3, 760);
      assert(d().spin > 1);
    }
    if (m === 2) {
      hit(-30, 767);
      assert.equal(c.lives, 3);
    }
    if (m === 3) {
      for (let i = 0; i < 3; i++) {
        clear();
        hit(-40, 767);
      }
      assert(c.over && c.lives === 0);
      assert.equal(c.wrong, 0);
    }
  }
});
test("Both gates pay once per checkpoint and neither grants word credit", () => {
  for (const x of [154, 566]) {
    const { sector, setX, gate, d, c } = start();
    sector(1);
    setX(x);
    const t = d().clock;
    gate();
    gate();
    assert.equal(d().clock - t, x === 154 ? 10 : 8);
    assert.equal(c.progress, 0);
  }
});
test("Timer and fuel losses do not count as incorrect Spanish", () => {
  for (const mode of [0, 1]) {
    const { tick, setFuel, setClock, c, d } = start();
    tick(212);
    if (mode) setFuel(0.02);
    else setClock(0.01);
    tick(250);
    assert(d().ended && !c.win);
    assert.equal(c.wrong, 0);
  }
});
test("The bridge requires alignment, launch speed and a safe landing", () => {
  for (const m of [0, 1, 2]) {
    const { c, sector, setX, setSpeed, world, d } = start();
    sector(2);
    setX(566);
    setSpeed(m === 0 ? 130 : 221);
    world(0.01, 574, 580);
    if (m === 1) setX(360);
    if (m !== 0) world(0.01, 752, 759);
    assert.equal(d().fall > 0, m !== 2);
    assert.equal(d().landed, m === 2);
    assert.equal(c.wrong + c.progress, 0);
  }
});
test("A missed final jump cannot duplicate an answer or refill a clock gate", () => {
  const { c, tick, sector, setX, setSpeed, world, d } = start();
  tick(212);
  sector(c.goal);
  c.progress = c.goal;
  setX(65);
  setSpeed(233);
  world(0.01, 1339, 1341);
  assert(d().fall > 0);
  const t = d().clock;
  tick(86);
  assert.equal(c.progress, c.goal);
  assert(d().clock < t && d().p < 100 && d().final);
});
test("Patrol escape requires crossing two lines", () => {
  const { sector, patrolStep, setX, d } = start();
  sector(3);
  setX(143);
  patrolStep(0.1);
  assert.equal(d().wanted, 2);
  setX(567);
  patrolStep(0.1);
  assert.equal(d().escapes, 1);
});
test("Record playback is course specific, reads splits and rejects slower overwrites", () => {
  const { c, tick, d } = start(1, 154);
  tick(13000, true);
  assert(c.win);
  const best = highway.loadLap(0, c.goal);
  assert(best && best.splits.length === c.goal && best.time === d().time);
  assert(!highway.loadLap(1, c.goal));
  assert(!highway.saveLap(0, c.goal, best.time + 1, new Int32Array(20), []));
  const b = start(1, 154, true);
  b.tick(380, true);
  assert(b.d().ghostX > 0);
});
test("Photo timing and finish order determine podium and payout", () => {
  for (const place of [1, 2]) {
    const { d, setTime, setPlace, rivals, finish, garage } = start();
    setTime(30);
    setPlace(place);
    rivals[0].d = d().finishAt - 16;
    if (place === 2) rivals[0].done = 29.94;
    finish();
    assert(d().photo);
    assert.equal(d().won, place === 1);
    assert.equal(garage.wins, place === 1 ? 1 : 0);
  }
});
test("All ten courses reach the physical finish with randomized words and ordered Spanish countdown", () => {
  for (let seed = 1; seed <= 10; seed++)
    for (let level = 1; level <= 10; level++) {
      const { c, d, tick, heard } = start(level, seed * 713);
      tick(12600, true);
      assert(
        c.win && c.progress === c.goal && c.wrong === 0,
        JSON.stringify({ level, seed, a: d() }),
      );
      const end = heard
        .slice(heard.lastIndexOf(T.crFlood))
        .filter((w) =>
          [T.crN5, T.crFour, T.crThree, T.crTwo, T.crOne].includes(w),
        );
      assert.deepEqual(end, [T.crN5, T.crFour, T.crThree, T.crTwo, T.crOne]);
    }
});
test("Randomized routes remain winnable across all four vehicles, stock and fully equipped", () => {
  for (let m = 0; m < 4; m++)
    for (const parts of [0, 7])
      for (let level = 1; level <= 10; level++)
        for (let seed = 1; seed <= 5; seed++) {
          const { garage, c, d, tick } = start(level, seed * 199);
          garage.wins = 3;
          garage.model = m;
          garage.parts = parts;
          tick(12600, true);
          assert(
            c.win && c.wrong === 0 && c.progress === c.goal,
            JSON.stringify({
              level,
              seed,
              m,
              parts,
              progress: c.progress,
              wrong: c.wrong,
              reason: d().reason,
            }),
          );
        }
});
test("Wet patches break steering, crests launch and oil spins without a grade", () => {
  const a = start(5);
  a.tick(250);
  a.sector(0);
  a.setX(154);
  a.world(0.01, 248, 260);
  a.world(0.01, 320, 332);
  a.s.down({ x: 620, y: 700 });
  a.tick(5);
  assert(a.d().x < 160);
  const b = start();
  b.sector(0);
  b.setSpeed(249);
  b.world(0.01, 641, 647);
  assert(b.d().air > 0 && b.d().crest);
  const o = start();
  o.sector(3);
  o.world(0.01, 690, 699);
  assert(o.d().spin > 0);
  assert.equal(o.c.progress + o.c.wrong, 0);
});
test("Bad garage storage, denied writes and corrupt replays are nonfatal", () => {
  const old = storage.setItem,
    read = storage.getItem;
  try {
    storage.getItem = () => "bad input";
    assert.equal(highway.loadGarage().credit, 0);
    assert.equal(highway.loadLap(2, 10), undefined);
    storage.setItem = () => {
      throw new Error("quota");
    };
    assert(!highway.saveGarage({}));
    assert(!highway.saveLap(1, 8, 1, new Int32Array(24), []));
  } finally {
    storage.setItem = old;
    storage.getItem = read;
  }
});
