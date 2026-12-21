// Touch inputs on an isolated page. No scene.solve or session writes during play.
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
  const directions = {
    clueLeft: [1, "← Izquierda", "Izquierda"],
    clueDown: [0, "↓ Abajo", "El tesoro está abajo"],
    clueRight: [-1, "Derecha →", "Derecha"],
  };
  const random = Math.random;
  try {
    // A fixed legal bag gives a square and an interior excavation column.
    if (directions[mode]) Math.random = () => 0.61;
    q.play("bloques", undefined, undefined, level);
  } finally {
    Math.random = random;
  }
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c),
    round = c.round.bind(c),
    calls = [];
  c.round = (...args) => {
    const r = round(...args);
    calls.push(r.target.es);
    return r;
  };
  c.say = (t, ...args) => {
    heard.push(t);
    say(t, ...args);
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
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (![1, 6, 10].includes(level) || shots[id]) return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      c.tick(1 / 60);
      s.update(1 / 60);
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
    const box = canvas.getBoundingClientRect();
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
        buttons: type === "up" || type === "cancel" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function tap(x, y) {
    fire("down", x, y);
    fire("up", x, y);
  }

  tick(9);
  snap("start");
  const lives = c.lives;
  const target = d().target;
  function aim(i) {
    for (let step = 0; step < 12 && Math.floor(d().x / 4) !== i; step++) {
      const before = d().x;
      tap((i === 1) !== d().reverse > 0 ? 360 : 72, 820);
      if (d().x === before) tap(216, 820);
    }
    check(Math.floor(d().x / 4) === i, "shift to requested side");
  }
  if (directions[mode]) {
    tap(90, 905);
    check(
      d().rule === "dig" && d().treasureColumn >= 0,
      "dig terrain has a buried treasure",
    );
    const [offset, caption, voice] = directions[mode];
    const column = d().treasureColumn + offset;
    for (let i = 0; i < 8 && d().x !== column; i++)
      tap(d().x < column ? 360 : 72, 820);
    check(
      d().x === column && d().treasureClue === caption,
      "arrow reports current piece versus treasure",
    );
    until(() => heard.includes(voice), 210);
    check(
      !c.progress && !c.wrong && d().spins === 0,
      "treasure clue cannot score a word or spin",
    );
    snap(mode);
  } else if (mode === "mason") {
    tap(450, 905);
    check(d().rule === "duel", "enter duel");
    until(() => d().rivalTurns === 1);
    check(d().rivalBoard.filter(Boolean).length === 2, "two bricks");
    until(() => d().rivalTurns === 4);
    check(
      d().rivalBoard.filter(Boolean).length === 8 &&
        !d().rivalRows &&
        !d().incoming,
      "pending attack",
    );
    tick(20);
    snap("warning");
    until(() => d().rivalTurns === 5);
    const before = heard.length;
    check(
      d().rivalRows === 1 &&
        d().incoming === 1 &&
        d().rivalBoard.every((x) => !x),
      "row sent",
    );
    check(
      d().board.at(-1).includes(9) && d().board.at(-1).includes(-1),
      "locked wall and notch",
    );
    tick(24);
    check(
      heard.length === before + 1 && heard[before] === target && d().wait > 0,
      "incoming call",
    );
    check(!c.progress && !c.wrong, "unattended duel cannot grade");
    snap("wall");
    return {
      shots,
      turns: d().rivalTurns,
      rows: d().rivalRows,
      walls: d().incoming,
      word: target,
      heard: heard.slice(before),
      wrong: c.wrong,
      progress: c.progress,
    };
  } else if (mode === "retry") {
    aim(1 - d().side);
    tap(650, 823);
    check(
      c.lives === lives - 1 && c.wrong === 1 && !c.progress,
      "single debit",
    );
    snap("miss");
    until(() => d().wait <= 0);
    check(d().target === target && d().live, "same word");
    aim(d().side);
    tap(650, 820);
    check(
      c.progress === 1 && c.wrong === 1 && c.lives === lives - 1,
      "correct retry",
    );
  } else if (mode === "blocked") {
    const opposite = d().kind === 1 || d().kind === 4 ? 7 : 0;
    const edge = d().reverse > 0 ? 7 - opposite : opposite;
    const x = 184 + (edge + 0.5) * 44;
    fire("down", 355, 422);
    fire("move", x, 422);
    fire("up", x, 422);
    check(d().blockedColumn === opposite && !d().drops && c.lives === lives && !c.wrong,
      "an obstructed drag stays in play");
    snap("blocked");
    fire("down", 355, 422);
    fire("move", d().reverse > 0 ? 470 : 255, 422);
    fire("cancel", d().reverse > 0 ? 470 : 255, 422);
    check(!d().drops && !c.progress && !c.wrong && c.lives === lives,
      "cancelled touch cannot deliver");
    aim(d().side);
    tap(650, 823);
    check(c.progress === 1 && !c.wrong && c.lives === lives, "legal delivery after drag");
  } else if (mode === "drag") {
    tap(272, 730);
    tap(448, 730);
    check(!c.progress && !c.wrong && d().drops === 0, "no panel answers");
    const right = !!d().side !== d().reverse > 0;
    fire("down", 355, 422);
    fire("move", right ? 426 : 294, 422);
    fire("up", right ? 426 : 294, 422);
    if (!d().drops) {
      check(d().blockedColumn >= 0 && !c.wrong && c.lives === lives, "the ledge rejects the drop");
      aim(d().side);
      const col = d().reverse > 0 ? 7 - d().x : d().x;
      const x = 184 + (col + 0.5) * 44;
      fire("down", x - 17, 422);
      fire("move", x, 422);
      fire("up", x, 422);
    }
    check(c.progress === 1 && !c.wrong && d().drops === 1, "drag delivery");
    until(() => d().wait <= 0);
    check(!d().live, "free build");
    snap("free");
    tap(650, 820);
    check(c.progress === 1 && !c.wrong && d().drops === 2, "free drop");
    until(() => d().wait <= 0);
    check(d().live, "next target");
  } else if (mode === "hold") {
    const k = d().kind;
    tap(90, 270);
    tick(16);
    check(!d().used && d().swap === 0, "hold latency");
    until(() => d().used, 180);
    check(d().held[0] === k, "same shape");
    tap(90, 380);
    check(d().swap === -1, "lockout");
    snap("stored");
  } else if (mode === "idle") {
    until(() => d().drops === 1, 1500);
    check(!c.progress && !c.wrong && c.lives === lives, "unattended grade");
    until(() => d().wait <= 0);
    check(d().live && d().target === target, "unattended repeat");
  } else {
    const i = ["dig", "race", "duel", "endless"].indexOf(mode);
    tap(90 + 180 * i, 905);
    check(d().rule === mode, "optional mode");
    snap("mode");
    aim(d().side);
    tap(650, 820);
    check(c.progress === 1 && !c.wrong, "delivery in mode");
  }
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    drops: d().drops,
  };
}

(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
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
        "drag,blocked,retry,hold,idle,dig,race,duel,endless,mason,clueLeft,clueDown,clueRight"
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
