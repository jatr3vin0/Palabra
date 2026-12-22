// Real canvas inputs. Clock, tower and match consult solve. Targeted probes can seed the stack and well.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  const key = "pal.columnas.hues";
  localStorage.removeItem(key);
  const hue = level % 5;
  if (mode === "memory") {
    const previous = [0, 0, 0, 0, 0];
    previous[hue] = 4;
    localStorage.setItem(key, JSON.stringify(previous));
  }
  let pack;
  if (mode === "small") {
    q.play("columnas", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("columnas", pack, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
  c.say = (t) => {
    heard.push(t);
    say(t);
  };
  const check = (b, msg) => {
    if (!b)
      throw Error(level + " " + mode + " " + msg + " " + JSON.stringify(d()));
  };
  g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
  s.draw(g);
  await new Promise((r) =>
    requestAnimationFrame(() => requestAnimationFrame(r)),
  );
  for (
    let t = 0;
    t < 60 &&
    document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== canvas;
    t++
  )
    await new Promise((r) => requestAnimationFrame(r));
  const box = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (![1, 6, 10].includes(level) || shots[id]) return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  // Replay the collision where both falling jewels selected the lane
  // of the pending cascade, with the same color as its fourth layer.
  let collisionRoll = 0;
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      c.tick(1 / 60);
      if (mode === "collision" && d().phase === "burst" && d().chain === 2) {
        const original = Math.random;
        try {
          Math.random = () => (collisionRoll++ % 2 === 0 ? 0.38 : 0.64);
          s.update(1 / 60);
        } finally {
          Math.random = original;
        }
      } else s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(fn, k = 7200) {
    for (let i = 0; i < k; i += 3) {
      if (fn()) return;
      tick(3);
    }
    check(fn(), "timeout");
  }
  function fire(type, x, y, id = 1) {
    const clientX = box.x + (x * box.width) / 720,
      clientY = box.y + (y * box.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "obstructed " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 80),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + type, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        buttons: type === "up" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function tap(x, y) {
    fire("down", x, y);
    fire("up", x, y);
  }

  const drop = () => {
    const n = d().turn;
    tap(648, 837);
    until(() => d().turn > n);
    until(() => d().phase === "place" || d().phase === "done");
  };
  const a = d(),
    l = c.lives;
  function empty() {
    for (const col of d().board) col.length = 0;
  }
  function seed(lane, ...keys) {
    d().board[lane].push(...keys.map((k) => ({ k })));
  }
  if (mode === "chamber") {
    const recipes = [
      [2,0,2,0,2,0],[3,2,0,0,2,3],[2,1,3,3,1,2],[2,2,3,3,2,2],[3,0,3,3,0,3],
      [4,2,1,1,2,4],[3,2,4,3,3,3],[4,1,4,2,1,4],[4,3,2,3,3,4],[4,4,4,4,4,0],
    ];
    check(a.board.every((col,i) => col.length === recipes[level-1][i]), "chamber opening");
    const opening = a.board.flat();
    if (level === 3 || level === 8) check(opening.some(j => j.ice), "ice surfaces");
    if (level === 4 || level === 9) check(opening.some(j => j.fuse), "timed fuses");
    if (level === 6 || level === 9) check(opening.some(j => j.rock), "stone revetments");
    if (level === 7) check(opening.filter(j => j.word).length === 5, "picture mirrors");
    snap("chamber");
    const match = (features = false, repeat = false) => {
      empty();
      const other = (a.ward + 2) % 6;
      if (features && level === 3) d().board[other].push({ k: 0, ice: true });
      if (features && level === 4) d().board[other].push({ k: 1, fuse: 9 });
      if (repeat && level === 9) d().board[other].push({ k: 2 });
      d().piece.splice(0,d().piece.length,{ k:2 },{ k:2 },{ k:2 });
      for (let j=0; d().x !== a.ward && j<6; j++)
        tap(d().x < a.ward ? 504 : 72,837);
      check(d().x === a.ward, "crest within reach");
      drop();
    };
    match();
    check(!d().favor && c.progress === 0, "plain match gives no favor");
    const charge = d();
    tap(charge.answer ? 94 : 626,610);
    check(c.lives === l-1 && !d().favor && d().targetWord === charge.targetWord, "wrong charge keeps order");
    tick(95);
    tap(charge.answer ? 626 : 94,610);
    check(c.progress === 1 && !d().favor, "correct charge still needs a physical match");
    const before = c.extraCoins;
    match(true);
    check(d().favor && c.progress === 1 && c.extraCoins === before + (level===1 ? 4 : 1), "matched ward pays");
    if (level === 3) check(d().board.flat().every(j => !j.ice), "ward melts distant ice");
    if (level === 4) check(d().board.flat().some(j => j.fuse > 14), "ward extends a distant fuse");
    if (level === 5) check(d().piece.some(j => j.magic), "rain ward deals a wild gem");
    if (level === 6) check(d().superCharge === 3, "super ready");
    if (level === 7) check(d().teleport, "mirrors unlock the jump");
    if (level === 8) check(d().slow > 8, "extended slowdown");
    if (level === 10) check(d().prismShield, "floor shield ready");
    snap("favor");
    tap(d().answer ? 626 : 94,610);
    check(c.progress === 2, "second charge accepted");
    const paid = c.extraCoins;
    match(false,true);
    check(c.extraCoins === paid + (level===9 ? 1 : 0) && c.progress === 2, "ward cannot pay twice");
    if (level === 2) {
      until(() => d().time >= 4.5, 400);
      check(d().flood === 0, "ward delays the early river rise");
    }
    if (level === 9) check(!d().board.flat().some(j => j.k === 2), "ward blast clears a distant same-color gem");
    if (level === 10) {
      until(() => !d().prismShield, 1200);
      check(d().time >= 14 && d().steps === 0 && d().forced === 0, "ward absorbs one rising floor");
    }
  } else if (mode === "memory") {
    empty();
    const other = (hue + 1) % 5;
    seed(2, other);
    d().piece.splice(
      0,
      d().piece.length,
      { k: hue, magic: true },
      { k: other },
      { k: hue },
    );
    drop();
    const gems = d()
      .board.flat()
      .filter((j) => j.word && j.k === hue);
    check(
      gems.length >= 3 && gems.every((j) => j.word === gems[0].word),
      "remembered hue",
    );
    check(
      !d()
        .board.flat()
        .some((j) => j.k === other),
      "contact color cleared",
    );
    check(!c.progress && !c.wrong, "no free credit");
    snap("memory");
    empty();
    seed(2, hue, hue);
    d().piece.splice(
      0,
      d().piece.length,
      { k: hue, word: gems[0].word },
      { k: other },
      { k: hue },
    );
    drop();
    tick(190);
    check(
      JSON.parse(localStorage.getItem(key))[hue] < 4,
      "match improves history",
    );
    check(heard.includes(gems[0].word.es), "picture spoken");
  } else if (mode === "charge") {
    const k = a.piece[0].k;
    tap(a.answer ? 94 : 626, 610);
    check(
      c.lives === l - 1 && d().targetWord === a.targetWord && !c.progress,
      "penalty",
    );
    check(JSON.parse(localStorage.getItem(key))[k] > 0, "miss remembered");
    tick(96);
    tap(a.answer ? 626 : 94, 610);
    check(c.progress === 1 && d().slow > 0, "word");
    snap("slow");
  } else if (mode === "small") {
    check(c.pool().length === 5, "pack");
    tap(630, 949);
    const ids = c.pool().map((w) => w.id);
    const buried = d()
      .board.flat()
      .filter((j) => j.buried !== undefined);
    check(
      buried.length === 5 && buried.every((j) => ids.includes(j.word.id)),
      "tower uses pack",
    );
  } else if (mode === "hold") {
    const orig = JSON.stringify(a.piece);
    tap(94, 327);
    tap(94, 327);
    check(JSON.stringify(d().held) === orig, "one hold");
  } else if (mode === "cycles") {
    const orig = JSON.stringify(a.piece);
    tap(216, 837);
    check(d().cycles === 1, "reverse");
    tap(360, 837);
    check(JSON.stringify(d().piece) === orig, "inverse");
    tap(360, 837);
    check(heard.includes("¡Tres, explota!") && d().cycles === 3, "charge");
    snap("charge");
  } else if (mode === "drag") {
    fire("down", 333, 536);
    fire("move", 478, 555);
    fire("up", 478, 555);
    check(d().phase === "flight" && d().x === 5, "drag");
    until(() => d().turn === 1);
  } else if (mode === "exact") {
    tap(450, 949);
    snap("puzzle");
    for (const x of [0, 2, 4]) {
      for (let i = 0; d().x !== x && i < 5; i++) tap(d().x > x ? 72 : 504, 837);
      drop();
    }
    until(() => s.encounter());
    check(
      !c.progress && d().turn === 3 && d().board.every((a) => !a.length),
      "exactly three",
    );
  } else if (mode === "rival") {
    tap(270, 949);
    until(() => d().received > 0);
    check(
      d()
        .board.flat()
        .some((j) => j.rock),
      "incoming",
    );
    snap("incoming");
    tap(360, 837);
    tap(360, 837);
    tap(360, 837);
    drop();
    check(d().sent > 0, "counter");
  } else if (mode === "clock" || mode === "tower") {
    tap(mode === "clock" ? 90 : 630, 949);
    snap("start");
    for (let j = 0; j < 2400 && !c.over && !s.encounter(); j++) {
      const pt = s.solve();
      if (pt) tap(pt.x, pt.y);
      tick(8);
    }
    check(s.encounter(), "finish");
    if (mode === "tower") check(d().found === 5 && d().turn >= 4, "all five");
    else check(d().time >= 120 && d().score >= 2000, "timed");
  } else if (mode === "rain") {
    tap(90, 949);
    // Actively blast the highest reachable stack, including during the lead-in.
    function play() {
      if (d().phase === "place" && !(d().rain > 0 && d().rain < 1.3)) {
        const board = d().board,
          high = Math.max(...board.map((a) => a.length)),
          lane = board.findIndex((a) => a.length === high);
        for (let j = 0; j < 5 && d().x !== lane; j++)
          tap(d().x < lane ? 504 : 72, 837);
        for (let j = 0; j < 3; j++) tap(360, 837);
        tap(648, 837);
      }
      tick(4);
    }
    for (let i = 0; i < 600 && d().rain <= 0; i++) play();
    check(d().rain > 0, "rain started");
    snap("rain");
    const start = d().time;
    for (let i = 0; i < 1100 && d().rain > 0; i++) play();
    const elapsed = d().time - start;
    check(
      !d().rescuing &&
        !d().rescued &&
        elapsed >= 9.9 &&
        elapsed <= 10.1 &&
        d().rain <= 0 &&
        d().magic,
      "ten-second rain reward",
    );
    snap("survived");
  } else if (mode === "fail" || mode === "rescue") {
    empty();
    seed(2, 1, 1, 1, 1, 1, 1, 1, 1);
    const p = d().piece;
    p.splice(0, p.length, { k: 2 }, { k: 3 }, { k: 4 });
    // Prevent a pre-existing line in the seeded stack.
    d().board[2].splice(0, 8, ...[0, 1, 2, 0, 1, 2, 0, 1].map((k) => ({ k })));
    drop();
    check(d().rescuing, "rescue entry");
    snap("save");
    empty();
    if (mode === "rescue") seed(2, 4, 4, 1, 4, 1);
    else seed(2, 4);
    drop();
    if (mode === "rescue")
      check(!c.over && !d().rescuing && d().chain === 0, "recovered");
    else check(c.over && !c.endWin, "failed");
  } else if (mode === "tide") {
    for (let i = 0; i < 160 && !d().flood; i++) {
      empty();
      tick(8);
    }
    check(d().flood, "rise");
    empty();
    seed(2, 0, 0);
    d().piece[0].k = 0;
    drop();
    check(!d().flood, "drain");
  } else if (mode === "triple" || mode === "quad" || mode === "collision") {
    tap(270, 949);
    empty();
    const n = mode === "triple" ? 3 : 4;
    const keys = Array.from({ length: n }, (_, i) => i);
    for (const k of [...keys].reverse()) seed(2, k, k);
    d().piece.splice(0, 3, ...keys.map((k) => ({ k })));
    drop();
    check(d().teleport, "earned teleport");
    snap("reward");
    if (n === 4) check(d().rain > 0, "chain rain");
    check(
      d()
        .cpu.flat()
        .some((j) => j.gold > 0),
      "gold attack",
    );
    empty();
    seed(3, 1, 2, 3, 4, 1, 2, 3, 4, 1);
    tap(94, 487);
    tap(489, 519);
    check(d().x === 5 && !d().teleport && !d().armed, "cross barrier");
  } else if (mode === "gold") {
    tap(270, 949);
    empty();
    seed(2, 0, 0);
    d().board[3].push({ k: 0, rock: true, gold: 5 });
    d().piece[0].k = 0;
    drop();
    check(d().counter === 1 && d().sent >= 6, "return six");
  } else if (mode === "flash") {
    tap(90, 949);
    until(() => d().target >= 0);
    const only = d().target,
      ts = d().time;
    empty();
    const k = (only + 1) % 5;
    seed(2, k, k);
    d().piece.splice(
      0,
      d().piece.length,
      { k },
      { k: (k + 1) % 5 },
      { k: (k + 3) % 5 },
    );
    drop();
    check(!d().score && d().clears === 1, "wrong hue clears without scoring");
    empty();
    seed(2, only, only);
    d().piece.splice(
      0,
      d().piece.length,
      { k: only },
      { k: (only + 1) % 5 },
      { k: (only + 3) % 5 },
    );
    drop();
    check(d().score > 0, "solo score");
    snap("only");
    for (let i = 0; i < 700 && d().target >= 0; i++) {
      empty();
      tick(6);
    }
    check(
      d().target < 0 && d().time - ts >= 19.88 && d().time - ts < 20.2,
      "20 second window",
    );
  } else if (mode === "power") {
    tap(270, 949);

    for (let i = 0; i < 3; i++) {
      empty();
      const k = d().boost;
      seed(2, k, k);
      d().piece.splice(
        0,
        d().piece.length,
        { k },
        { k: (k + 1) % 5 },
        { k: (k + 3) % 5 },
      );
      drop();
    }
    check(d().superCharge === 3, "meter");
    tap(625, 487);
    check(d().superUsed === 1 && d().superCharge === 0, "spend");
    snap("super");
  } else if (mode === "floor") {
    tap(90, 949);
    for (let i = 0; i < 500 && !d().forced; i++) {
      empty();
      seed(0, 1, 2, 3, 4, 1, 2, 3, 4);
      tick(4);
    }
    check(d().forced >= 1 && heard.includes("¡Sube!"), "danger floor");
    snap("floor");
  } else if (mode === "fuse") {
    empty();
    seed(2, 1);
    d().piece.splice(
      0,
      d().piece.length,
      { k: 2, fuse: 3 },
      { k: 4 },
      { k: 3 },
    );
    drop();
    until(
      () =>
        !d()
          .board.flat()
          .some((j) => j.fuse !== undefined),
    );
    check(
      ["tres", "dos", "uno"].every((v) => heard.includes(v)),
      "countdown",
    );
  } else if (mode === "deceiver") {
    for (let i = 0; i < 3; i++) {
      empty();
      drop();
    }
    check(d().fake && heard.includes("¡No te fíes!"), "fake");
    snap("trick");
    empty();
    drop();
    check(!d().fake && d().fooled, "spent");
  } else if (mode === "match") {
    tap(270, 949);
    // Let the rival take the opening move so the counter path cannot be skipped by a rush.
    until(() => d().received > 0, 240);
    for (let i = 0; i < 1800 && !s.encounter() && !c.over; i++) {
      const p = s.solve();
      if (p) tap(p.x, p.y);
      tick(8);
    }
    check(s.encounter() && d().sent > 0 && d().received > 0, "duel");
  } else if (mode === "ghost") {
    empty();
    seed(2, 0, 0);
    d().piece.splice(0, d().piece.length, { k: 0 }, { k: 1 }, { k: 2 });
    tap(72, 837);
    tap(504, 837);
    check(d().preview === 3, "triple");
    d().board[2].pop();
    tap(72, 837);
    tap(504, 837);
    check(!d().preview, "pair");
  } else {
    empty();
    seed(0, 4, 1);
    seed(2, 4);
    seed(4, 4);
    d().piece.splice(
      0,
      d().piece.length,
      { k: 2, magic: true },
      { k: 0 },
      { k: 3 },
    );
    drop();
    check(
      !d()
        .board.flat()
        .some((j) => j.k === 4),
      "blast",
    );
  }
  return {
    shots,
    heard,
    progress: c.progress,
    lives: c.lives,
    score: d().score,
    turn: d().turn,
    time: d().time,
    found: d().found,
    received: d().received,
    sent: d().sent,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES ||
        "charge,hold,cycles,drag,exact,rival,clock,tower,rain,rescue,fail,tide,ghost,blast,triple,quad,gold,power,floor,fuse,deceiver,match,flash,small,memory,chamber"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
          });
          if (process.env.SHOTS)
            for (const [id, data] of Object.entries(shots)) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              fs.writeFileSync(
                process.env.SHOTS +
                  "/" +
                  [lib.name(), mode, level, id].join("-") +
                  ".jpg",
                Buffer.from(data, "base64"),
              );
            }
          assert.deepEqual(errors, []);
          console.log(
            JSON.stringify({ browser: lib.name(), level, mode, ...result }),
          );
        }
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
