// Seed isolated relay states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./relay": {},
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
    `fixture:{shots,orbs,
    equip:(i,n=5)=>{jet=i;reserve=n;nextMissile=0;stageCode=stage;dropTime=0;attack=8},
    ground:()=>{stage=stageCode=1;y=ty=623;shield=1},
    swapKit:i=>{jet=i},

    wall:v=>{x=tx=v;age=2.08;stage=stageCode=1;jet=1;bits.push({es:"sol"});},
    recover:()=>{dropTime=.52;x=tx=220;y=ty=623},
    wrong:()=>{shield=1;age=4.52;issued=stageCode=0;const w={es:"sol"};call={target:w,options:[w,{es:"mar"}]}},
    intercept:()=>{bits.push({es:"sol"});orbs.push({...contact(0),v:0,power:1})},
    eye:v=>{stage=stageCode=total;flight=1;launchMatch=v;px=646;py=eye()}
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
mods["./relayYards"] = load("games/relayYards");
mods["./wordCards"] = load("games/wordCards");
const { passage } = load("games/relay");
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
  const s = passage(c, radio),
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
test("crush strips equipment and keeps a single recovery crate", () => {
  const { d, c, tick, f } = setup();
  f.wall(380);
  tick(2);
  assert.equal(d().retries, 1);
  assert.equal(d().restore, 1);
  assert.equal(d().jet, -1);
  assert(!d().bits.length && c.lives === 2 && !c.wrong);
  f.recover();
  tick(2);
  assert.equal(d().jet, 1);
});
test("rear lane waits safely while the shutter retracts", () => {
  const { d, c, tick, f } = setup();
  f.wall(152);
  tick(1);
  assert(d().closed && d().sign === T.podWait);
  tick(62);
  assert(!d().closed && d().width > 60 && c.lives === 3);
});
test("same word returns after a bad side without a second debit", () => {
  const { c, f, d, tick } = setup();
  f.wrong();
  tick(1);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  tick(90);
  assert.equal(d().call.target.es, "sol");
});
test("charged release matches the required count", () => {
  const { s, d, tick, f } = setup();
  s.down({ x: 612, y: 930 });
  tick(8);
  s.up();
  assert.equal(d().blasts, 1);
  assert.equal(f.shots.at(-1).power, 17);
});
test("orbiting word eats one projectile", () => {
  const { d, tick, f, c } = setup();
  f.intercept();
  tick(1);
  assert.equal(d().blocks, 1);
  assert.equal(d().bits.length, 0);
  assert(!c.wrong);
});
test("eye stays sealed until a matched launch", () => {
  const { d, tick, f } = setup();
  f.eye(false);
  tick(1);
  assert(d().open <= 0);
  f.eye(true);
  tick(1);
  assert(d().open > 2 && d().chain === 1);
});
test("hundred mixed flights catch every surge and break the core", () => {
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
          options.pop();
          return { options, target: options[(k + 13 * ++n) % 2], mode: "w2p" };
        };
        for (let i = 0; i < 4500 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().stage,
            d().retries,
            d().hp,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});

test("ground rack runs the floor, climbs the vent and restores armor", () => {
  for (const speed of [0.55, 0.65, 0.8, 1]) {
    const { f, d, c, tick } = setup();
    c.speed = speed;
    f.ground();
    f.equip(1);
    tick(1);
    const round = f.shots.find((s) => s.missile);
    tick(Math.round(26 / speed));
    assert(round.y >= 730 && round.y < 780);
    f.swapKit(0);
    assert.equal(round.kit, 1);
    tick(Math.round(80 / speed));
    assert.equal(d().vents, 1);
    assert.equal(d().shield, 3);
    assert(!c.progress && !c.wrong);
    tick(Math.round(50 / speed));
    assert.equal(d().fired, 5);
    assert.equal(d().reserve, 0);
  }
});
test("guided round chases a moving orb, terrain ammo cannot hit it", () => {
  for (const kit of [0, 1]) {
    const { f, d, c, tick } = setup();
    f.equip(kit, 1);
    f.orbs.push({ x: 500, y: 340, v: -155, power: 1 });
    tick(35);
    assert.equal(d().kills, kit === 0 ? 1 : 0);
    assert(!c.progress && !c.wrong);
  }
});
test("boss missiles wait for an open eye", () => {
  const { f, d, tick } = setup();
  f.eye(false);
  f.equip(0, 3);
  tick(20);
  assert.equal(d().reserve, 3);
  const full = d().hp;
  assert.equal(full, 62);
  f.eye(true);
  tick(58);
  assert(d().hp <= full - 5 && d().reserve < 3);
});
