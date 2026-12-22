// Seed isolated frost states in the production scene. No live player or save data.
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
    `fixture:{hero,ice,foes,launch,shots,rolls,roll,edgeX,
  prepare:()=>{blink=1000;foes.length=0;},
  arena:(r)=>{round=r-1;setup();blink=1000;},
  set:(x,y)=>{hero.x=x;hero.y=y;hero.vx=hero.vy=0;ground=.12},
  vaultX,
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
const { frostBank, frostRoutes } = (mods["./frostRoutes"] = load("games/frostRoutes"));
const { frost } = load("games/frost");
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
    fx: { popup: noop, confetti: noop, burst: noop },
    say: (w, done) => {
      heard.push(w);
      done?.();
    },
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
  const s = frost(c, radio),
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
test("a kick and Jump ride through the gate, then the floor alcove pays once", () => {
  for (let l = 1; l <= 10; l++) {
    const { c, f, d, s, tick, heard } = setup(l);
    const a = f.foes[0];
    f.prepare();
    f.set(197, 843);
    a.x = 213;
    a.snow = a.max;
    f.foes.push(a);
    s.act();
    tick(4);
    s.dir("up");
    tick(18);
    assert(d().riding && d().gate && d().vault > 0 && heard.includes(T.gateF));
    assert.equal(c.extraCoins, 0);
    s.dir("down");
    tick(1);
    assert(!d().riding);
    f.set(f.vaultX(), 843);
    tick(10);
    assert.equal(c.extraCoins, 5);
    assert.equal(d().vault, 0);
  }
});
test("a marked freeze calls out cover, blocks a wide shot and grants a shield", () => {
  const { f, s, tick, d, heard } = setup();
  const a = f.foes.find((a) => a.mark);
  f.prepare();
  a.x = 300;
  a.snow = 2;
  a.thaw = 2;
  f.foes.push(a);
  f.set(260, a.ice.y);
  s.act();
  tick(2);
  assert(heard.includes(T.behindF));
  assert.equal(a.snow, 3);
  f.shots.push({ x: a.x + 54, y: a.ice.y - 36, speed: 0, life: 1 });
  tick(1);
  assert(d().saves === 1 && d().shield && !d().shots.length);
  tick(347);
  assert(a.angry && a.snow < a.max);
});
test("weather predicts a moving jump, hail and reinforcements", () => {
  const { f, tick, heard } = setup();
  f.arena(3);
  const a = f.foes.find((a) => a.max > 3);
  f.prepare();
  f.foes.push(a);
  for (let k = 0; k < 3; k++) {
    a.timer = 1.05;
    tick(5);
    assert(heard.includes([T.windF, T.hailF, T.snowStorm][k]));
    tick(61);
    if (!k) {
      assert(a.lift > 0);
      tick(46);
      assert.equal(a.lift, 0);
    }
    if (k === 1) assert.equal(f.shots.length, 3);
    if (k === 2) assert(f.foes.length > 1);
  }
});
test("three boss burials are required and the thaw window shortens", () => {
  const { f, tick, s } = setup();
  f.arena(5);
  const a = f.foes.find((a) => a.max > 3);
  f.prepare();
  f.foes.push(a);
  for (let k = 0; k < 3; k++) {
    a.snow = 5;
    a.thaw = 1;
    f.set(a.x - 35, a.ice.y);
    s.act();
    tick(2);
    assert(Math.abs(a.thaw - (5 - k * 0.8)) < 0.05);
    tick(13);
    s.act();
    tick(18);
    assert.equal(a.gone, k === 2);
  }
});
test("a cleared room still requires the outstanding delivery", () => {
  const { d, f, tick, c } = setup();
  f.prepare();
  tick(185);
  assert.equal(d().round, 1);
  const b = d().boxes[0];
  f.set(b.x, b.y + 36);
  tick(115);
  assert.equal(c.progress, 1);
  assert.equal(d().round, 2);
});
test("hundred mixed flights of stairs finish cargo and rooms", () => {
  let failures = [];
  for (let l = 1; l <= 10; l++)
    for (let k = 0; k < 10; k++) {
      const { c, s, tick, d } = setup(l);
      let n = 0;
      c.speed = 0.55 + k * 0.05;
      c.round = () => {
        const options = [
          { es: "sol", id: 1 },
          { es: "mar", id: 2 },
        ];
        return {
          options,
          target: options[((k + 13 * ++n) % 7) % 2],
          mode: "w2p",
        };
      };
      for (let i = 0; i < 4100 && !c.over; i++) {
        s.solve();
        tick(4);
      }
      if (!c.win || c.wrong || c.progress !== c.goal)
        failures.push([
          l,
          k,
          c.progress,
          c.wrong,
          d().round,
          Math.round(d().hero.x),
          Math.round(d().hero.y),
          d().foes.length,
        ]);
    }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
test("a marked roll chains three foes, earns escalating coins and drops flight", () => {
  const { f, d, c, tick, heard } = setup();
  const a = f.foes[0];
  f.prepare();
  f.set(80, 843);
  for (let i = 1; i <= 3; i++) f.foes.push({ ...a, x: 176 + 90 * i });
  f.launch({ ...a, x: 176, mark: true });
  tick(34);
  assert.equal(d().chain, 3);
  assert(c.extraCoins >= 6);
  assert(heard.includes(T.snowThree) && heard.includes(T.pigmentGreen));
});
test("the weather waits for a delayed call, with a bounded silent fallback", () => {
  for (const silent of [true, false]) {
    const { f, c, tick } = setup();
    f.arena(3);
    const boss = f.foes.find((a) => a.max > 3);
    f.prepare();
    f.foes.push(boss);
    boss.timer = 1.01;
    let done;
    c.say = (word, cb) => {
      if (word === T.windF) done = cb;
    };
    tick(75);
    assert(done);
    assert(!boss.leap);
    if (!silent) done();
    tick(silent ? 90 : 1);
    assert(boss.leap > 0);
    assert(!boss.forecast);
  }
});
test("final room attack order and wounded hail at every level", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, tick, heard, c } = setup(level);
    f.arena(5);
    const boss = f.foes.find((a) => a.max > 3);
    f.prepare();
    f.foes.push(boss);
    assert.equal(boss.attack, level % 3);
    boss.hp = 2;
    boss.attack = 1;
    boss.timer = 1.01;
    tick(2);
    assert(heard.includes(T.hailF));
    tick(63);
    assert.equal(f.shots.length, level >= 7 ? 5 : 3);
    assert.equal(c.wrong, 0);
  }
});
test("the marked ball pays for every impact, keeps all three drops and calls green once", () => {
  const { f, d, tick, heard } = setup();
  const a = f.foes[0];
  f.prepare();
  f.set(80, 843);
  for (let i = 1; i <= 3; i++) f.foes.push({ ...a, x: 176 + 90 * i });
  f.launch({ ...a, x: 176, mark: true });
  tick(34);
  assert.equal(d().potions.length, 3);
  assert.equal(heard.filter((w) => w === T.pigmentGreen).length, 1);
  assert(d().potions.every((p) => p.kind === 3));
  for (const p of [...d().potions]) {
    f.set(p.x, 843);
    tick(1);
  }
  assert.equal(d().potions.length, 0);
  assert.equal(d().durations[3], 12);
});
test("four potion effects stack, change movement and shots, then expire", () => {
  const { f, s, d, tick } = setup();
  const a = f.foes[0];
  f.prepare();
  f.set(300, 843);
  for (let kind = 0; kind < 4; kind++)
    d().potions.push({ x: 300, y: 810, kind, ttl: 1 });
  tick(1);
  assert.deepEqual(d().durations, [7, 7, 7, 7]);
  s.dir("right");
  tick(9);
  assert(f.hero.vx > 302);
  s.act();
  tick(1);
  assert(d().snow[0].life > 0.9);
  a.x = d().snow[0].x + 12;
  f.foes.push(a);
  tick(1);
  assert.equal(a.snow, 2);
  s.dir("up");
  tick(15);
  const vy = f.hero.vy;
  s.dir("up");
  tick(1);
  assert(f.hero.vy < vy);
  tick(430);
  assert(d().durations.every((v) => v === 0));
});
test("marked edges lead off the shelf and the roll lands below with horizontal speed", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, d } = setup(level);
    for (const shelf of f.ice.slice(1)) {
      const left = shelf.left > 15,
        side = left ? -1 : 1;
      const x = left ? shelf.left : shelf.right;
      assert.equal(Math.abs(f.edgeX(shelf) - x), 36);
      f.prepare();
      f.rolls.length = 0;
      const b = {
        x: x - side * 3,
        y: shelf.y,
        dx: side * 504,
        dy: 0,
        hits: 0,
        life: 3.1,
      };
      f.rolls.push(b);
      const before = d().falls;
      for (let i = 0; i < 142 && d().falls === before; i++) f.roll(1 / 60);
      assert(
        d().falls > before &&
          b.y > shelf.y &&
          b.dy === 0 &&
          Math.abs(b.dx) === 504,
      );
    }
  }
});
test("a freeze cancels a forecast and stale playback cannot release the next attack", () => {
  const { f, s, tick, c } = setup();
  f.arena(3);
  const boss = f.foes.find((a) => a.max > 3);
  f.prepare();
  f.foes.push(boss);
  boss.timer = 1.01;
  const calls = [];
  c.say = (word, fn) => {
    if (word === T.windF) calls.push(fn);
  };
  tick(3);
  assert(boss.forecast);
  f.set(boss.x - 29, boss.ice.y);
  s.act();
  tick(1);
  assert.equal(boss.snow, 1);
  assert(!boss.forecast);
  tick(157);
  assert.equal(calls.length, 2);
  calls[0]();
  assert(!boss.forecast.heard);
  calls[1]();
  assert(boss.forecast.heard);
});
test("after thaw, shots pass the former cover without a second shield", () => {
  const { f, d, tick, c } = setup();
  const a = f.foes.find((a) => a.mark);
  f.prepare();
  f.foes.push(a);
  a.snow = a.max;
  a.thaw = 1.4;
  const hit = () => {
    f.shots.push({ x: a.x + 54, y: a.ice.y - 36, speed: 0, life: 1 });
    tick(1);
  };
  hit();
  assert.equal(d().saves, 1);
  assert(a.covered > 0 && a.thaw > 1.9);
  tick(130);
  assert(a.snow < a.max);
  hit();
  assert.equal(d().saves, 1);
  assert.equal(f.shots.length, 1);
  assert.equal(c.wrong, 0);
});

test("ten distinct shelf families and correct-crate flask rewards", () => {
  const layouts = new Set();
  const rewards = new Set();
  for (const [index, route] of frostRoutes.entries()) {
    layouts.add(JSON.stringify(Array.from({ length: 5 }, (_, room) =>
      Array.from({ length: 4 }, (_, row) => frostBank(route, room + 1, row)))));
    rewards.add(JSON.stringify([route.flask, route.reserve, route.boost]));

    const { c, f, d, tick } = setup(index + 1);
    f.prepare();
    tick(76);
    const { supply, boxes } = d();
    const prize = boxes[supply.options.indexOf(supply.target)];
    f.set(prize.x, prize.y + 36);
    tick(1);
    assert.equal(c.progress, 1);
    assert.equal(c.wrong, 0);
    assert.equal(d().boost, route.boost);
    assert.equal(d().durations[route.flask], route.reserve);
  }
  assert.equal(layouts.size, 10);
  assert.equal(rewards.size, 10);
});
