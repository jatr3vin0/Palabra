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
  q.play("nieve", undefined, undefined, level);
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
  const first = d().supply.target.es;
  check(first, "call");
  if (mode === "ride" || mode === "thaw") {
    fire("down", 651, 925);
    const rival = d().foes[1];
    until(() => rival.snow === rival.max, 250);
    fire("up", 651, 925);
    snap("frozen");
    if (mode === "thaw") {
      until(() => rival.thaw < 1.1);
      snap("crack");
      until(() => rival.angry);
      check(rival.snow < rival.max, "thaw");
    } else {
      fire("down", 210, 925);
      until(() => rival.x - d().hero.x < 61, 100);
      fire("up", 210, 925);
      tick(16);
      tap(651, 925);
      check(d().mount > 0, "kick");
      tap(531, 925);
      tick(4);
      check(d().riding, "mount");
      snap("ride");
      until(() => d().gate, 200);
      check(d().vault > 0 && d().shield && heard.includes("La puerta"), "gate");
      snap("gate");
      tap(531, 925);
      tick(3);
      check(!d().riding && d().hero.vy < 0, "jump off");
    }
    check(!c.progress && !c.wrong, "physical interaction graded");
  } else if (mode === "jump") {
    tap(531, 925);
    tick(23);
    check(d().hero.y < 800, "jump");
  } else if (mode === "fire") {
    tap(651, 925);
    tick(3);
    check(d().snow.length > 0 || d().foes.some((a) => a.snow), "snow");
  } else if (mode === "left" || mode === "right") {
    const x = mode === "left" ? 70 : 210;
    fire("down", x, 925);
    tick(24);
    fire("up", x, 925);
    check(mode === "left" ? d().hero.x < 330 : d().hero.x > 390, "walk");
  } else {
    const idx = d().supply.options.indexOf(d().supply.target);
    const b = d().boxes[mode === "retry" ? 1 - idx : idx];
    for (let i = 0; i < 240 && c.progress === 0 && !c.wrong; i++) {
      const h = d().hero,
        dx = (h.y > 537 ? 360 : b.x) - h.x;
      if (Math.abs(dx) > 18) tap(dx < 0 ? 70 : 210, 925);
      if (h.y > 405 && Math.abs(h.vy) < 5) tap(531, 925);
      tick(4);
    }
    if (mode === "retry") {
      check(
        c.wrong === 1 && !c.progress && c.lives === 2 && d().boost <= 0,
        "wrong crate",
      );
      snap("wrong");
      until(() => d().supply, 300);
      check(d().supply.target.es === first, "lost order");
      check(
        c.lives === 2 && c.wrong === 1 && !c.progress,
        "damage before retry",
      );
      snap("repeat");
    } else check(c.progress === 1 && !c.wrong && d().boost > 0, "crate");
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
        process.env.MODES || "jump,fire,left,right,crate,ride,thaw,retry"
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
