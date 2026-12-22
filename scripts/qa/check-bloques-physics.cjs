// Real well physics and scene, fixed clock. Isolate rendering, grading, the guardian and voice playback.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const modules = {
  "./review": {
    stageIndex: (c) => c.level - 1,
    onSurge: (c, f) => (c.super = f),
  },
  "./surge": { recharge: (c) => c.charges++ },
  "./scenery": { setPiece: () => noop },
  "./interrupt": { onBoardInterrupt: () => noop },
  "./coach": { earnedPower: noop },
  "./field": {},
  "./horizons": {},
};
function load(file) {
  let source = fs.readFileSync("src/quest/" + file + ".ts", "utf8");
  if (file === "games/bloques") source = source.replace("    destroy() {", "    testWell: a,\n    destroy() {");
  const js = ts.transpileModule(
    source,
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const out = {};
  new Function("exports", "require", js)(out, (k) => modules[k]);
  return out;
}
const { T } = (modules["../spoken"] = load("spoken"));
const { Well, shapes, depth, empty, numbers } = (modules["./well"] =
  load("games/well"));
modules["./blockRooms"] = load("games/blockRooms");
const { tower } = load("games/bloques");
const words = ["pan", "sal", "elefante", "azul"].map((es, i) => ({
  id: es,
  es,
  cat: ["comida", "comida", "animales", "colores"][i],
}));
function test(msg, fn) {
  fn();
  console.log("PASS", msg);
}
function fixture(k = 2, level = 0) {
  const a = new Well(level, () => 0.3);
  a.take(words);
  a.spawn({ kind: k, word: words[0] });
  return a;
}
function run(level, seed, mode = -1) {
  const random = Math.random;
  let n = seed + level * 417;
  Math.random = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  try {
    let current = 0;
    const c = {
      level,
      goal: 10 + Math.floor((level - 1) / 2) * 2,
      progress: 0,
      lives: 3,
      wrong: 0,
      extraCoins: 0,
      charges: 0,
      fx: { burst: noop, popup: noop, confetti: noop },
      say: noop,
      sfx: noop,
      round() {
        const target = words[current++ % 4],
          alt = words[current % 4];
        return {
          target,
          options: Math.random() < 0.5 ? [target, alt] : [alt, target],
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
        if (--this.lives === 0) this.finish(false);
      },
      finish(win) {
        this.over = true;
        this.win = win;
      },
    };
    const s = tower(c);
    if (mode >= 0) s.down({ x: 90 + 180 * mode, y: 903 });
    let tick = 0;
    while (!c.over && tick++ < 30000) {
      if (tick % 8 === 0) {
        s.solve();
        if (mode === 3) s.down({ x: 345, y: 910 });
      }
      s.update((0.8 * (1 + 0.06 * (level - 1))) / 60);
    }
    const q = s.dbg();
    return {
      level,
      seed,
      mode,
      win: !!c.win,
      wrong: c.wrong,
      lives: c.lives,
      progress: c.progress,
      goal: c.goal,
      rows: q.rows,
      seals: q.seals,
      drops: q.drops,
      tick,
    };
  } finally {
    Math.random = random;
  }
}
if (process.env.TRIALS) {
  for (let level = 1; level <= 10; level++)
    for (let i = 1; i <= Number(process.env.TRIALS); i++)
      console.log(
        JSON.stringify(run(level, i, Number(process.env.MODE ?? -1))),
      );
  process.exit();
}

function workshop(level) {
  const row = { target: words[0], options: [words[0], words[1]] };
  const ctx = {
    level, goal: 20, progress: 0, lives: 3, wrong: 0, extraCoins: 0, charges: 0,
    round: () => row,
    fx: { burst: noop, popup: noop, confetti: noop },
    say: noop,
    sfx: noop,
    answer(ok) { if (ok) this.progress++; else { this.wrong++; this.hurt(); } },
    hurt() { this.lives--; },
  };
  const scene = tower(ctx), well = scene.testWell;
  well.board = Array.from({ length: depth }, empty);
  well.spawn({ kind: 0, word: words[0] });
  well.x = 2;
  const lock = () => scene.down({ x: 650, y: 826 });
  return { scene, ctx, well, lock };
}
test("Native feats award each of the nine workshop seals", () => {
  for (let level = 1; level <= 9; level++) {
    const { scene, ctx, well, lock } = workshop(level);
    if ([2, 4, 6].includes(level)) {
      well.angle = 1;
      well.board[depth - 1] = well.wall([2]);
    }
    if (level === 3) well.board[depth - 1][2] = { kind: 8, age: 0, wall: true, river: true };
    if (level === 4) {
      const row = well.board[depth - 1];
      row[0].treasure = true;
      well.treasureRow = row;
    }
    if (level === 5) well.board[depth - 1][7] = { kind: 8, age: 0, wall: true, ice: true, armor: true };
    if (level === 6) well.incoming = 1;
    if (level === 7) {
      scene.down({ x: 510, y: 826 });
      scene.down({ x: 510, y: 826 });
    }
    if (level === 8) scene.dir("up");
    if (level === 9) {
      scene.down({ x: 90, y: 270 });
      scene.update(1.01);
      well.x = 2;
    }
    lock();
    assert.equal(scene.dbg().seals, 1, "seal on level " + level);
    assert.equal(ctx.progress, 1);
    assert.equal(ctx.wrong, 0);
  }
  const {ctx, scene, well, lock} = workshop(1);
  well.x = 5;
  lock();
  assert(ctx.wrong === 1 && ctx.lives === 2 && ctx.progress === 0);
  assert.equal(scene.dbg().seals, 0, "a wrong Spanish word cannot claim a seal");
});
test("Every seeded final win opened all three seals", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const result = run(10, seed);
    assert(result.win && result.seals === 3 && result.progress === result.goal, JSON.stringify(result));
  }
});

const full = (word = words[0]) =>
  empty().map(() => ({ kind: 1, age: 0, word }));
test("Seven-bag distribution and single nonoverlapping five-cell insertion", () => {
  const a = new Well(0);
  const bag = Array.from({ length: 15 }, () => a.generate(words));
  assert.equal(bag[8].kind, 7);
  assert.equal(bag[8].word.es, "elefante");
  bag.splice(8, 1);
  for (let i = 0; i < 2; i++)
    assert.equal(
      new Set(bag.slice(i * 7, i * 7 + 7).map((s) => s.kind)).size,
      7,
    );
  for (const rotations of shapes)
    for (const cells of rotations)
      assert.equal(new Set(cells.map((p) => p.join())).size, cells.length);
});
test("Pocket delay keeps gravity running and swaps the same word back", () => {
  const a = fixture(),
    p = a.active;
  assert(a.request(1));
  a.tick(0.8, words);
  assert.equal(a.active, p);
  a.tick(0.25, words);
  assert(a.y > 1);
  assert.equal(a.pockets[1], p);
  assert(!a.request(0));
  a.spawn(a.take(words));
  assert(a.request(1));
  a.tick(1.01, words);
  assert.equal(a.active, p);
});
test("Without a tight slot a floor turn is worth zero spin points", () => {
  const a = fixture();
  a.y = depth - 1;
  a.lastTurn = true;
  assert(!a.spin());
  for (const j of [2, 4]) a.board[depth - 2][j] = full()[0];
  assert(a.spin());
  assert(a.lock(0).spin);
  assert(a.calls.includes(T.blSpin));
});
test("Four real long-bar rotations drill masonry", () => {
  const a = fixture(0);
  a.push(a.wall([0]));
  a.y = 4;
  for (let i = 0; i < 4; i++) assert(a.rotate());
  a.y = a.bottom();
  a.lock(0);
  assert(!a.board.flat().some((b) => b?.wall));
  assert(a.calls.includes(T.blFull));
});
test("The square keeps its shape and earns its spin only by a legal tuck", () => {
  const a = fixture(1);
  assert(!a.rotate() && !a.spin());
  a.y = 8;
  a.board[10][3] = full()[0];
  assert(!a.rotate(), "support alone cannot earn the maneuver");
  a.board[7][2] = full()[0];
  a.board[8][2] = full()[0];
  assert(!a.rotate(), "the square cannot cross a solid opening");
  a.board[8][2] = null;
  assert(a.rotate() && a.spin() && a.fits());
  assert.equal(a.x, 2);
  assert.equal(a.angle, 0);
  assert(a.lock(0).spin);
  assert(a.shield && a.calls.includes(T.blShield));
  assert.equal(a.spins, 1 << 1);
  assert.equal(a.board[8][2]?.kind, 1);
});
test("Mirrored spins chip their own flank. Cross spins earn coins", () => {
  for (const [kind, side, layer] of [
    [3, -1, "armor"],
    [4, 1, "armor"],
    [5, 1, "ice"],
    [6, -1, "ice"],
  ]) {
    const a = fixture(kind);
    const shape = shapes[kind][0];
    a.y = depth - 1;
    const target = [],
      opposite = [];
    for (const [dx, dy] of shape) {
      for (const edge of [side, -side]) {
        if (shape.some(([x, y]) => x === dx + edge && y === dy)) continue;
        const row = a.board[a.y + dy],
          col = a.x + dx + edge;
        row[col] ??= { kind: 8, wall: true, age: 0, [layer]: true };
        (edge === side ? target : opposite).push(row[col]);
      }
    }
    a.lastTurn = true;
    assert(a.fits() && a.lock(0).spin);
    assert.equal(target.filter((b) => !b[layer]).length, 1);
    assert(opposite.every((b) => b[layer]));
  }
  const cross = fixture(7);
  cross.y = depth - 2;
  cross.board[cross.y][cross.x - 2] = full()[0];
  cross.board[cross.y][cross.x + 2] = full()[0];
  cross.lastTurn = true;
  assert(cross.lock(0).spin);
  assert.equal(cross.gold, 2);
});
test("Excavation tracks the buried row and awards the treasure once", () => {
  for (const rule of ["tower", "dig"]) {
    const a = fixture(1, 3);
    a.seed(rule, words[0]);
    const column = a.treasureColumn(),
      buried = a.treasureRow;
    assert(column >= 0 && buried[column].treasure);
    a.push(a.wall([0, 1]));
    assert.equal(a.treasureColumn(), column);
    a.dig(1, true);
    assert.equal(a.gold, 0);
    assert.equal(a.treasureColumn(), column);
    if (rule === "dig") {
      a.dig(1, true);
      assert.equal(
        a.gold,
        0,
        "the opening excavation leaves the treasure vein in play",
      );
      assert.equal(a.treasureColumn(), column);
    }
    a.dig(1, true);
    assert.equal(a.gold, 8);
    assert.equal(a.treasureColumn(), -1);
    assert.equal(a.treasureRow, null);
    a.dig(10, true);
    assert.equal(a.gold, 8);
  }
  const a = new Well(3, () => 0.2),
    b = new Well(3, () => 0.8);
  a.seed("tower", words[0]);
  b.seed("tower", words[0]);
  assert(a.treasureColumn() < 4 && b.treasureColumn() >= 4);
});
test("Three different trapped spins activate the persistent multiplier", () => {
  const a = fixture();
  for (const kind of [3, 4, 6]) {
    a.board = Array.from({ length: depth }, empty);
    a.spawn({ kind, word: words[0] });
    a.y = depth - 1;
    for (const [x, y] of shapes[kind][0])
      for (const d of [-1, 1]) {
        if (!shapes[kind][0].some(([dx, dy]) => dx === x + d && dy === y))
          a.board[a.y + y][a.x + x + d] = full()[0];
      }
    a.lastTurn = true;
    assert(a.fits());
    assert(a.lock(0).spin);
  }
  assert(a.master);
  assert(a.calls.includes(T.blMaster));
});
test("Picture socket requires an exact word to excavate two extra rows", () => {
  for (const [word, count] of [
    [words[0], 0],
    [words[1], 2],
  ]) {
    const a = fixture();
    a.push(a.wall([0]));
    a.push(a.wall([1]));
    a.offer(words[0], 2);
    a.socket.row[2] = full(word)[0];
    a.resolve();
    assert.equal(a.board.filter((r) => r.some(Boolean)).length, count);
  }
});
test("Family unlock and exact-word double return against the builder", () => {
  for (const [word, count] of [
    [words[0], 1],
    [words[1], 0],
  ]) {
    const a = fixture();
    a.rule = "duel";
    for (let i = 0; i < 5; i++) a.rival(words[0]);
    assert.equal(a.incoming, 1);
    assert(a.calls.includes("pan"));
    a.push(full(word));
    a.resolve();
    assert.equal(a.counter, count);
    assert.equal(a.sent, 1 + count * 2);
    assert(!a.board.flat().some((b) => b?.lock));
    assert(a.shield);
  }
});
test("Animal attack, color flood and danger slow motion", () => {
  const a = fixture();
  a.push(a.wall([1]));
  a.push(full(words[2]));
  a.resolve();
  assert.equal(a.sent, 3);
  a.board[depth - 1][1] = full()[0];
  a.board[depth - 1][2] = null;
  a.push(full(words[3]));
  a.resolve();
  assert.equal(a.board[depth - 1][1].word, words[3]);
  a.board[3][1] = full()[0];
  a.y = a.bottom();
  a.lock(0);
  assert(a.spent && !a.rescue && a.slow === 9);
  assert(a.calls.includes(T.blCaution));
});
test("Four rows reveal the shadow, ignite on repeat, close holds and pay rain on a later clear", () => {
  const a = fixture();
  for (let i = 0; i < 4; i++) a.push(full());
  a.resolve();
  assert(a.reveals.has(a.queue[4]));
  assert(a.calls.includes(T.blPerfect));
  assert(a.slow >= 5 && a.coins.flat().some(Boolean));
  for (let i = 0; i < 4; i++) a.push(full());
  a.resolve();
  assert(a.fire);
  assert(!a.request(0));
  assert(a.calls.includes(T.blAgain));
  a.push(full());
  a.resolve();
  assert(!a.fire);
  assert(a.request(0));
});
test("Ten consecutive clears rescue two rows, a dry drop ends the combo", () => {
  const a = fixture();
  for (let i = 0; i < 2; i++) a.push(a.wall([1]));
  for (let i = 0; i < 10; i++) {
    a.push(full());
    a.resolve();
  }
  assert(a.calls.includes(T.blRescue));
  assert(a.calls.includes(T.blTen));
  assert(!a.board.flat().some(Boolean));
  a.resolve();
  assert.equal(a.combo, 0);
});
test("Hard impact breaks ice and armor while soft cells score finesse", () => {
  const a = fixture(1);
  a.seed("tower", words[0]);
  a.push(a.wall([0]));
  a.board[depth - 1][3].ice = true;
  a.board[depth - 1][4].armor = true;
  a.y = a.bottom();
  a.lock(9);
  assert(!a.board[depth - 1][3]);
  assert(!a.board[depth - 1][4].armor);
  a.spawn(a.take(words));
  a.soft = 4;
  a.y = a.bottom();
  a.lock(0);
  assert(a.calls.includes(T.blSoft));
  assert.equal(a.softHits, 1);
});
test("Sprint countdown from ten to one, mode milestones and marathon mutations", () => {
  const a = fixture();
  a.rule = "race";
  a.clock = 10.1;
  for (let i = 0; i < 100; i++) a.tick(0.1, words);
  assert.deepEqual(a.calls, numbers.slice().reverse());
  for (let i = 0; i < 40; i++) a.celebrate(1);
  assert(a.calls.includes(T.blForty));
  a.rule = "endless";
  a.rows = 9;
  a.celebrate(1);
  assert(a.reverse > 0);
  a.rows = 19;
  a.celebrate(1);
  assert(!a.request(1));
  a.rows = 29;
  a.celebrate(1);
  assert(a.paint > 0);
});
test("Final instant gravity leaves time for a real slide", () => {
  const a = fixture(2, 9);
  assert(!a.tick(1 / 60, words));
  assert.equal(a.y, depth - 1);
  assert(a.shift(1));
  assert(a.tick(3, words));
});
test("Across ten stages all five modes finish with both goals, no wrong words", () => {
  for (let level = 1; level <= 10; level++)
    for (let mode = -1; mode <= 3; mode++) {
      const r = run(level, 1, mode);
      assert(r.win && !r.wrong && r.progress === r.goal, JSON.stringify(r));
      if (mode === 1) assert(r.rows >= 40);
      if (mode === 3) assert(r.rows >= 5);
    }
});
test("Instant-gravity step passes a low lip but respects an overhead brick", () => {
  const a = fixture(4, 9);
  a.y = 9;
  a.board[9][5] = full()[0];
  a.board[10][3] = full()[0];
  a.board[7][3] = full()[0];
  assert(!a.shift(1));
  a.board[7][3] = null;
  assert(a.shift(1));
  assert.equal(a.y, 8);
});
test("A concealed fifth piece stays concealed through a dry drop", () => {
  const a = fixture();
  const p = a.queue[4];
  assert(!a.reveals.has(p));
  a.take(words);
  assert(!a.reveals.has(p));
  a.push(full());
  a.resolve();
  assert(a.reveals.has(p));
});
test("Burning clears destroy adjacent masonry without reaching distant rows", () => {
  const a = fixture();
  a.push(a.wall([0]));
  a.push(a.wall([1]));
  a.push(full());
  a.fire = true;
  a.resolve();
  assert.equal(a.board.flat().filter((b) => b?.wall).length, 7);
});
test("Delivery core preserves the held word on its other three cells", () => {
  const a = fixture(2);
  a.y = a.bottom();
  a.lock(0, words[2]);
  const bricks = a.board.flat().filter(Boolean);
  assert.equal(bricks.filter((b) => b.word === words[0]).length, 3);
  assert.equal(bricks.filter((b) => b.word === words[2]).length, 1);
});
test("An exact word placed into the rival row itself returns two extra hits", () => {
  const a = fixture();
  a.rule = "duel";
  const r = a.wall([1, 2], words[0]);
  a.push(r);
  r[2] = full(words[0])[0];
  assert.equal(a.resolve(), 1);
  assert.equal(a.counter, 1);
  assert(a.calls.includes(T.blStrike));
});
test("Mason attacks follow the actual occupied cells and a strike delays completion", () => {
  const a = fixture();
  a.seed("duel", words[0]);
  const m = a.mason;
  for (let n = 0; n < 4; n++) a.rival(words[0]);
  assert.equal(m.cells.filter(Boolean).length, 8);
  a.attack(1);
  assert.equal(m.cells.filter(Boolean).length, 6);
  a.rival(words[0]);
  assert.equal(a.incoming, 0);
  a.rival(words[0]);
  assert.equal(a.incoming, 1);
  assert.equal(m.lines, 1);
  assert.equal(a.board.at(-1).filter((b) => b?.lock === words[0]).length, 1);
  a.attack(9);
  a.rival(words[0]);
  assert.equal(m.turns, 6);
  assert(a.defeated);
});
test("Every rival landing respects gravity and every completed row compacts", () => {
  const a = fixture();
  a.seed("duel", words[0]);
  const m = a.mason;
  let vertical = 0;
  for (let n = 0; n < 250; n++) {
    if (n % 11 === 6) m.strike(1);
    let supported = m.y === 0;
    const mock = Array.from(m.cells);
    for (let x = m.x; x < m.x + m.width; x++) {
      if (m.y && mock[(m.y - 1) * 10 + x]) supported = true;
      for (let y = m.y; y < m.y + m.height; y++) {
        assert.equal(mock[y * 10 + x], 0);
        mock[y * 10 + x] = m.shade;
      }
    }
    assert(supported);
    if (m.height > 1) vertical++;
    const kept = [];
    for (let y = 0; y < 6; y++) {
      const row = mock.slice(10 * y, 10 * y + 10);
      if (row.includes(0)) kept.push(...row);
    }
    assert.equal(m.lock(), 6 - kept.length / 10);
    while (kept.length < 60) kept.push(0);
    assert.deepEqual(Array.from(m.cells), kept);
  }
  assert(vertical > 0);
});
