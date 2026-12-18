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
  q.play("laberinto", undefined, undefined, level);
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
  const word = d().word,
    side = d().choice ? 3 : 0;
  function go(i) {
    until(() => !d().cool, 120);
    tap(90 + 180 * i, 929);
    tick(1);
  }
  if (mode === "idle") {
    tick(980);
    check(!d().dead && c.lives === 3 && d().me === 104, "idle");
  } else if (mode === "moss" || mode === "alarm") {
    const dir = mode === "moss" ? 3 : 0;
    for (let i = 0; i < 4; i++) go(dir);
    check(
      mode === "moss"
        ? d().hammer && d().shield > 0 && !d().alarm
        : d().torch && d().alarm > 8,
      "gear",
    );
  } else {
    const dir = mode === "wrong" ? 3 - side : side;
    for (let i = 0; i < 5; i++) go(dir);
    go(1);
    if (mode === "wrong")
      check(
        c.wrong === 1 &&
          c.progress === 0 &&
          c.lives === 2 &&
          d().word === word &&
          d().keys === 0,
        "wrong",
      );
    else
      check(
        c.progress === 1 && !c.wrong && d().keys === 1 && d().shield > 0,
        "key",
      );
  }
  if (["gold", "capture", "hide"].includes(mode)) {
    const gate = d().gates[0];
    const across = (x) => {
      for (let i = 0; i < 12 && d().me % 11 !== x; i++)
        go(d().me % 11 > x ? 0 : 3);
      check(d().me % 11 === x, "corridor");
    };
    go(2);
    across(gate % 11);
    go(1);
    go(1);
    go(1);
    check(
      d().me === gate - 11 && heard.includes("El cofre de oro"),
      "gate and clue",
    );
    snap("entry");
    if (mode === "capture") {
      const progress = c.progress;
      until(() => d().chaseRow > 5.3);
      snap("hunt");
      until(() => d().dead, 1200);
      check(
        c.progress === progress && c.lives === 2 && !c.wrong,
        "caught without grade",
      );
      until(() => !d().dead);
      check(d().me === 104 && d().keys === 1, "resume");
    } else {
      go(1);
      if (mode === "gold") {
        const coins = c.extraCoins;
        across(d().gold % 11);
        check(
          d().shield > 6 && c.extraCoins >= coins + 2 && c.progress === 1,
          "shield stacks",
        );
        snap("gold");
        across(10 - (d().gold % 11));
        check(d().fragments === 3, "map complete");
      } else {
        across(gate % 11 === 9 ? 8 : 6);
        until(() => d().chased);
        const coins = c.extraCoins;
        go(gate % 11 === 9 ? 0 : 3);
        check(
          d().evaded &&
            d().hiddenFor > 0 &&
            c.extraCoins === coins + 1 &&
            !d().alarm,
          "escaped",
        );
        tick(240);
        check(!d().dead && d().hiddenFor === 2.5, "refuge");
        snap("shelter");
        go(0);
        go(3);
        check(c.extraCoins === coins + 1, "no farming");
      }
    }
  }
  tick(16);
  snap("result");

  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    fragments: d().fragments,
    evaded: d().evaded,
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
        process.env.MODES || "idle,moss,alarm,key,wrong,gold,capture,hide"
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
