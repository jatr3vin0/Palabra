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
    "./interrupt": { onBoardInterrupt: () => noop },
  };
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({stall,parcels,lanes,crates,tickets,pack,liftFromBin,select:control,choose,cycle,serve,exchange,deal,startRush,announceTruck,finishTray,redirect,drop,agrees,coin,pose,speakOrder,give:n=>{stall.tools=n},rot:v=>{freeze=v},late:v=>{day=v}}),dbg:()=>({",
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
mods["./radio"] = { marketHarmony: () => ({ sing: noop, stop: noop }) };
mods["./market"] = load("games/market");
mods["./marketRoutes"] = load("games/marketRoutes");
const { bandejas } = load("games/bandejas");
let memory;
global.localStorage = {
  getItem: () => memory,
  setItem: (_, v) => {
    memory = v;
  },
};
function start(level = 1, items = ["pan", "leche", "huevo"], reset = true) {
  if (reset) memory = undefined;
  const words = items.map((es, i) => ({
    es,
    id: es,
    en: "goods" + i,
    emoji: "pic" + i,
    cat: "",
  }));
  const heard = [],
    answers = [];
  const c = {
    level,
    t: 0,
    extraCoins: 0,
    lives: 3,
    wrong: 0,
    goal: 10,
    progress: 0,
    speed: 1,
    pool: () => words,
    setPrompt: noop,
    say: (t) => heard.push(t),
    sfx: noop,
    fx: new Proxy({}, { get: () => noop }),
    round: (_, o) => ({
      mode: "p2w",
      target: o.from[0],
      options: o.from.slice(0, 3),
    }),
    hurt() {
      if (!--this.lives) this.over = true;
    },
    answer(ok, x, y, w) {
      answers.push([ok, w.es]);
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
  const s = bandejas.make(c),
    d = s.dbg,
    f = s.fixture(),
    opening = d().day;
  function tick(n = 1) {
    for (let i = 0; i < n && !c.over; i++) {
      c.t += 1 / 60;
      s.update(1 / 60);
    }
  }
  function ready() {
    for (
      let i = 0;
      i < 250 && !c.over && !d().stats && (d().arm > 0 || d().waiting > 0);
      i++
    )
      tick();
  }
  const idx = (k) => f.parcels.findIndex((p) => p.key === k);
  const sale = (i, k) => {
    ready();
    f.serve(idx(k), i);
  };
  ready();
  return { s, c, d, tick, ready, idx, sale, heard, answers, opening, ...f };
}
function test(title, body) {
  body();
  console.log("PASS", title);
}
test("A bad delivery costs one life and keeps the exact requested item available", () => {
  const { sale, answers, d, c, tickets } = start();
  sale(1, 0);
  assert.equal(c.lives, 2);
  assert.equal(tickets[1].needs[1], 1);
  sale(1, 1);
  assert.deepEqual(answers, [
    [false, "leche"],
    [true, "leche"],
  ]);
  assert.equal(d().chain, 1);
});
test("Wrong sorting creates a faster and more perishable return without grading", () => {
  const { parcels, pack, cycle, c, answers, d } = start(),
    p = parcels[0];
  pack(0, 0);
  assert.ok(p.back > 0 && d().notice.includes("leche"));
  const x = p.x,
    age = p.age;
  cycle(0.1);
  assert.ok(p.x - x > 9 && p.age - age > 0.009);
  assert.equal(c.lives, 3);
  assert.equal(answers.length, 0);
});
test("Any red fruit qualifies. Color requests follow the package stripe", () => {
  const { tickets, agrees } = start(1, ["manzana", "fresa", "pera"]);
  tickets[0].category = "Fruta roja";
  assert.ok(agrees(0, 1) && agrees(0, 0) && !agrees(0, 2));
  tickets[1].color = 2;
  assert.ok(agrees(1, 2) && !agrees(1, 1));
});
test("A parked half-filled basket stays safe. The upgraded second shelf restores independently", () => {
  const { tickets, exchange, give, tick } = start();
  give(2);
  tickets[0].served = 1;
  exchange(0, 3);
  exchange(1, 4);
  const age = tickets[3].time;
  tick(150);
  assert.equal(tickets[3].time, age);
  assert.ok(tickets[4].park);
  exchange(1, 3);
  assert.equal(tickets[1].served, 1);
  assert.ok(!tickets[1].park);
});
test("Recipe can be assembled in reverse. Completing all ingredients earns one credit", () => {
  const { deal, tickets, sale, c } = start();
  deal();
  assert.equal(tickets[0].title, "Desayuno");
  sale(0, 2);
  sale(0, 1);
  assert.equal(c.progress, 0);
  sale(0, 0);
  assert.equal(c.progress, 1);
});
test("Spoilage loses trust and a heart. Three clean sales rebuild trust", () => {
  const normal = start();
  normal.sale(0, 0);
  const { parcels, tickets, idx, sale, drop, c, d } = start();
  parcels[idx(0)].age = 1.1;
  sale(0, 0);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(c.progress, 0);
  assert.equal(d().reputation, 80);
  assert.ok(tickets[0].active && tickets[0].complained);
  sale(0, 0);
  assert.equal(c.progress, 1);
  assert.ok(d().cash < normal.d().cash, "lost trust reduces actual payment");
  assert.equal(d().reputation, 80);
  const cash = d().cash;
  parcels[idx(0)].age = 0.82;
  drop(idx(0), 45, 500);
  assert.equal(d().cash, cash + 2);
  assert.equal(d().reputation, 80, "compost avoids further trust loss");
  sale(1, 1);
  sale(2, 2);
  assert.equal(d().reputation, 85);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("Fish spoils nearby food. Freezer shields only its own lane", () => {
  const { parcels, idx, cycle, give } = start(1, ["pescado", "hielo", "pan"]);
  const p = parcels[idx(0)],
    q = parcels[idx(2)];
  p.lane = q.lane = 1;
  p.x = 230;
  q.x = 345;
  p.age = 1.03;
  cycle(0.1);
  assert.ok(q.age > 0.016);
  const age = q.age;
  give(4);
  cycle(0.3);
  assert.equal(q.age, age);
});
test("Melting ice speeds a lane and compost pays for aging food", () => {
  const { parcels, idx, cycle, lanes, drop, d } = start(1, [
    "hielo",
    "pan",
    "uva",
  ]);
  const p = parcels[idx(0)];
  p.age = 0.999;
  cycle(0.1);
  assert.ok(lanes[p.lane].wet > 0 && p.age === 0);
  parcels[idx(1)].age = 0.82;
  drop(idx(1), 45, 500);
  assert.equal(d().cash, 2);
});
test("The dock transfers goods. Unprotected fragile goods break instead", () => {
  const { parcels, redirect, select } = start();
  const p = parcels[1];
  redirect(1);
  assert.equal(p.breaks, 1);
  select(662, 950);
  redirect(1);
  assert.equal(p.lane, 2);
  assert.equal(p.breaks, 1);
});
test("Lever stages a matching run for pickup. Equipment cannot issue a grade on its own", () => {
  const { parcels, idx, lanes, cycle, give, c, tick } = start();
  const j = idx(0),
    p = parcels[j];
  p.lane = 0;
  p.x = 359;
  lanes[0].lever = 0;
  cycle(0.05);
  assert.equal(p.packed, 0);
  give(31);
  tick(250);
  assert.equal(c.progress, 0);
});
test("Only round cargo is collected by the automatic arm", () => {
  const { parcels, idx, give, cycle } = start();
  give(8);
  const a = parcels[idx(2)],
    b = parcels[idx(0)];
  a.x = b.x = 440;
  a.lane = 0;
  b.lane = 2;
  cycle(0.07);
  assert.equal(a.packed, 2);
  assert.equal(b.packed, -1);
});
test("Salesman quotes a price, rejects a low offer, then persists the purchase", () => {
  const { select, choose, coin, stall, tick, heard } = start();
  for (let i = 0; i < 10; i++) coin(4, 0, 0);
  select(250, 937);
  tick(120);
  assert.ok(heard.includes("Cuesta veinte monedas"));
  choose(0);
  assert.equal(stall.tools, 0);
  choose(1);
  assert.equal(stall.tools, 4);
  assert.equal(start(1, undefined, false).stall.credit, 20);
});
test("Truck blocks one customer. Three unloads reopen service", () => {
  const { announceTruck, finishTray, d, sale, c } = start();
  announceTruck();
  sale(1, 1);
  assert.equal(c.progress, 0);
  for (let j = 0; j < 3; j++) finishTray(1);
  assert.equal(d().truck, -1);
  sale(1, 1);
  assert.equal(c.progress, 1);
});
test("Food rush gives double pay. A priority delivery restores extra time", () => {
  const { startRush, tickets, d, sale } = start();
  tickets[0].time -= 8;
  startRush();
  sale(0, 0);
  assert.equal(d().cash, 8);
  assert.equal(tickets[0].time, tickets[0].max);
});
test("Combo accelerates both transport and pay. A mistake resets it", () => {
  const { sale, ready, d } = start();
  for (let i = 0; i < 3; i++) sale(i, i);
  ready();
  sale(0, 1);
  sale(0, 0);
  sale(0, 2);
  sale(1, 1);
  sale(1, 1);
  sale(1, 2);
  assert.equal(d().chain, 5);
  assert.ok(d().sale > 9);
  sale(2, 0);
  assert.equal(d().chain, 0);
});
test("The two-minute clock runs even in the shop and between buyers", () => {
  const a = start();
  assert.equal(a.opening, 120);
  const before = a.d().day;
  a.select(350, 945);
  assert.ok(a.d().shop >= 0);
  a.tick(60);
  assert.ok(Math.abs(a.d().day - before + 1) < 1e-8);
  for (let i = 0; i < 3; i++) a.sale(i, i);
  const wave = a.d().wave;
  assert.ok(a.d().waiting > 0);
  a.late(0.01);
  a.tick();
  assert.equal(a.c.win, false);
  assert.equal(a.d().day, 0);
  assert.equal(a.d().wave, wave);
});
test("The bell closes the sale exactly at two minutes, even during a drag", () => {
  const a = start();
  a.late(120);
  a.rot(121);
  a.tick(7199);
  assert.ok(!a.c.over && a.d().day > 0);
  const p = a.parcels[a.idx(0)];
  a.s.down({ x: p.x, y: p.y });
  assert.ok(a.d().hold >= 0);
  a.tick();
  assert.equal(a.c.win, false);
  assert.equal(a.d().day, 0);
  assert.equal(a.d().hold, -1);
  a.s.up({ x: 120, y: 351 });
  assert.equal(a.c.progress, 0);
  assert.equal(a.d().cash, 15, "only the completed rush bonus counted");
});
test("Inspection and festival inherit one budget. A last sale locks in its time", () => {
  for (const level of [1, 5, 10]) {
    const reached = [];
    const a = start(level);
    for (let f = 0; f < 7200 && a.d().phase < 2 && !a.c.over; f++) {
      const before = a.d();
      if (f % 7 === 0) {
        const p = a.s.solve();
        if (p) {
          a.s.down(p);
          a.s.up(p.to || p);
        }
      }
      a.tick();
      const after = a.d();
      assert.ok(Math.abs(before.day - after.day - 1 / 60) < 1e-8);
      if (before.phase !== after.phase) reached.push(after.phase);
    }
    assert.deepEqual(reached, [1, 2]);
    assert.equal(a.c.progress, 18);
    a.late(0.01);
    a.tick();
    assert.equal(a.c.win, false);
    assert.equal(a.c.progress, 18);

    const b = start(level);
    for (let f = 0; f < 7200 && b.c.progress < b.c.goal && !b.c.over; f++) {
      if (f % 7 === 0) {
        const p = b.s.solve();
        if (p) {
          if (b.c.progress + 1 === b.c.goal && p.to?.y === 320) b.late(0.01);
          b.s.down(p);
          b.s.up(p.to || p);
        }
      }
      b.tick();
    }
    assert.equal(b.c.progress, b.c.goal);
    assert.equal(b.d().day, 0.01);
    b.tick(1200);
    assert.equal(b.c.win, true);
    assert.equal(b.d().day, 0.01);
  }
});
test("Repeated purchases can change a later shift with all machines enabled", () => {
  for (const level of [1, 6, 10]) {
    const { stall, give, s, tick, c, d } = start(level);
    give(31);
    for (let i = 0; i < 800 && !c.over; i++) {
      const p = s.solve();
      if (p) {
        s.down(p);
        s.up(p.to || p);
      }
      tick(9);
    }
    assert.equal(c.win, true, JSON.stringify(d()));
    assert.equal(c.progress, c.goal);
    assert.ok(stall.stars[level - 1]);
    const next = start(level, undefined, false);
    assert.equal(next.stall.tools, 31);
    assert.equal(next.c.goal, 36 + stall.stars[level - 1]);
  }
});

test("Ten markets have separate belt shapes, routes and delivery favors", () => {
  const { beltY, beltLane } = mods["./marketRoutes"];
  const shapes = new Set();
  const speeds = new Set();
  const scanners = new Set();
  const favors = new Set();
  for (let level = 1; level <= 10; level++) {
    const {
      parcels,
      lanes,
      idx,
      give,
      crates,
      cycle,
      ready,
      serve,
      d,
      drop,
      select,
      c,
      redirect,
    } = start(level);
    const { route } = d();
    shapes.add(JSON.stringify([route.y, route.slope, route.bow]));
    speeds.add(route.speed.join("/"));
    scanners.add(route.scanners.join("/"));
    favors.add(route.reward);
    for (let x = 107; x <= 707; x += 10) {
      for (let lane = 0; lane < 3; lane++) {
        const y = beltY(route, lane, x);
        assert.equal(beltLane(route, x, y), lane);
        if (lane)
          assert(beltY(route, lane, x) - beltY(route, lane - 1, x) >= 96);
      }
    }
    give(0);
    ready();
    const i = idx(0),
      p = parcels[i],
      lane = route.featured;
    drop(i, 410, beltY(route, lane, 410));
    assert.equal(p.lane, lane);
    assert.equal(p.y, beltY(route, lane, 410));
    const r = crates.findIndex((bin) => bin.label === p.tag);
    lanes[lane].lever = r;
    p.x = route.scanners[lane] - Math.sign(lanes[lane].v);
    cycle(0.033);
    assert.equal(p.packed, r, "scanner crossed at market " + level);
    assert.ok(p.stamp);
    assert.equal(c.progress, 0);
    serve(i, 0);
    assert.equal(c.progress, 1);
    assert.equal(c.wrong, 0);
    assert.ok(d().paidRoute);
    assert.equal(d().notice, route.badge);
    if (!d().dock) select(669, 944);
    p.lane = lane;
    redirect(i);
    assert.equal(p.lane, route.fork[lane]);
    assert.equal(p.y, beltY(route, p.lane, p.x));
  }
  assert.equal(shapes.size, 10);
  assert.equal(speeds.size, 10);
  assert.equal(scanners.size, 10);
  assert.equal(favors.size, 10);
});
