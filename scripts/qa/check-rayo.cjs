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
  q.play("rayo", undefined, undefined, level);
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
  until(() => d().word);
  const first = d().word;
  snap("cargo");
  if (mode === "town" || mode === "decoy") {
    tap(360, 770);
    until(() => d().town > 0);
    const target = ["La tienda", "La casa", "El taller"].indexOf(d().site);
    check(target >= 0 && heard.includes(d().site), "site cue");
    const pick = mode === "town" ? target : (target + 1) % 3;
    tap(120 + 240 * pick, 735);
    until(() => d().townAge >= 1.65);
    check(d().siteHit === -1, "early damage");
    snap("signs");
    until(() => d().siteHit >= 0);
    check(d().siteHit === pick, "roof");
    snap("roof");
    if (mode === "town") {
      until(() => d().fairy > 0);
      snap("fairy");
    } else {
      tick(120);
      check(
        !d().medals.some((a) => a.kind === 3) && d().fairy <= 0,
        "unearned fairy",
      );
    }
    check(c.progress === 0 && c.wrong === 0, "scenery graded");
  } else if (mode === "guns") {
    const old = d().beam;
    tap(181, 923);
    tick(3);
    check(d().beam !== old, "toggle");
    tap(540, 923);
    tick(3);
    check(d().charges === 1 && d().flash > 0, "bomb");
  } else if (mode === "miss") {
    tap(43, 728);
    until(() => !d().word);
    until(() => d().word);
    check(heard.includes(first), "radio repeat");
    check(!c.progress && !c.wrong && d().word === first, "miss retry");
  } else if (mode === "armor") {
    until(() => d().foes.filter((a) => a.ground).length >= 2);
    check(
      d().foes.some((a) => a.ground && a.tag?.es !== first),
      "armor",
    );
    snap("armor");
  } else {
    const collect = (wrong) => {
      const x = d().cx;
      tap(x, 790);
      until(() => d().age >= 1.41 && d().match !== wrong);
      const prev = c.wrong + c.progress;
      tap(x, d().cy + 30);
      until(() => c.wrong + c.progress > prev, 120);
      tap(360, 735);
    };
    if (mode === "retry") {
      collect(true);
      check(c.lives === 2 && c.wrong === 1 && !c.progress, "debit");
      snap("wrong");
      until(() => d().word);
      check(d().word === first, "word changed");
    }
    collect(false);
    check(c.progress === 1 && d().rank === 2, "upgrade");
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
        process.env.MODES || "guns,miss,armor,rescue,retry,town,decoy"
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
