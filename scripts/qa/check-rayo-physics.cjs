// Seed isolated citadel states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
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
    `fixture:{pos,current,shots,lanes,boost:()=>{rank=2},cease:()=>{gun=300},foes,bolts,medals,pulse,hurt,aim,vulnerable,destroy,
  tag:()=>signal.target,
  swap:()=>signal=c.round(2),
  fatal:()=>{rank=2;immune=0;hull=1;hurt()},
  clear:()=>{immune=300;wave=300;gun=300},
  set:(a,b)=>{x=tx=a;y=ty=b},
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
const { terrainIndex } = (mods["./citadelTerrain"] = load("games/citadelTerrain"));
const { siege } = load("games/citadel");
assert.equal(new Set(Array.from({ length: 10 }, (_, i) => terrainIndex(i + 1))).size, 10);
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
  const s = siege(c, radio),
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
test("turret armor survives a bomb before the order and on a mismatched call", () => {
  const { f, tick, d } = setup();
  f.cease();
  tick(40);
  const a = f.foes[0];
  assert(a.ground && !f.vulnerable(a));
  f.pulse();
  assert.equal(a.hp, 6);
  tick(75);
  assert(f.vulnerable(a));
  const w = a.tag;
  f.swap();
  assert(!f.vulnerable(a));
  f.pulse();
  assert.equal(a.hp, 6);
  assert.equal(a.tag, w);
});
test("medals retain the destroyed turret's picture and double points on the matching call", () => {
  for (const match of [false, true]) {
    const { f, tick, d } = setup();
    f.cease();
    tick(63);
    const a = f.foes[0];
    f.destroy(a);
    const medal = f.medals[0];
    assert.equal(medal.tag, f.tag());
    if (!match) f.swap();
    f.set(medal.x, medal.y);
    tick(1);
    assert.equal(d().points, match ? 200 : 100);
  }
});
test("a bomb cancels incoming fire and damages only unlocked targets", () => {
  const { f, tick, d } = setup();
  f.cease();
  tick(62);
  f.aim(270, 350, 0);
  assert(d().bolts);
  f.pulse();
  assert.equal(d().bolts, 0);
  assert.equal(f.foes[0].hp, 2);
});
test("recovery stays on screen after a high death and restores partial or full power", () => {
  for (const full of [false, true]) {
    const { f, tick, d, c, heard } = setup();
    f.cease();
    tick(63);
    f.set(137, 433);
    f.fatal();
    assert.equal(c.lives, 2);
    assert.equal(d().rank, 0);
    assert(heard.includes(f.tag().es));
    const m = f.medals[0];
    assert(m.y >= 235);
    f.clear();
    f.set(550, 785);
    tick(full ? 146 : 85);
    f.set(m.x, m.y);
    tick(1);
    assert.equal(d().rank, full ? 2 : 1);
  }
});
test("missing the cargo deadline keeps orders active without spawning the fortress", () => {
  const { f, tick, d, c } = setup();
  f.clear();
  tick(2100);
  assert(!c.progress && !d().warning && d().arrival > d().t);
  assert(!c.over);
});
test("the Spanish warning precedes two curtains of fire and a collectible bomb", () => {
  const { c, f, tick, d, heard } = setup();
  c.progress = c.goal;
  f.clear();
  tick(1510);
  assert(heard.includes(T.bombAlert) && !d().storm);
  const b = f.medals.find((a) => a.kind === 1);
  assert(b);
  f.set(b.x, 550);
  tick(111);
  assert.equal(d().charges, 3);
  assert.equal(d().storm, 1);
  assert(d().bolts >= 10);
  f.cease();
  tick(40);
  assert.equal(d().storm, 2);
  assert(d().bolts >= 20);
});
test("hundred mixed flights finish all orders and the fortress", () => {
  for (let l = 1; l <= 10; l++)
    for (let k = 0; k < 10; k++) {
      const { c, s, tick, d, f } = setup(l);
      let n = 0,
        sides = 0;
      c.round = () => {
        const options = [
          { es: "sal", id: 1 },
          { es: "mar", id: 2 },
        ];
        return {
          target: options[((++n * 13 + k) % 7) % 2],
          options,
          mode: "w2e",
        };
      };
      c.speed = 0.55 + k * 0.05;
      for (let j = 0; j < 4800 && !c.over; j++) {
        s.solve();
        tick(3);
        const a = d();
        if (a.t >= a.arrival && (a.hp[0] || a.hp[1])) {
          const i =
            a.hp[0] && a.hp[1] ? ((n * 13 + k) % 7) % 2 : a.hp[0] ? 0 : 1;
          assert.equal(f.tag().id, i + 1);
          sides |= 1 << i;
        }
      }
      assert(
        sides === 3 && c.win && c.progress === c.goal && !c.wrong,
        JSON.stringify([l, k, c.progress, c.wrong, d().hp]),
      );
    }
});
test("recovery retains its own call after a new order", () => {
  const { f, d, tick } = setup();
  f.cease();
  tick(63);
  f.set(120, 433);
  f.fatal();
  const a = f.medals[0];
  const target = f.tag();
  f.swap();
  assert.notEqual(target.id, f.tag().id);
  assert.equal(a.rescue.target, target);
  f.clear();
  f.set(580, 780);
  tick(146);
  f.set(a.x, a.y);
  tick(1);
  assert.equal(d().rank, 2);
});
test("a weapon switch does not rewrite a flying bolt", () => {
  for (const laser of [true, false]) {
    const { f, s, tick } = setup();
    f.boost();
    if (laser) s.act();
    tick(1);
    const shot = f.shots.find((a) => !a.vx);
    assert.equal(shot.laser, laser);
    f.shots.splice(0, f.shots.length, shot);
    s.act();
    f.cease();
    const foe = {
      x: shot.x,
      y: shot.y - 16,
      hp: 4,
      ground: false,
      vx: 0,
      delay: 10,
    };
    f.foes.push(foe);
    tick(1);
    assert.equal(foe.hp, laser ? 2 : 3);
  }
});
test("both moving openings stay aligned with the barrage until a bomb clears them", () => {
  for (let n = 1; n <= 10; n++) {
    const { f, d, c, tick } = setup(n);
    f.clear();
    c.progress = c.goal;
    while (d().storm < 2 && d().t < 35) tick(1);
    assert.equal(d().storm, 2);
    assert.notEqual(f.lanes[0].x, f.lanes[1].x);
    for (const lane of f.lanes) {
      const row = f.bolts.filter((b) => Math.abs(b.y - lane.y) < 0.01);
      assert.equal(row.length, 10);
      assert(row.every((b) => Math.abs(b.x - lane.x) >= 108));
    }
    f.pulse();
    assert.equal(d().lastClear, 20);
    assert.equal(d().bolts, 0);
    assert(f.lanes.every((a) => a.y > 900));
  }
});
test("at high altitude the selected roof releases a guardian that intercepts a bolt", () => {
  for (const silent of [false, true]) {
    for (let level = 1; level <= 10; level++) {
      const { c, f, d, tick } = setup(level);
      c.say = (word, done) => {
        if (!silent) done?.();
      };
      c.progress = c.goal;
      f.set(360, 433);
      tick(545);
      const roof = [T.fairyShop, T.fairyHome, T.fairyWorks].indexOf(d().site);
      assert(roof >= 0);
      f.set(120 + 240 * roof, 433);
      tick(96);
      assert.equal(d().siteHit, -1);
      for (let i = 0; i < 220 && d().fairy <= 0; i++) tick(1);
      assert.equal(d().siteHit, roof);
      assert(d().fairy > 0);
      const start = d().fairy;
      f.aim(d().x, d().y - 70, 0);
      tick(1);
      assert(d().deflect > 0 && d().fairy < start - 1);
      assert.equal(c.wrong, 0);
    }
  }
});
function fireAt(f, x, y) {
  f.shots.push({ x, y: y + 16, vx: 0, vy: -960, laser: false, power: 0 });
}
test("a locked turret deflects a center hit and tracks the pilot on either side", () => {
  const { f, tick } = setup();
  f.cease();
  tick(65);
  const a = f.foes[0];
  f.swap();
  f.set(80, 650);
  a.delay = 0;
  fireAt(f, a.x, a.y);
  tick(1);
  assert.equal(a.hp, 6);
  assert(a.recoil > 0);
  assert(f.bolts.at(-1).vx < 0);
  f.set(650, 650);
  a.delay = 0;
  tick(1);
  assert(f.bolts.at(-1).vx > 0);
});
test("only the announced side core admits damage and the center opens last", () => {
  for (let n = 1; n <= 10; n++) {
    const { c, f, tick, d, heard } = setup(n);
    c.progress = c.goal;
    f.clear();
    tick(d().arrival * 60 + 2);
    assert.equal(f.current(), 0);
    const left = d().hp[0],
      right = d().hp[1],
      middle = d().hp[2];
    fireAt(f, f.pos(1), 308);
    fireAt(f, f.pos(2), 308);
    tick(1);
    assert.deepEqual(d().hp, [left, right, middle]);
    for (let j = 0; j < left; j++) fireAt(f, f.pos(0), 308);
    fireAt(f, f.pos(1), 308);
    tick(1);
    assert.equal(d().hp[1], right);
    assert.equal(f.current(), 1);
    assert.equal(heard.at(-1), f.tag().es);
    fireAt(f, f.pos(2), 308);
    tick(1);
    assert.equal(d().hp[2], middle);
    for (let j = 0; j < right; j++) fireAt(f, f.pos(1), 308);
    fireAt(f, f.pos(0) + 157, 308);
    tick(1);
    assert.equal(d().hp[2], middle);
    assert.equal(f.current(), 2);
    fireAt(f, f.pos(2), 308);
    tick(1);
    assert.equal(d().hp[2], middle - 1);
  }
});
test("a matching medal keeps the chain for nine seconds, a normal medal for five", () => {
  for (const match of [false, true]) {
    const { f, tick, d } = setup();
    f.clear();
    tick(62);
    const medal = { tag: f.tag(), x: 360, y: 747, kind: 0, i: 0 };
    if (!match) f.swap();
    f.medals.push({ ...medal });
    tick(1);
    tick(340);
    assert.equal(d().combo, match ? 1 : 0);
    f.medals.push({ ...medal });
    tick(1);
    assert.equal(d().points, match ? 600 : 200);
    tick(550);
    assert.equal(d().combo, 0);
  }
});
test("red and blue loadouts follow the spoken color and rotation tightens at every level", () => {
  let previous = 200;
  for (let n = 1; n <= 10; n++) {
    for (const blue of [false, true]) {
      const { f, d, c, heard, tick } = setup(n);
      f.clear();
      c.round = () => {
        const options = [
          { id: 1, es: "casa" },
          { id: 2, es: "pan" },
        ];
        return { options, target: options[Number(blue)], mode: "w2e" };
      };
      tick(151);
      assert(heard.includes(blue ? T.powerBlue : T.powerRed));
      let steps = 0;
      while (d().match !== blue && steps < 160) {
        tick(1);
        steps++;
      }
      assert(steps < 160);
      if (blue) {
        assert(steps < previous);
        previous = steps;
      }
      if (!blue) while (!d().match && d().word) tick(1);
      assert(d().word);
      f.set(d().cx, d().cy);
      tick(1);
      assert.equal(c.progress, 1);
      assert.equal(d().beam, blue);
      assert.equal(d().rank, 2);
    }
  }
});
