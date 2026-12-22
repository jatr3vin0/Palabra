// Seed isolated cascade states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onBoardInterrupt: () => noop },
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
    `fixture:{ball,project,collide,pieces,breakPiece,make,act,shoot,
  reset:()=>{blocked=false;first=-1;boost=wild=false;},
  init:(n)=>{stage=n;make()},
  lock:()=>clock=2.3,
  pick:(v)=>{chosen=verb=v},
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
const { cascade } = load("games/cascade");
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
    goal: level < 3 ? 2 : 4,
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
  const s = cascade(c, radio),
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
test("wrong tower keeps the call, stones and walls intact until a new shot", () => {
  const { f, c, d } = setup();
  const w = d().word;
  const a = f.pieces.find((p) => p.col === 1),
    b = f.pieces[0];
  f.collide(a);
  f.collide(b);
  assert.equal(c.lives, 2);
  assert.equal(c.progress, 0);
  assert(a.hp && b.hp);
  assert.equal(d().word, w);
  f.reset();
  f.collide(b);
  assert.equal(c.progress, 1);
  assert.equal(d().refunds, 1);
});
test("a rotating lock blocks even a precise hit", () => {
  const { f, c, d } = setup();
  f.lock();
  f.collide(f.pieces.find((p) => p.kind === "gem"));
  assert(!c.wrong && !c.progress && d().blocked);
});
test("a clean crystal awards a golden stone and a star", () => {
  const { f, d } = setup();
  f.collide(f.pieces.find((p) => p.kind === "gem"));
  assert(d().gold && d().medal & 4);
});
test("the announced material must break, a glancing shot cannot earn it", () => {
  const { f, d, heard, tick } = setup(2);
  f.init(3);
  tick(240);
  assert(heard.includes(T.stoneH));
  assert.equal(d().goalKind, 2);
  f.pick(1);
  const a = f.pieces.find((p) => p.kind === "stone" && p.col === 2);
  f.collide(a);
  assert.equal(a.hp, 1);
  assert(!(d().medal & 1));
  f.pick(0);
  f.collide(a);
  assert(d().medal & 1);
});
test("the featured explosive needs activation for the verb star", () => {
  for (const active of [false, true]) {
    const { f, d } = setup(3);
    f.pick(2);
    f.shoot({ x: 80, y: 829 });
    if (active) f.act();
    f.collide(f.pieces[0]);
    assert.equal(!!(d().medal & 2), active);
  }
});
test("three different banner arcs grant a timed preview and it expires", () => {
  const hit = new Set();
  for (let x = 22; x < 151 && hit.size < 3; x += 7)
    for (let y = 723; y < 880 && hit.size < 3; y += 7) {
      const { f, tick, d } = setup();
      f.shoot({ x, y });
      tick(102);
      if (d().sign >= 0) {
        hit.add(d().sign);
        assert(d().reveal > 0);
        for (let j = 0; j < 240 && (d().cool || d().orb || d().clear); j++)
          tick(1);
        assert(!d().orb && !d().cool && !d().clear);
        const remaining = d().reveal;
        tick(60);
        assert(Math.abs(d().reveal - (remaining - 1)) < 1e-6);
        tick(Math.ceil((remaining - 1) * 60) + 1);
        assert(d().reveal <= 0);
      }
    }
  assert.equal(hit.size, 3);
});
test("hundred mixed tower routes clear the order and all five layouts", () => {
  const failures = [];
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
        return { options, target: options[(k >> (n++ % 4)) & 1], mode: "w2p" };
      };
      let stalls = 0;
      for (let i = 0; i < 2600 && !c.over; i++) {
        s.solve();
        tick(4);
        const a = d();
        if (!a.orb && !a.cool && !a.clear) {
          if (++stalls > 25) break;
        } else stalls = 0;
      }
      if (!c.win || c.wrong || c.progress !== c.goal)
        failures.push([
          l,
          k,
          c.progress,
          c.wrong,
          d().stage,
          d().target,
          d().stock,
        ]);
    }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
test("physical shard impacts topple adjacent towers and multiply the settled score", () => {
  const paths = [
    [94, 715, 4],
    [22, 715, 4],
    [82, 715, 4],
    [112, 715, 4],
    [22, 715, 4],
    [106, 871, 12],
    [106, 715, 4],
    [22, 715, 12],
    [64, 739, 4],
    [106, 853, 8],
  ];
  paths.forEach(([x, y, delay], i) => {
    const { d, f, c, tick, heard } = setup(i + 1);
    f.pick(d().goalVerb);
    f.shoot({ x, y });
    if (d().goalVerb) {
      tick(delay);
      f.act();
    }
    let travel = false;
    for (let j = 0; j < 195 && d().impactScore === 0; j++) {
      tick(1);
      if (d().shards.some((s) => Math.abs(s.x - (357 + 130 * s.source)) > 45))
        travel = true;
    }
    const a = d();
    assert(travel && a.multiplier >= 2, "cascade " + (i + 1));
    assert.equal(a.impactScore, a.shotScore * a.multiplier);
    assert.equal(heard.filter((w) => w === T.chainH).length, a.multiplier - 1);
    assert.equal(c.progress, 1);
    assert(!c.wrong);
  });
});
test("one aimed launch can earn all three opening stars at every level", () => {
  const paths = [
    [112, 805, 4],
    [22, 775, 4],
    [88, 781, 4],
    [100, 835, 4],
    [22, 739, 4],
    [22, 817, 8],
    [112, 817, 4],
    [76, 757, 12],
    [34, 787, 4],
    [46, 871, 12],
  ];
  paths.forEach(([x, y, delay], i) => {
    const { s, d, c, tick } = setup(i + 1);
    const button = { x: 90 + 180 * d().goalVerb, y: 936 };
    s.down(button);
    s.up(button);
    s.down({ x: 163, y: 727 });
    s.up({ x, y });
    if (d().goalVerb) {
      tick(delay);
      s.act();
    }
    for (let frame = 0; frame < 204 && !d().impactScore; frame++) tick(1);
    assert.equal(d().medal, 7, "stars " + (i + 1));
    assert.equal(c.progress, 1);
    assert(!c.wrong);
  });
});
test("a golden stone carries between layouts and the next shot consumes it", () => {
  const { s, d, f } = setup();
  f.collide(f.pieces.find((p) => p.kind === "gem"));
  assert(d().gold);
  f.init(2);
  assert(d().gold);
  f.shoot({ x: 70, y: 830 });
  assert(d().wild && !d().gold);
  s.down({ x: 630, y: 927 });
  assert(d().verb === 3 && d().split.length === 2);
});
test("unanswered towers remain intact when debris comes from the free column", () => {
  const { f, d, tick, c } = setup();
  const word = d().word;
  const pending = f.pieces.filter((a) => a.col !== 2);
  const health = pending.map((p) => p.hp);
  f.breakPiece(f.pieces.find((a) => a.col === 2 && a.kind === "gem"));
  tick(90);
  assert.deepEqual(
    pending.map((p) => p.hp),
    health,
  );
  assert.equal(d().word, word);
  assert.equal(c.progress + c.wrong, 0);
  assert.equal(d().multiplier, 1);
});
test("the called material pays only when selected first, once per layout", () => {
  for (const correct of [true, false]) {
    const { f, d, c } = setup();
    const wood = f.pieces.find((p) => p.kind === "wood" && p.col === 2);
    const glass = f.pieces.find((p) => p.kind === "cap" && p.col === 2);
    f.pick(1);
    f.collide(correct ? wood : glass);
    f.collide(correct ? glass : wood);
    assert.equal(c.extraCoins, correct ? 2 : 0);
    assert(d().medal & 1);
    assert(!glass.hp && !wood.hp);
  }
});
test("explosions ignite distant timber, crack nearby stone once and leave distant glass intact", () => {
  const { f } = setup(2);
  f.init(3);
  f.pieces.length = 0;
  const block = (kind, x) => ({
    kind,
    col: 2,
    hp: kind === "stone" ? 2 : 1,
    x,
    y: 730,
    w: 70,
    h: 50,
    vx: 0,
    vy: 0,
  });
  const wood = block("wood", 590),
    stone = block("stone", 536),
    glass = block("cap", 590),
    origin = block("cap", 430);
  f.pieces.push(wood, stone, glass, origin);
  f.pick(2);
  f.collide(origin);
  assert.equal(wood.hp, 0);
  assert.equal(stone.hp, 1);
  assert.equal(glass.hp, 1);
  f.pick(0);
  f.collide(stone);
  assert.equal(stone.hp, 0);
});
test("Spanish wind direction agrees with drift and the preview is step-independent", () => {
  for (const layout of [3, 4, 5]) {
    const { f, d, heard } = setup();
    f.init(layout);
    const right = layout !== 4;
    assert(heard.includes(right ? T.windRightH : T.windLeftH));
    assert.equal(d().wind > 0, right);
    const a = f.ball({ x: 92, y: 840 }),
      b = { ...a },
      still = a.x + a.vx;
    for (let i = 0; i < 155; i++) f.project(a, 1 / 155);
    for (let i = 0; i < 60; i++) f.project(b, 1 / 60);
    assert(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6);
    assert.equal(a.x > still, right);
  }
});

test("all fifty layouts use distinct physical geometry with aligned launch surfaces", () => {
  const field = new Set();
  for (let level = 1; level <= 10; level++) {
    const { d, f } = setup(level);
    for (let stage = 1; stage <= 5; stage++) {
      f.init(stage);
      const { pieces, platforms } = d();
      field.add(JSON.stringify(pieces.map(({ x, y, kind }) => [x, y, kind])));
      for (let col = 0; col < 3; col++) {
        const base = pieces.find(p => p.col === col);
        assert.equal(base.y + base.h / 2, platforms[col]);
      }
    }
  }
  assert.equal(field.size, 50);
});
test("an answered order earns the sector favor and never pays again without a new order", () => {
  for (let level = 1; level <= 10; level++) {
    const { c, d, f } = setup(level);
    const oldStock = d().stock;
    f.collide(f.pieces.find(p => p.col === 0 && p.kind === "wood"));
    assert(d().favor, d().terrace);
    assert.equal(c.progress, 1);
    assert.equal(d().stock, oldStock + (level === 7 ? 3 : 1));
    if (level === 1) assert(d().reveal >= 6);
    if (level === 2 || level === 4 || level === 6) assert(d().stored);
    if (level === 8) assert(d().gold);
    f.collide(f.pieces.find(p => p.col === 2 && p.hp));
    assert.equal(c.progress, 1);
  }
});
