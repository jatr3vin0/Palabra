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
  q.play("vuelo", undefined, undefined, level);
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

  const l = c.lives;
  if (mode === "idle") {
    tick(150);
    check(d().ready && !d().z && !c.progress, "no flight");
  } else if (mode === "fall") {
    tap(382, 701);
    until(() => d().dead > 0, 240);
    snap("death");
    check(!c.wrong && !c.progress && c.lives === l - 1, "physical loss");
    until(() => d().ready, 210);
    tap(382, 701);
    tick(4);
    check(d().v < 0 && !d().ready, "restart");
  } else {
    let initial,
      failed = false;
    tap(382, 701);
    for (let k = 0; k < 1500 && !c.over; k++) {
      const a = d(),
        g = a.gates[a.passed];
      check(!a.dead, "crash at " + a.passed);
      if (a.word) {
        if (!initial) initial = a.word;
        if (failed) check(a.word === initial, "same word");
        snap("feather");
      }
      if (c.wrong && !failed) {
        failed = true;
        check(
          mode === "retry" &&
            c.lives === l - 1 &&
            !c.progress &&
            a.pending === initial,
          "single life",
        );
        snap("wrong");
      }
      if (a.evening > 0.7) snap("night");
      if (a.passed >= 12 && a.beatsWon) snap("rhythm");
      if (c.progress && mode !== "rhythm") {
        check(
          a.shield && a.friend === a.passed + 5 && a.bonusGate === a.passed + 1,
          "power",
        );
        snap("power");
        break;
      }
      if (mode === "rhythm") {
        if (a.passed === 21 && a.evening < 0.1) snap("dawn");
        if (a.passed >= 31 && a.evening > 0.9) {
          snap("gold");
          break;
        }
      }
      const up = a.choice === 0,
        wrong = mode === "retry" && !failed;
      const center = g.y + (a.word ? (up !== wrong ? -56 : 56) : 0);
      if (a.v > -190 && a.y + a.v * 0.044 > center + 34) tap(382, 701);
      tick(3);
    }
    check(c.progress > 0 && c.wrong === Number(mode === "retry"), "credit");
    if (mode === "rhythm")
      check(
        d().passed >= 31 &&
          d().beatsWon > 0 &&
          d().evening > 0.9 &&
          heard.filter((t) => t === "La noche").length === 2 &&
          heard.includes("El día") &&
          heard.join("|").includes("Uno|Dos|Tres|Cuatro") &&
          d().medal === "Oro",
        "night flight",
      );
  }
  const a = d();
  return {
    shots,
    passed: a.passed,
    beats: a.beatsWon,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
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
        process.env.MODES || "idle,fall,hit,retry,rhythm"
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
