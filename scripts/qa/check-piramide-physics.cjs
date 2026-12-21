// Seed isolated wave states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": {},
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
    `fixture:{
 place:(i)=>{at=to=i;jump=0;grace=0;shield=0;},count,complete,arrive,cast,reveal,launch,setup,
 silence:()=>{pair=cross=nextBall=nextHunter=Infinity},pair:()=>pair=0,cross:()=>cross=0,spawn:()=>nextHunter=0,star:()=>{balls=2;nextBall=0},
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
mods["./jadeRoutes"] = load("games/jadeRoutes");
const { jade } = load("games/jade");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id }));
  const c = {
    lives: 3,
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
  const s = jade(c, radio),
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
function field(level = 1) {
  const h = setup(level);
  h.f.silence();
  return h;
}
function gold(h) {
  for (const p of h.d().tiles) p.value = p.layers;
  h.f.count();
  h.f.complete();
}
test("gold alone never clears a peak", () => {
  const h = field(6),
    { c, d, f, tick } = h;
  gold(h);
  assert(!d().clear);
  tick(190);
  assert(d().word);
  f.place(d().marks[0]);
  f.arrive();
  assert(!d().left);
  f.cast();
  assert(!d().clear);
  tick(295);
  assert(d().word);
  f.place(d().marks[0]);
  f.cast();
  assert.equal(c.progress, 2);
  assert(d().clear);
  tick(132);
  assert.equal(d().board, 2);
  assert(!d().word && d().left > 0);
});
test("runes cannot bypass the gold route", () => {
  const { f, d, c } = field();
  for (let j = 0; j < 2; j++) {
    f.reveal();
    f.place(d().marks[0]);
    f.cast();
  }
  assert.equal(c.progress, 2);
  assert(!d().clear && d().left);
});
for (const n of [0, 1, 2])
  test("disc count, audio and one payout " + n, () => {
    const h = field(),
      { c, d, f, heard } = h;
    c.progress = 2;
    for (let i = n; i < 2; i++) d().lifts[i].y = 0;
    gold(h);
    f.complete();
    assert.equal(c.extraCoins, 2 + n + (n === 2 ? 4 : 0));
    assert.equal(d().dividend, c.extraCoins);
    assert.equal(heard.at(-1), [T.noneJade, T.oneJade, T.twoJade][n]);
  });
test("toggle, wrong layer and gold phase", () => {
  const { f, d } = field(7);
  const tiles = d().tiles,
    k = tiles.findIndex((x) => x.fragile);
  tiles[k].value = tiles[k].layers;
  f.place(k);
  f.arrive();
  assert.equal(tiles[k].value, 0);
  const i = tiles.findIndex((p) => p.layers === 2 && p.value === 0);
  f.place(i);
  f.arrive();
  assert.equal(tiles[i].value, 1);
  f.arrive();
  assert.equal(tiles[i].value, 0);
  for (const p of tiles) if (p.layers === 2) p.value = 1;
  tiles[i].value = 0;
  f.arrive();
  assert(d().goldPhase);
  f.arrive();
  assert.equal(tiles[i].value, 2);
});
test("hatch, follow one hop, signal the landing, stop when idle", () => {
  const { f, d, tick, s, heard } = field();
  f.spawn();
  tick(210);
  assert.equal(d().chasers, 1);
  const snake = d().enemies[0],
    before = snake.pos;
  s.dir("right");
  tick(2);
  assert(snake.sign && snake.sign === heard.at(-1));
  const dest = snake.dest;
  tick(90);
  assert.equal(snake.pos, dest);
  assert.notEqual(dest, before);
  assert.equal(snake.last, 1);
  tick(60);
  assert.equal(snake.pos, dest);
});
test("lure only the nearby serpent and preserve other threats", () => {
  const { d, s, c, f, tick } = field();
  f.place(3);
  d().enemies.push(
    { pos: 1, dest: 1, step: 0, period: 0.6, ball: false, last: 0 },
    { pos: 2, dest: 2, step: 0, period: 4, ball: true },
  );
  s.dir("left");
  assert(d().ride && d().fallHunter);
  tick(60);
  assert.equal(d().at, 0);
  assert.equal(c.extraCoins, 6);
  assert.equal(d().enemies.length, 1);
  assert(d().enemies[0].ball);
});
for (const good of [true, false])
  test("twin target " + good, () => {
    const { d, f, c, tick, heard } = field();
    const i = good ? d().chosen : 1 - d().chosen;
    f.pair();
    f.place(1 + i);
    tick(100);
    assert(d().preview && !d().enemies.length);
    assert.equal(heard.at(-1), [T.cleanJade, T.dirtyJade][d().chosen]);
    tick(85);
    if (good) {
      assert(d().thaw > 0 && d().enemies[0].ice);
      assert.equal(c.extraCoins, 3);
      tick(60);
      assert(d().enemies[0].ice > 2);
    } else {
      assert.equal(c.lives, 2);
      assert(!c.wrong && !c.extraCoins);
      tick(100);
      assert(d().preview);
      tick(70);
      assert.equal(d().enemies.length, 2);
    }
  });
test("opposite side runs move across the same row", () => {
  const { d, f, tick } = field();
  f.cross();
  tick(63);
  const a = d().enemies[0];
  assert.equal(a.dest - a.pos, a.sidestep);
  assert.equal(d().tiles[a.dest].r, d().tiles[a.pos].r);
  f.cross();
  tick(63);
  const b = d().enemies[1];
  assert.equal(b.dest - b.pos, -a.sidestep);
});
test("spoken star gives shield and points", () => {
  const { d, c, f, tick, heard } = field();
  f.place(0);
  f.star();
  tick(1);
  assert.equal(heard.at(-1), T.starJade);
  assert.equal(c.extraCoins, 2);
  assert(d().shield && !c.progress);
});
const stress = !!process.env.JADE_STRESS;
test(
  stress
    ? "1200 level-adjusted ascents, both rune positions"
    : "100 variable-cadence attempts, both rune positions",
  () => {
    const losses = [];
    for (let seed = 1; seed <= (stress ? 1200 : 100); seed++) {
      let state = seed;
      const random = () =>
        (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
      const level = ((seed - 1) % 10) + 1,
        { c, s, d, tick } = setup(level);
      c.goal = level < 3 ? 3 : level < 5 ? 5 : 6;
      const round = c.round.bind(c);
      c.round = () => {
        const r = round();
        if (random() < 0.5) r.options.reverse();
        return r;
      };
      c.speed = stress ? 0.8 * (1 + 0.06 * (level - 1)) : 0.8;
      for (let i = 0; i < 1900 && !c.over; i++) {
        s.solve();
        tick(7 + Math.floor(random() * 6));
      }
      assert(
        c.over && !c.wrong,
        "stalled seed " + seed + " level " + level + " left " + d().left,
      );
      if (!c.win) losses.push(seed);
      else assert.equal(c.progress, c.goal);
    }
    console.log("losses", JSON.stringify(losses));
    assert.equal(losses.length, 0);
  },
);
test("Every level announces its disc and the landing stays visible before the first serpent jump", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, c, s, d, tick, heard } = field(level);
    f.spawn();
    tick(242);
    assert(heard.includes(d().chosen ? T.escapeRight : T.escapeLeft));
    const e = d().enemies.find((e) => !e.ball);
    assert(e);
    c.speed = 1 + 0.06 * (level - 1);
    s.dir("right");
    tick(1);
    const dest = e.dest;
    assert(e.sign && e.windup > 0 && e.step === 0 && e.pos !== dest);
    tick(23);
    assert.equal(e.step, 0);
    assert.equal(e.dest, dest);
    tick(46);
    assert.equal(e.pos, dest);
    assert.equal(d().hopCount, 1);
    tick(80);
    assert.equal(d().hopCount, 1);
  }
});
test("Rune ice pauses a partial twin warning and both four-second freeze timers", () => {
  const { f, c, d, tick } = field();
  f.pair();
  tick(105);
  assert(d().preview);
  const before = d().pair - d().clock;
  c.power();
  tick(270);
  assert(d().preview && Math.abs(d().pair - d().clock - before) < 0.001);
  f.place(d().chosen + 1);
  tick(153);
  assert(d().thaw > 3 && d().enemies[0].ice > 3);
  const left = d().thaw;
  c.power();
  tick(280);
  assert.equal(d().thaw, left);
  assert(Math.abs(d().enemies[0].ice - left) < 0.02);
});
test("Missed twins return with the original spoken target and no orphan decoy", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, d, c, tick, heard } = field(level);
    f.pair();
    tick(190);
    const name = d().chosen ? T.dirtyJade : T.cleanJade;
    const first = d().enemies.find((e) => e.role === name);
    assert.equal(first.pos, 1 + (d().chosen ^ d().swap));
    for (let i = 0; i < 660 && d().enemies.length; i++) tick(1);
    assert(!d().enemies.length && d().priority);
    tick(340);
    assert.equal(d().enemies.length, 2);
    assert.equal(heard.filter((v) => v === name).length, 2);
    assert.equal(c.wrong, 0);
  }
});
test("160 first rune and direct recovery routes across four speeds", () => {
  let fail = 0;
  for (let l = 1; l <= 10; l++)
    for (let side = 0; side < 2; side++)
      for (let retry = 0; retry < 2; retry++)
        for (const speed of [0.5, 0.8, 1.1, 1.45]) {
          const { s, c, d, tick } = setup(l);
          c.speed = speed;
          c.goal = l < 3 ? 3 : l < 5 ? 5 : 6;
          let k = side;
          const old = c.round.bind(c);
          c.round = () => {
            const r = old();
            if (k) r.options.reverse();
            k ^= 1;
            return r;
          };
          function wait(fn) {
            for (let i = 0; i < 500 && !fn(); i++) tick(3);
          }
          let trap = false;
          for (let i = retry; i >= 0; i--) {
            wait(() => d().word);
            const a = d(),
              dest = a.marks[a.target ^ i];
            const path = [[a.at]],
              seen = new Set([a.at]);
            for (const p of path) {
              if (p.at(-1) === dest) {
                for (const j of p.slice(1)) {
                  s.down(a.tiles[j]);
                  wait(() => !d().jump);
                  if (d().at !== j) {
                    trap = true;
                    break;
                  }
                }
                break;
              }
              for (const j of a.tiles[p.at(-1)].links)
                if (j >= 0 && !seen.has(j)) {
                  seen.add(j);
                  path.push([...p, j]);
                }
            }
            if (trap) break;
            s.act();
          }
          if (
            trap ||
            c.lives !== 3 - retry ||
            c.wrong !== retry ||
            c.progress !== 1
          ) {
            if (++fail <= 6)
              console.log(
                l,
                side,
                retry,
                speed,
                d().clock,
                c.lives,
                c.progress,
                d().at,
              );
          }
        }
  assert.equal(fail, 0);
});

test("Both bottom corners allow an escape and one payment, including an incoming coiled hunter", () => {
  for (let level = 1; level <= 10; level++)
    for (const right of [false, true]) {
      const { d, c, f, tick, s } = field(level);
      const last = d().tiles.at(-1).r;
      const at = right ? d().tiles.length - 1 : d().tiles.length - last - 1;
      const exit = d().tiles[at].links[right ? 0 : 1];
      for (const waiting of [true, false]) {
        f.place(at);
        d().enemies.length = 0;
        const e = {
          pos: exit,
          dest: waiting ? exit : at,
          sign: waiting ? undefined : T.jetDown,
          windup: waiting ? 0 : 0.25,
          step: 0,
          period: 0.31,
          ball: false,
          last: d().moves - (waiting ? 0 : 1),
        };
        d().enemies.push(e);
        s.down(d().tiles[exit]);
        assert(d().vault && e.diving);
        tick(28);
        assert.equal(d().at, exit);
        assert.equal(e.pos, at);
        assert(
          !d().jump &&
            d().grace > 0 &&
            c.lives === 3 &&
            c.extraCoins === 1 &&
            !c.wrong &&
            !c.progress,
        );
      }
    }
});

test("All 24 peaks have distinct connected maps and one or more usable rune shortcuts", () => {
  const all = new Set();
  const links = ["left", "up", "down", "right"];
  for (let level = 1; level <= 10; level++) {
    const { c, s, f, d } = field(level);
    for (let peak = 1; peak <= 2 + Number(level >= 7); peak++) {
      if (peak > 1) f.setup();
      f.silence();
      const { tiles, seams } = d();
      all.add(JSON.stringify(tiles.map((t) => [t.x, t.y, ...t.links])));
      const reachable = new Set([0]);
      for (const i of reachable)
        for (const j of tiles[i].links)
          if (j >= 0) {
            assert.ok(tiles[j].links.includes(i), "one-way cut");
            reachable.add(j);
          }
      assert.equal(reachable.size, tiles.length, level + ":" + peak);
      const sealed = seams.find((x) => x.reopens);
      assert.ok(sealed, level + ":" + peak + " missing shortcut");
      assert.equal(
        new Set(seams.map((s) => s.from + ":" + s.to)).size,
        seams.length,
      );
      f.place(sealed.from);
      s.dir(links[sealed.slot]);
      assert.equal(d().jump + d().fall, 0);
      f.reveal();
      f.place(d().marks[1 - d().target]);
      const before = c.progress;
      f.cast();
      assert.equal(c.progress, before);
      assert.equal(tiles[sealed.from].links[sealed.slot], -1);
      c.lives = 3;
      f.reveal();
      f.place(d().marks[d().target]);
      f.cast();
      assert.equal(c.progress, before + 1);
      assert.equal(tiles[sealed.from].links[sealed.slot], sealed.to);
      assert.equal(tiles[sealed.to].links[sealed.back], sealed.from);
      for (const seam of seams.filter((s) => !s.reopens))
        assert.equal(tiles[seam.to].links[seam.back], -1);
      f.place(sealed.from);
      s.dir(links[sealed.slot]);
      assert.equal(d().to, sealed.to);
      assert(d().jump > 0);
    }
  }
  assert.equal(all.size, 24);
});
test("The first correct rune pays the local perk once per peak", () => {
  const { jadeRoute } = mods["./jadeRoutes"];
  const names = new Set();
  for (let level = 1; level <= 10; level++) {
    const { c, d, f } = field(level);
    const route = jadeRoute(level);
    names.add(route.perk);
    const reward = route.reward;
    d().lifts[0].y = 0;
    f.reveal();
    f.place(d().marks[d().target]);
    f.cast();
    assert.equal(d().freeze, 5.5 + (reward.ice ?? 0));
    assert.equal(d().shield, 1 + (reward.cover ?? 0));
    assert.equal(c.extraCoins, reward.coins ?? 0);
    assert.equal(d().steady, reward.steady ?? 0);
    assert.equal(d().deflect, !!reward.dismissBall);
    assert.equal(!!d().lifts[0].y, !!reward.restoreDisc);
    assert.equal(c.progress, 1);
    const coins = c.extraCoins;
    f.reveal();
    f.place(d().marks[d().target]);
    f.cast();
    assert.equal(c.extraCoins, coins);
    assert.equal(d().freeze, 5.5);
  }
  assert.equal(names.size, 10);
});
