// Seed isolated flight states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { effect: noop, powerName: noop, cue: noop, secondsUntil: (c, courseSeconds) => courseSeconds / c.speed },
  "./radio": { timedCue: (c, word, lead) => { if (lead() > 0) c.say(word); } },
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
    `fixture:{live:()=>{immune=heat=0},portY,approach:()=>{distance=END-1;checkpoint=END-SPAN;immune=60;heat=120;nextCell=nextPack=END;},skip:()=>{couriers[0].x=couriers[1].x=-110},enemies,bolts,fire,steer,harm,centre,half,resume,crawl,spawn,rock,goal:END,
  mount:(kind,mark,side,at=540)=>{const e={kind,mark,origin:side*(kind===2?.7:.84),x:at,y:0,hp:2,fire:2,flash:0,phase:0};enemies.push(e);return e},
  order:(r)=>{signal=r;dispatch=120;nextPack=nextCell=END;immune=120;heat=120},
  aim:(a,b)=>{x=tx=a;y=ty=b},
  brake:()=>{brakeX=x;ty=y=centre(distance+x)+brakeLane*Math.min(96,half(distance+x)-44)},
  begin:()=>{dispatch=0;nextPack=nextCell=END;immune=20},
  deliver:i=>{couriers[i].x=x;ty=y=centre(distance+x)+(i?1:-1)*Math.min(113,half(distance+x)-47)},
  gear:n=>{bank=n;equip()}, core:()=>{distance=checkpoint=END;cycle=3;heat=120;signal=c.round(2)},
  bossY,edge:(n)=>centre(distance+n),pulse:()=>{heat=0},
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
mods["./capsuleCanyons"] = load("games/capsuleCanyons");
const { flight } = load("games/capsulas");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id }));
  const c = {
    lives: 3,
    pad: { wide: 1, x: 0, y: 0 },
    score: 30,
    progress: 0,
    goal: 3,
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
  const s = flight(c, radio),
    f = s.fixture;

  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) s.update(1 / 60);
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(name, fn) {
  fn();
  console.log("PASS", name);
}
test("finer control is optional and only follows a correct delivery", () => {
  for (const take of [true, false]) {
    const { f, d, tick, heard, c } = setup();
    f.gear(1);
    f.gear(1);
    f.gear(1);
    f.begin();
    tick(1);
    f.deliver(0);
    tick(1);
    assert.equal(d().velocity, 3);
    assert.equal(c.progress, 1);
    assert(heard.includes(T.slotSlow) && d().slow > 0);
    if (take) {
      f.brake();
      tick(1);
      assert.equal(d().brakes, 1);
      assert.equal(d().velocity, 2);
    } else {
      f.aim(70, 450);
      tick(322);
      assert(d().slow <= 0);
      assert.equal(d().velocity, 3);
    }
  }
  const { f, d, tick, c } = setup();
  f.gear(1);
  f.gear(1);
  f.begin();
  tick(1);
  f.deliver(1);
  tick(1);
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  assert.equal(c.wrong, 1);
  assert(d().slow <= 0);
});
test("ship acceleration, left rim and actual speed trim", () => {
  for (const wide of [1, 3]) {
    const { c, f, d, tick } = setup();
    c.pad.wide = wide;
    c.pad.x = -1;
    tick(30);
    assert.equal(d().x, 42 / wide);
    c.pad.x = 1;
    const before = d().x;
    tick(2);
    const dx = d().x - before;
    f.gear(1);
    f.gear(1);
    f.gear(1);
    const x = d().x;
    tick(2);
    assert(d().x - x > dx * 1.45);
  }
});
test("ceiling and floor missiles track the named installation only at ten levels", () => {
  for (let l = 1; l <= 10; l++)
    for (const side of [-1, 1]) {
      const { c, f, d, tick } = setup(l);
      f.order(c.round());
      f.gear(2);
      const right = f.mount(4, 0, side, 660),
        wrong = f.mount(4, 1, -side, 500);
      f.crawl();
      assert.equal(d().locks, 1);
      for (let j = 0; j < 2; j++) {
        tick(24);
        const m = f.bolts.find((b) => b.wall);
        assert(m && m.lock === right);
        assert(
          Math.abs(
            m.y - f.edge(m.x) - side * 0.84 * f.half(d().distance + m.x),
          ) < 1,
        );
        tick(56);
        if (!j) {
          assert.equal(right.hp, 1);
          f.crawl();
        }
      }
      assert.equal(wrong.hp, 2);
      assert.equal(d().clearedSites, 1);
      assert.equal(c.progress, 0);
    }
});
test("a new spoken order cancels stale locks", () => {
  const { f, c, tick, d } = setup();
  f.order(c.round());
  const e = f.mount(4, 0, 1);
  f.crawl();
  tick(4);
  assert.equal(d().crawlers, 1);
  f.order(c.round());
  tick(1);
  assert(!d().crawlers);
  assert.equal(e.hp, 2);
});
test("ring faces reflect decoy shots and the live mouth can be destroyed", () => {
  const { f, c, tick, d } = setup();
  f.order(c.round());
  const a = f.mount(2, 0, -1),
    b = f.mount(2, 1, 1);
  tick(1);
  f.fire(a.x, a.y, 0, 0);
  f.fire(b.x, b.y, 0, 0);
  tick(1);
  assert.equal(a.hp, 1);
  assert.equal(b.hp, 2);
  assert.equal(d().reflections, 1);
  f.fire(a.x, a.y, 0, 0);
  tick(33);
  assert.equal(a.hp, 0);
  assert(d().rings > 0);
  const hoop = f.bolts.find((b) => b.ring);
  f.fire(hoop.x, hoop.y, 0, 0);
  tick(1);
  assert.equal(d().ringKills, 1);
});
test("recovery restores options and tags the echoed volley", () => {
  const { f, d, tick } = setup();
  f.gear(5);
  f.gear(5);
  f.resume();
  assert(!d().escort);
  f.begin();
  tick(1);
  f.deliver(0);
  tick(1);
  assert.equal(d().escort, 2);
  tick(23);
  assert(f.bolts.some((b) => b.tag && b.echo));
});
test("matching gate remains open and the wrong gate reforms", () => {
  const { f, d, tick } = setup();
  f.core();
  f.fire(502, f.portY(1), 0, 0, false, true);
  tick(1);
  assert(!d().locked && d().reform > 0 && d().rebounds === 1);
  tick(121);
  assert(d().reform <= 0);
  f.fire(502, f.portY(0), 0, 0);
  tick(1);
  assert(!d().locked, "side fire must not choose a lane");
  f.fire(502, f.portY(0), 0, 0, false, true);
  tick(1);
  assert(d().locked);
  assert.equal(d().cracks, 1);
});
test("ten complete flights encounter both installation types", () => {
  for (let level = 1; level <= 10; level++) {
    const { c, d, f, tick, s } = setup(level);
    c.goal = Math.min(10, 5 + 2 * Math.floor((level - 1) / 2));
    const seen = new Set();
    for (let i = 0; i < 1600 && !c.over; i++) {
      s.solve();
      tick(8);
      for (const v of d().sites) if (v.word) seen.add(v.kind);
    }
    assert.deepEqual([...seen].sort(), [2, 4], "level " + level);
    assert(
      c.win && c.progress === c.goal,
      "level " + level + " " + JSON.stringify(d()),
    );
  }
});
test("50 high-speed level ten cargo orders on sharp bends", () => {
  for (let n = 0; n < 50; n++) {
    const { c, s, tick } = setup(10);
    c.goal = 10;
    c.speed = 0.8 * (1 + 0.06 * 9);
    let count = 0;
    const round = c.round.bind(c);
    c.round = () => {
      const a = round();
      if ((n >> (count++ % 6)) & 1) a.options.reverse();
      return a;
    };
    for (let j = 0; j < 1500 && !c.over; j++) {
      s.solve();
      tick(8);
    }
    assert.equal(c.wrong, 0, "cargo order " + n);
    assert(c.win && c.progress === 10, "incomplete order " + n);
  }
});
test("bypassing cargo keeps the core shielded until the actual last pickup", () => {
  for (let i = 1; i <= 10; i++) {
    const { c, d, f, tick, heard } = setup(i);
    c.progress = 1;
    f.approach();
    tick(43);
    assert(d().resupply && d().target === 0);
    const initial = d().signal,
      hp = d().core;
    f.skip();
    tick(1);
    assert(!c.wrong && c.progress === 1);
    tick(131);
    assert.equal(initial, d().signal);
    assert(heard.includes(initial));
    f.fire(502, f.portY(0), 0, 0, false, true);
    f.fire(565, f.bossY(), 0, 0);
    tick(1);
    assert(!d().locked && d().core === hp && !c.over);
    f.deliver(0);
    tick(1);
    assert.equal(c.progress, 2);
    tick(132);
    assert(d().target >= 0 && d().signal !== initial);
    f.deliver(0);
    tick(1);
    assert.equal(c.progress, 3);
    assert(d().resupply);
    tick(112);
    assert(!d().resupply && !d().locked);
    assert.equal(d().target, -1);
    tick(200);
    assert(heard.includes(d().signal));
  }
});
test("post-quota rescue restores options without duplicating grades", () => {
  const { c, d, f, tick } = setup();
  c.goal = 1;
  f.begin();
  tick(1);
  f.deliver(0);
  tick(1);
  const word = d().signal;
  f.gear(5);
  f.resume();
  tick(18);
  assert(d().bonusRescue && d().signal === word);
  f.deliver(0);
  tick(1);
  assert.equal(c.progress, 1);
  assert.equal(d().escort, 1);
  assert(!c.wrong);
});
test("an interrupted approach returns the same word after checkpoint reset", () => {
  const { d, f, tick } = setup();
  f.begin();
  tick(1);
  const word = d().signal;
  f.resume();
  tick(25);
  assert.equal(d().signal, word);
  assert(d().target >= 0);
});
test("110 live arena recoveries from zero to full cargo deficits", () => {
  for (let seed = 0; seed < 110; seed++) {
    const level = 1 + (seed % 10);
    const { c, s, d, tick, f } = setup(level);
    c.goal = Math.min(10, 5 + 2 * Math.floor((level - 1) / 2));
    const remaining = Math.floor(seed / 10) % (c.goal + 1);
    c.progress = c.goal - remaining;
    c.speed = 0.8 * (1 + 0.06 * (level - 1));
    c.pad.wide = seed % 3 === 0 ? 3 : 1;
    const deal = c.round.bind(c);
    let n = seed;
    c.round = () => {
      const r = deal();
      if (n++ % 3 !== 0) r.options.reverse();
      return r;
    };
    f.approach();
    // Remove fixture protection. Retain normal weapon cadence and collision rules.
    f.live();
    for (let k = 0; k < 1300 && !c.over; k++) {
      s.solve();
      tick(7 + ((k + seed) % 3));
      if (d().cracks) assert.equal(c.progress, c.goal);
    }
    assert(
      c.win && c.progress === c.goal && !c.wrong && d().cracks === 1,
      JSON.stringify({
        seed,
        remaining,
        progress: c.progress,
        wrong: c.wrong,
        lives: c.lives,
        info: d(),
      }),
    );
  }
});
