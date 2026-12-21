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
  q.play("ahorcado", undefined, undefined, level);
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
    if ((!mode.startsWith("bridge") && ![1, 6, 10].includes(level)) || shots[id]) return;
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
  const a = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  const key = (k) => {
    const i = a.indexOf(k);
    tap(60 + (i % 7) * 100, 625 + 104 * Math.floor(i / 7));
  };
  const code = d().code,
    rope = d().rope;
  const full = (ok) => {
    tap(110, 510);
    for (const k of code)
      if (a.includes(k)) key(ok ? k : k === "X" ? "Z" : "X");
    tap(600, 510);
  };
  if (mode === "jump") {
    key([...code].find((k) => a.includes(k)));
    check(d().jump > 0, "launch");
    tick(80);
    check(d().walk > 0, "walk");
  } else if (mode === "listen") {
    tap(360, 510);
    check(
      d().heard &&
        heard.includes(d().word) &&
        d().peek > 0 &&
        d().rope === rope - 1,
      "listen",
    );
  } else if (mode === "risk") {
    full(false);
    check(d().rope === rope - 2 && !c.wrong, "risk");
  } else if (mode === "solve") {
    full(true);
    check(d().complete && d().spans[0] === 2, "double");
  } else if (mode === "bridge" || mode === "bridgeMiss" || mode === "bridgeKeys") {
    full(true);
    check(d().crossing && c.progress === 1 && d().ledge === 0, "word builds a crossable route");
    tick(140);
    check(d().crossing && d().ledge === 0, "no automatic crossing");
    if (mode === "bridgeMiss") {
      tap(55, 318);
      until(() => d().recovery > 0, 180);
      check(c.lives === 2 && c.wrong === 0 && c.progress === 1, "water keeps the solved word");
      check(d().ledge === 0 && d().spans[0] === 2, "built span kept");
      snap("splash");
      until(() => d().recovery === 0, 180);
    }
    for (let j = 0; d().crossing && j < 5; j++) {
      const { landing, y } = d().platform;
      if (mode === "bridgeKeys") {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        check(d().leap > 0, "keyboard launches from the bridge");
      }
      fire("down", j ? landing : 55, y);
      if (!j) fire("move", landing, y);
      fire("up", landing, y);
      check(d().leap > 0, "jump with finger aim");
      tick(24);
      snap("air");
      until(() => !d().leap, 180);
      check(!d().recovery && d().ledge === j + 1, "reached moving ledge");
    }
    check(!d().crossing && c.progress === 1 && c.wrong === 0, "crossed without grading twice");
    check(c.lives === (mode === "bridgeMiss" ? 2 : 3), "landing life debit");
  } else {
    for (let j = 0; j < 8 && !d().wait; j++) full(false);
    check(c.lives === 2 && c.wrong === 1 && !c.progress, "debit");
    snap("fail");
    until(() => !d().wait, 600);
    check(d().code === code, "retry");
    full(true);
    check(c.progress === 1, "recover");
  }
  snap("result");
  return {
    shots,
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
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "jump,listen,risk,solve,retry,bridge,bridgeMiss,bridgeKeys"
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
