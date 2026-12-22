// Seed isolated field states in the production scene. No live player or save data.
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
  const src = fs
    .readFileSync("src/quest/" + path + ".ts", "utf8")
    .replace(
      "dbg: () => ({",
      `fixture:{setup,reveal,flag,satisfied,stage:n=>{board=n;setup()}},dbg:()=>({`,
    );
  const out = {};
  new Function(
    "exports",
    "require",
    ts.transpileModule(
      src + (path === "games/survey" ? "\nexport {daily}" : ""),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
  )(out, (k) => mods[k]);
  return out;
}
const { T } = (mods["../spoken"] = load("spoken"));
const { surveyRoutes, sectorCell } = (mods["./surveyRoutes"] =
  load("games/surveyRoutes"));
mods["./surveyGrid"] = load("games/surveyGrid");
const { survey, terrain, daily } = load("games/survey");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id, en: es }));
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
    pool: () => words,
    round(n, o) {
      if (o?.from) {
        const target = o.from[0];
        return { target, options: [target], mode: "w2p" };
      }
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
  const s = survey(c, radio),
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
// Independent deduction. Only inspect hidden cells after making a move.
const neighbors = Array.from({ length: 36 }, (_, i) =>
  Array.from({ length: 36 }, (_, j) => j).filter(
    (j) =>
      j !== i &&
      Math.abs((i % 6) - (j % 6)) <= 1 &&
      Math.abs(Math.floor(i / 6) - Math.floor(j / 6)) <= 1,
  ),
);
function prove({ clue, count, first, guide = [] }) {
  const open = new Set([first, ...guide]),
    marked = new Set();
  assert.equal(clue[first], 0);
  while (open.size < 36 - count) {
    const before = open.size + marked.size;
    for (const i of open) {
      const hidden = neighbors[i].filter((j) => !marked.has(j) && !open.has(j));
      const remaining =
        clue[i] - neighbors[i].filter((j) => marked.has(j)).length;
      if (!remaining) for (const j of hidden) open.add(j);
      else if (remaining === hidden.length)
        for (const j of hidden) marked.add(j);
    }
    assert(open.size + marked.size > before, "deduction stalled");
  }
  assert.equal(open.size, 36 - count);
  for (let i = 0; i < 36; i++)
    if (open.has(i)) {
      assert.equal(clue[i], neighbors[i].filter((j) => !open.has(j)).length);
    } else assert.equal(clue[i], -1);
}
test("7560 ordinary boards retain exact counts and solve by visible deductions", () => {
  for (let count = 5; count <= 11; count++)
    for (let first = 0; first < 36; first++)
      for (let seed = 0; seed < 30; seed++) {
        const b = terrain(first, count, seed);
        assert.equal(b.count, count);
        prove({ ...b, first });
      }
});
test("3240 opening fields preserve the safe first click and full mine count", () => {
  for (let count = 5; count <= 7; count++)
    for (let first = 0; first < 36; first++)
      for (let seed = 0; seed < 30; seed++) {
        const b = terrain(first, count, seed, true);
        assert.equal(b.count, count);
        prove({ ...b, first });
      }
});
test("26 distinct solvable daily letter masks", () => {
  const masks = new Set();
  for (const k of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const b = daily(k);
    prove(b);
    masks.add(b.path.join());
  }
  assert.equal(masks.size, 26);
});
test("572 initial and spelling lengths keep a safe start and a complete mine path", () => {
  for (const initial of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    for (let length = 1; length <= 22; length++) {
      const b = daily(initial, length);
      prove(b);
      assert(b.path.length >= length);
      assert.equal(b.path.length, new Set(b.path).size);
      assert(b.path.every((cell, i) => !i || cell > b.path[i - 1]));
      assert(b.path.every((cell) => b.clue[cell] === -1));
    }
});
test("flags, unmarked treasure penalty and one payout", () => {
  const { c, d, f } = setup();
  f.flag(14);
  assert(!d().flags);
  f.reveal(14);
  const a = d().chest,
    t = d().left;
  f.reveal(a);
  assert.equal(d().left, t - 5);
  assert.equal(c.lives, 3);
  f.flag(a);
  f.reveal(a);
  f.reveal(a);
  assert.equal(d().left, t + 10);
  assert.equal(c.extraCoins, 3);
  const b = d().smoke;
  f.flag(b);
  f.flag(b);
  assert(d().maybe.includes(b));
  f.flag(b);
  assert(!d().maybe.includes(b));
});
test("smoke clears, physical bomb resets without grading", () => {
  const { c, d, f, tick } = setup();
  f.reveal(14);
  f.reveal(d().smoke);
  assert.equal(d().mist, 5);
  tick(301);
  assert(d().mist <= 0);
  const a = d(),
    bomb = a.clue.findIndex(
      (v, i) =>
        v < 0 && !a.markers.includes(i) && i !== a.chest && i !== a.smoke,
    );
  assert(bomb >= 0);
  f.reveal(bomb);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  tick(135);
  assert(!d().started);
});
test("beacon choice, retry, protected expansion and time grant", () => {
  const { c, d, f, tick } = setup();
  f.reveal(14);
  tick(90);
  const a = d(),
    bad = a.markers.find((i) => i !== a.target);
  assert(!a.markers.includes(a.chest) && !a.markers.includes(a.smoke));
  f.reveal(bad);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 1);
  assert.equal(d().report.target, a.report.target);
  f.reveal(a.target);
  assert.equal(c.progress, 1);
  assert.equal(d().left, a.left + 18);
  for (const i of neighbors[a.target])
    if (a.clue[i] >= 0) assert.equal(d().visible[i], 1);
});
test("countdown only runs after opening and costs no Spanish credit", () => {
  const { c, d, f, tick } = setup(10);
  tick(6000);
  assert.equal(d().left, 34);
  f.reveal(0);
  tick(2050);
  assert(d().retry);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("100 four-board runs across all levels", () => {
  for (let i = 0; i < 100; i++) {
    const { c, d, f, tick, s } = setup(1 + (i % 10));
    c.goal = c.level < 3 ? 3 : c.level < 5 ? 5 : 6;
    c.speed = [0.6, 0.8, 1][i % 3];
    c.pool = () => [
      { es: String.fromCharCode(65 + (i % 26)) + "a", en: "word", id: 50 },
    ];
    f.reveal(i % 36);
    for (let z = 0; z < 1800 && !c.over; z++) {
      s.solve();
      tick(8);
    }
    assert(
      c.win && c.progress === c.goal && c.lives === 3,
      JSON.stringify(d()),
    );
  }
});
test("chord opens a perimeter and all certain flags bank twenty seconds", () => {
  const { f, d, tick } = setup(3, false);
  f.reveal(14);
  const a = d();
  for (let i = 0; i < 36; i++) if (a.clue[i] < 0) f.flag(i);
  const cell = a.clue.findIndex(
    (v, j) => v > 0 && a.visible[j] && f.satisfied(j),
  );
  assert(cell >= 0);
  f.reveal(cell);
  assert(d().chords === 1 && d().safe > a.safe);
  for (let i = 0; i < 36; i++)
    if (a.clue[i] >= 0 && !d().visible[i]) f.reveal(i);
  assert(d().clear && d().carry === 20);
  tick(125);
  assert.equal(d().left, 54 - 6 + 3 + 20);
});
test("flagging a beacon is reversible, chord never earns a word", () => {
  const { f, d, tick, c } = setup();
  f.reveal(14);
  tick(95);
  const a = d();
  assert(a.report);
  f.flag(a.target);
  assert.equal(d().visible[a.target], 2);
  f.reveal(a.target);
  assert(!d().visible[a.target]);
  f.reveal(a.target, true);
  assert.equal(c.progress, 0);
  assert.equal(d().report, a.report);
  f.reveal(a.target);
  assert.equal(c.progress, 1);
});

test("authored terrain is safe and deductive from 8640 openings", () => {
  assert.equal(new Set(surveyRoutes.map((s) => s.contour)).size, 10);
  const mines = [0, 0, 0],
    available = [0, 0, 0];
  for (const [level, route] of surveyRoutes.entries()) {
    assert.match(route.contour, /^[012]{36}$/);
    for (let field = 0; field < 3; field++) {
      const contour = Uint8Array.from({ length: 36 }, (_, i) =>
        Number(route.contour[sectorCell(i, field)]),
      );
      const count = 5 + field + Math.floor((level + 1) / 3);
      for (let first = 0; first < 36; first++)
        for (let seed = 0; seed < 8; seed++) {
          const map = terrain(
            first,
            count,
            seed * 751 + (level + 1) * 377 + field * 91,
            level === 0,
            contour,
          );
          prove({ ...map, first });
          assert.equal(map.count, count);
          for (let i = 0; i < 36; i++) {
            if (i === first || neighbors[first].includes(i)) continue;
            available[contour[i]]++;
            if (map.clue[i] === -1) mines[contour[i]]++;
          }
        }
    }
  }
  assert(mines[2] / available[2] > mines[0] / available[0] + 0.1);
  console.log(
    "Mine density by contour",
    mines.map((x, i) => (x / available[i]).toFixed(3)).join(", "),
  );
});
test("each relay requires the correct Spanish call and pays once per field", () => {
  for (let level = 1; level <= 10; level++) {
    const { f, d, tick, c } = setup(level);
    f.reveal(d().first);
    tick(95);
    const a = d();
    assert(a.report && a.visible[a.relay] === 1);
    f.reveal(a.relay);
    assert(!c.progress && d().armed && !d().favorPaid);
    const bad = a.markers.find((i) => i !== a.target);
    f.reveal(bad);
    assert(!c.progress && d().armed && !d().favorPaid && c.lives === 2);
    assert.equal(d().report.target, a.report.target);
    f.reveal(a.target);
    assert(c.progress === 1 && d().favorPaid && !d().armed);
    assert.equal(c.extraCoins, surveyRoutes[level - 1].favor.coins ?? 0);
    if (d().ward) {
      const b = d();
      const hazard = b.clue.findIndex(
        (v, i) => v < 0 && !b.visible[i] && i !== b.chest && i !== b.smoke,
      );
      assert(hazard >= 0);
      f.reveal(hazard);
      assert(
        c.lives === 2 &&
          !d().ward &&
          d().visible[hazard] === 2 &&
          c.wrong === 1,
      );
    }
    f.reveal(a.relay);
    assert(!d().armed && c.progress === 1);
  }
});
