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
  q.play("piramide", undefined, undefined, level);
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
    if ((mode !== "summit" && ![1, 6, 10].includes(level)) || shots[id]) return;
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

  tick(9);
  snap("start");

  function pathTo(index) {
    const graph = d().tiles;
    const q = [[d().at]],
      seen = new Set(q[0]);
    for (const path of q) {
      const at = path.at(-1);
      if (at === index) return path.slice(1);
      for (const i of graph[at].links)
        if (i >= 0 && !seen.has(i)) {
          q.push([...path, i]);
          seen.add(i);
        }
    }
    throw Error("no route");
  }
  function go(i) {
    for (const j of pathTo(i)) {
      const p = d().tiles[j];
      tap(p.x, p.y);
      check(d().jump > 0, "launch");
      until(() => !d().jump, 90);
      check(d().at === j, "land");
    }
  }
  if (mode === "twins" || mode === "decoy") {
    until(() => d().preview);
    const target = d().chosen,
      side = target ^ d().swap,
      good = mode === "twins",
      initial = c.extraCoins,
      lives = c.lives;
    check(
      heard.includes(target ? "Sucio" : "Limpio") &&
        d().pair - d().clock > 1.36,
      "early call",
    );
    snap("preview");
    go(1 + (good ? side : 1 - side));
    until(() => !d().preview);
    until(() => !d().priority || c.lives < lives, 120);
    check(c.progress === 0 && c.wrong === 0, "no rune credit");
    if (good) {
      check(d().thaw > 3 && c.extraCoins === initial + 3, "freeze");
      snap("frost");
      go(4);
      go(2 - side);
      check(
        d().doubleCatch === 1 && d().shield && c.extraCoins === initial + 5,
        "partner",
      );
      snap("partner");
    } else {
      check(c.lives === lives - 1 && d().priority, "decoy penalty");
      until(() => d().preview);
      check(
        d().chosen === target && (target ^ d().swap) !== side,
        "repeated call on opposite side",
      );
    }
  } else if (mode === "fall") {
    const l = c.lives;
    tap(90, 937);
    until(() => d().fall > 0, 9);
    snap("fall");
    until(() => !d().fall, 130);
    check(
      c.lives === l - 1 && !c.wrong && !c.progress && d().at === 0,
      "physical penalty",
    );
  } else if (mode === "lift") {
    const i = d().chosen ? 1 : 0,
      r = d().tiles.at(-1).r - 2;
    go((r * (r + 1)) / 2 + i * r);
    const p = d().lifts[i];
    tap(p.x, p.y);
    check(d().ride && d().shield === 1 && !p.y, "ride");
    tick(27);
    snap("lift");
    until(() => !d().ride, 130);
    check(d().at === 0 && !c.wrong && !c.progress, "return");
  } else {
    until(() => d().word, 330);
    snap("runes");
    const word = d().word;
    function rune(wrong) {
      const n = d().marks[wrong ? 1 - d().target : d().target];
      go(n);
      const p = d().tiles[n];
      snap("stand");
      tap(p.x, p.y + 68);
    }
    if (mode === "retry") {
      const l = c.lives;
      rune(true);
      check(c.wrong === 1 && c.lives === l - 1 && !c.progress, "wrong cost");
      snap("miss");
      until(() => d().word, 240);
      check(d().word === word, "word repeats");
      snap("retry");
    }
    if (mode === "idle") {
      tick(60);
      check(!c.progress && !c.wrong && d().word === word, "no credit for idle");
    } else {
      rune(false);
      check(c.progress === 1 && d().shield && d().freeze > 5, "freeze");
      snap("success");
      if (mode === "summit") {
        const crossing = d().seams.find((seam) => seam.reopens);
        check(crossing && d().runePowered, "rune opens a bridge");
        const { from, to, slot } = crossing;
        check(d().tiles[from].links[slot] === to, "bridge connected");
        go(from);
        const p = d().tiles[to];
        tap(p.x, p.y);
        check(d().jump > 0 && d().to === to, "bridge jump");
        snap("bridge");
        until(() => !d().jump, 90);
        check(d().at === to && c.progress === 1 && !c.wrong, "bridge landing");
      }
    }
  }
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    doubleCatch: d().doubleCatch,
    chasers: d().chasers,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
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
        process.env.MODES || "fall,lift,hit,retry,idle,twins,decoy"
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
