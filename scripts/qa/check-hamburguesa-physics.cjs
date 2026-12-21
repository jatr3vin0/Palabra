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
  "~/lib/voice": { voicePhase: () => "idle" },
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{repel,drop,fall,serve,distance,player,press,
    ladder:above=>{const l=layers[1];l.row=1;l.y=418;foes.length=1;foes[0]={...walker(above?0:26),old:13,phase:.5};return l},
    pursuit:()=>{shield=0;foes.length=1;foes[0]=walker(player.at)},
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
const { kitchenRoutes, kitchenShift, kitchenNeighbor } = (mods[
  "./kitchenRoutes"
] = load("games/kitchenRoutes"));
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

test("twenty kitchen shifts stay connected with distinct walkable layouts", () => {
  const maps = new Set();
  for (const venue of kitchenRoutes)
    for (const shift of [1, 2]) {
      const map = kitchenShift(venue, shift);
      maps.add(JSON.stringify([map.gaps, map.ladders]));
      const seen = new Set([0]);
      const open = [0];
      for (let i = 0; i < open.length; i++)
        for (let d = 0; d < 4; d++) {
          const next = kitchenNeighbor(map, open[i], d);
          if (next < 0 || seen.has(next)) continue;
          seen.add(next);
          open.push(next);
        }
      assert.equal(seen.size, 65, venue.name + " shift " + shift);
      assert.equal(map.pantry[1] % 4, 0, "pantry uses a clear walkway tile");
      assert.notEqual(map.gaps[0], 1);
      assert.notEqual(map.gaps[0], 2);
    }
  assert.equal(maps.size, 20);
});
test("every pantry gates its perk behind a correct ticket", () => {
  for (let level = 1; level <= 10; level++) {
    const { c, f, d } = setup(level);
    const orderCount = level >= 5 ? 4 : 3;
    const [row, col] = d().pantry;
    f.player.at = row * 13 + col;
    const before = c.extraCoins;
    f.press();
    assert(d().stocked && !d().favorPaid && !c.progress);
    assert.equal(c.extraCoins, before);
    f.serve(d().layers[((d().requested + 1) % 3) * orderCount]);
    assert(d().stocked && !d().favorPaid && !c.progress);
    f.serve(d().layers[d().requested * orderCount]);
    assert(d().favorPaid && !d().stocked && c.progress === 1);
    assert.equal(
      c.extraCoins,
      before + (kitchenRoutes[level - 1].favor.coins ?? 0),
    );
    f.press();
    assert(!d().stocked);
  }
});

test("a closing pursuer warns before a grab and can still damage an idle cook", () => {
  const { c, f, d, tick } = setup(6);
  f.pursuit();
  tick(19);
  assert.equal(c.lives, 3);
  assert(d().foes[0].windup > 0 && d().foes[0].windup < 0.46);
  f.player.at = f.player.old = 12;
  tick(4);
  assert.equal(d().foes[0].windup, 0);
  assert.equal(c.lives, 3);
  f.pursuit();
  tick(32);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(c.progress, 0);
});
