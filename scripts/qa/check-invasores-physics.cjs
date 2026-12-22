// Seed isolated outpost states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./outpost": {},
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
    `fixture:{fleet,cover,X,Y,pauses,shoot,fireBack,
  bonus:(n,a)=>{clock=5;shots=n;bounty=a;bolt={x:a,y:207};},
  strike:(a)=>{bolt={x:X(a),y:Y(a)+5}},
  last:()=>{fleet.splice(1);},
  danger:()=>{drop=389;},
  countershot:(origin,y,type)=>{
    x=aim=360;
    call.options=[call.options[1],call.target,call.options[2]];
    for(const b of cover)b.live=false;
    rain.push({origin,y,type,x:shotX({origin,type},y)});
  },
  handoff:()=>{wave=2;fleet.length=0;wait=0.001;fire=0.001;},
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
const { outpost } = load("games/outpost");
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
      return {
        target,
        options: [target, words[count % 4], words[(count + 1) % 4]],
        mode: "w2p",
      };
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
  const s = outpost(c, radio),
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
test("seventh matching shot pays the jackpot and resets the cycle", () => {
  for (const [n, x, value] of [
    [6, 66, 1600],
    [7, 66, 2500],
    [8, 66, 1100],
    [7, 212, 275],
    [14, 66, 2500],
  ]) {
    const { f, tick, d } = setup();
    f.bonus(n, x);
    tick(1);
    assert.equal(d().payout, value);
    assert.equal(d().perfect, Number(value === 2500));
  }
});
test("captain stalls its column for two beats including descent", () => {
  const { f, tick, d } = setup();
  const a = f.fleet.find((v) => v.col === 0 && v.row === 2);
  f.strike(a);
  tick(1);
  const b = f.fleet[0],
    x = f.X(b),
    y = f.Y(b);
  assert.equal(f.pauses[0], 2);
  f.danger();
  for (let i = 0; i < 70 && d().beat < 1; i++) tick(1);
  assert.equal(f.pauses[0], 1);
  assert.equal(f.X(b), x);
  assert.equal(f.Y(b), y);
  for (let i = 0; i < 70 && d().beat < 2; i++) tick(1);
  assert.equal(f.pauses[0], 0);
  tick(14);
  assert.notEqual(f.X(b), x);
});
test("wrong parking costs one life until leaving and preserves the word", () => {
  const { d, s, tick, c } = setup();
  const w = d().word;
  tick(280);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  tick(195);
  assert.equal(c.wrong, 1);
  assert.equal(d().word, w);
  s.down({ x: 133, y: 802 });
  s.up();
  tick(207);
  assert.equal(c.progress, 1);
  assert.equal(d().repairs, 1);
});
test("a repair requires three uninterrupted seconds", () => {
  const { s, tick, d } = setup();
  s.down({ x: 133, y: 810 });
  s.up();
  tick(236);
  assert(!d().repairs);
  assert(d().hover > 2.5);
  s.down({ x: 40, y: 824 });
  s.up();
  tick(30);
  assert.equal(d().hover, 0);
  s.down({ x: 133, y: 810 });
  s.up();
  tick(194);
  assert.equal(d().repairs, 1);
});
test("last survivor waits for outstanding repair orders", () => {
  const { f, d, tick } = setup();
  f.last();
  f.strike(f.fleet[0]);
  tick(1);
  assert.equal(d().live, 1);
});
test("a marked kill near the danger line buys one row only", () => {
  const { f, d, tick } = setup();
  f.danger();
  f.strike(f.fleet[0]);
  tick(1);
  assert(d().repelled);
  assert.equal(d().drop, 380);
  f.danger();
  f.strike(f.fleet[2]);
  tick(1);
  assert.equal(d().drop, 389);
});
test("hundred mixed patrols repair bunkers and clear both fleets", () => {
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
          return { options, target: options[(k + 13 * ++n) % 3], mode: "w2p" };
        };
        for (let i = 0; i < 5800 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().wave,
            d().target,
            d().live,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});

test("final wave hands off once with a countershot due in the same frame", () => {
  for (let level = 1; level <= 10; level++) {
    for (const speed of [0.4, 0.6, 0.8, 1, 1.44]) {
      const { c, f, tick, d } = setup(level);
      let guardians = 0;
      c.speed = speed;
      // The expedition takes over without closing the session.
      c.finish = (won) => {
        assert.equal(won, true);
        guardians++;
      };
      f.handoff();
      tick(8);
      assert.equal(guardians, 1);
      assert.equal(d().live, 0);
      assert.equal(c.lives, 3);
      assert.equal(c.wrong, 0);
    }
  }
});

test("the horizontal dodge leaves the snake shot's landing lane without grading the word", () => {
  const parked = setup(10);
  parked.f.countershot(388, 750, 1);
  parked.tick(45);
  assert.equal(parked.c.lives, 2);
  assert.equal(parked.c.wrong, 0);
  const pilot = setup(10);
  pilot.f.countershot(388, 750, 1);
  pilot.s.solve();
  pilot.tick(8);
  assert(pilot.d().x < 320);
  for (let i = 1; i < 6; i++) {
    pilot.s.solve();
    pilot.tick(8);
  }
  assert.equal(pilot.c.lives, 3);
  assert.equal(pilot.c.wrong, 0);
});

test("ten sectors bring distinct paired fleets, cover, and rewards", () => {
  const first = new Set(), second = new Set(), bunkers = new Set();
  for (let level = 1; level <= 10; level++) {
    const { c, f, s, tick, d } = setup(level);
    first.add(d().formation.join(","));
    bunkers.add(f.cover.map(({ x, y }) => x + ":" + y).join(","));
    s.down({ x: 133, y: 810 });
    s.up();
    tick(270);
    assert.equal(c.progress, 1);
    assert(d().perk > 0, d().sector + " pays a timely defense");
    if (level === 1 || level === 10) assert(d().shield > 10);
    if (level === 3) assert(d().pace < 40);
    if (level === 8) assert.equal(d().pace, 0);
    if (level === 9) assert(d().bounty > 0);
    for (let i = 0; i < 3200 && !c.over && d().wave === 1; i++) {
      s.solve();
      tick(3);
    }
    assert.equal(d().wave, 2);
    second.add(d().formation.join(","));
  }
  assert.equal(first.size, 10);
  assert.equal(second.size, 10);
  assert.equal(bunkers.size, 10);
});

test("late ninth-sector repair orders leave room to counterattack the fleet", () => {
  for (const profile of [34, 88, 108, 125, 134, 143, 152]) {
    const { c, s, tick, d } = setup(9);
    let seed = profile + 777;
    c.speed = .8 + (profile % 9) * .035;
    c.round = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const options = [{ es: "sol", id: 1 }, { es: "mar", id: 2 }, { es: "pan", id: 3 }];
      return { options, target: options[seed % 3], mode: "w2p" };
    };
    for (let i = 0; i < 4000 && !c.over; i++) {
      s.solve();
      tick(4 + profile % 3);
    }
    assert(c.win && c.progress === c.goal && !c.wrong, JSON.stringify({ profile, stage:d() }));
  }
});
