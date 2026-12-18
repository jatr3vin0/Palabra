// Seed isolated kitchen states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./kitchen": {},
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
    `fixture:{repel,drop,fall,serve,distance,player,
    ladder:above=>{const l=layers[1];l.row=1;l.y=418;foes.length=1;foes[0]={...walker(above?0:26),old:13,phase:.5};return l},
    pair:()=>{layers[1].row=1;layers[1].y=418;drop(layers[0])},
    end:()=>{shift=2;call=undefined;for(const l of layers)l.row=5}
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
const { kitchen } = load("games/kitchen");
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
        options: [target, words[count % 4], words[(count + 1) % 4]].slice(0, n),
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
  const s = kitchen(c, radio),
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
test("warning precedes a double ladder crush", () => {
  const { f, c, d } = setup();
  const l = f.ladder(false);
  f.drop(l);
  f.fall(0.2);
  assert(l.warning > 0 && !d().crush);
  f.fall(0.32);
  assert.equal(d().ladderCrush, 1);
  assert.equal(c.extraCoins, 4);
});
test("climber above rides the layer", () => {
  const { f, d } = setup();
  const l = f.ladder(true);
  f.drop(l);
  f.fall(0.51);
  assert.equal(d().ladderCarry, 1);
  assert.equal(d().foes[0].riding, l);
  assert.equal(l.fall, 2);
});
test("a climber escaping before release is safe", () => {
  const { f, d } = setup();
  const l = f.ladder(false);
  f.drop(l);
  d().foes[0].phase = 0;
  f.fall(0.52);
  assert.equal(d().crush, 0);
  assert(!d().carried);
});
test("two complete layers cascade", () => {
  const { f, d } = setup();
  f.pair();
  for (let j = 0; j < 90; j++) f.fall(1 / 60);
  assert(d().combo >= 1);
});
test("a matching order replenishes pepper", () => {
  const { s, d, c, f } = setup();
  s.act();
  assert.equal(d().pepper, 2);
  f.serve(d().layers[d().requested * 3]);
  assert.equal(c.progress, 1);
  assert.equal(d().pepper, 5);
});
test("a short final order reopens service", () => {
  const { d, c, tick, f } = setup();
  f.end();
  tick(1);
  assert(d().refills && !c.over && d().call);
});
test("hundred mixed kitchens complete both shifts", () => {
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
        c.round = (size) => {
          const options = [
            { es: "sol", id: 1 },
            { es: "mar", id: 2 },
            { es: "pan", id: 3 },
          ];
          options.length = size;
          return {
            options,
            target: options[(k + 13 * ++n) % size],
            mode: "w2p",
          };
        };
        for (let i = 0; i < 8000 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().shift,
            d().crush,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
test("a riding player leaves the old floor hitbox", () => {
  const { f, d } = setup();
  const enemy = d().foes[0];
  enemy.at = enemy.old = 0;
  assert.equal(f.distance(enemy), 0);
  f.player.riding = d().layers[1];
  assert(f.distance(enemy) >= 120);
});

test("only correct orders bank emergency pepper", () => {
  const { c, f, d } = setup();
  assert(!f.repel());
  f.serve(d().layers[((d().requested + 1) % 3) * 3]);
  assert.equal(d().reserve, 0);
  f.serve(d().layers[d().requested * 3]);
  assert(f.repel());
  assert(!f.repel());
  assert.equal(c.lives, 3);
});
