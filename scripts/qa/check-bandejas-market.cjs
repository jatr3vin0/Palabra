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
        "fixture:()=>({stall,parcels,lanes,crates,tickets,pack,liftFromBin,select:control,choose,cycle,serve,exchange,deal,startRush,announceTruck,finishTray,redirect,drop,agrees,coin,pose,speakOrder,give:n=>{stall.tools=n},rot:v=>{freeze=v},late:v=>{day=v},expired:()=>{phase=2;festival=.01}}),dbg:()=>({",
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
    f = s.fixture();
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
  return { s, c, d, tick, ready, idx, sale, heard, answers, ...f };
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
test("Serving rotten goods loses a life without a vocabulary miss", () => {
  const { parcels, idx, sale, c } = start();
  parcels[idx(0)].age = 1.1;
  sale(0, 0);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  sale(0, 0);
  assert.equal(c.progress, 1);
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
test("Day and festival deadlines can independently lose the mission", () => {
  let a = start();
  a.late(0.01);
  a.tick(2);
  assert.equal(a.c.win, false);
  a = start();
  a.expired();
  a.tick(2);
  assert.equal(a.c.win, false);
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
