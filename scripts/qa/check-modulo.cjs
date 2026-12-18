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
  q.play("modulo", undefined, undefined, level);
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
  const btn = (i, n = 2) => {
    const b = document.querySelectorAll("#pal-thumbs button")[i];
    if (!b) {
      fire("down", 120 + 240 * i, 920);
      tick(n);
      fire("up", 120 + 240 * i, 920);
      return;
    }
    b.setPointerCapture = () => {};
    for (const e of ["pointerdown", "pointerup"]) {
      b.dispatchEvent(
        new PointerEvent(e, {
          pointerId: 7,
          pointerType: "touch",
          bubbles: true,
        }),
      );
      if (e === "pointerdown") tick(n);
    }
  };
  if (mode === "guided" || mode === "crawler") {
    const i = Number(mode === "crawler");
    until(() => d().announced, 165);
    check(d().offer === 0 && heard.includes("Guiado"), "call before contact");
    snap("choice");
    tap(264, 410 + 213 * i);
    until(() => d().jet >= 0, 180);
    check(d().jet === i && d().reserve === 5, "kit");
    until(() => d().fired === 1, 60);
    check(d().reserve === 4 && !c.progress && !c.wrong, "physical reward only");
    tick(12);
    snap("rocket");
  } else if (mode === "swap") {
    btn(1);
    check(d().side === -1, "side");
  } else if (mode === "charge") {
    btn(2, 14);
    check(d().blasts === 1, "blast");
  } else if (mode === "crush") {
    until(() => d().retries, 620);
    check(c.lives === 2 && !c.wrong && d().stage === 0, "crush");
  } else {
    tap(152, d().gap);
    until(() => Math.abs(d().gap - d().y) < 12, 180);
    btn(0);
    until(() => d().unlocked, 200);
    check(d().locks === 1, "lock");
    if (mode === "shutter") {
      until(() => d().call && d().age > 2.7, 500);
      if ((d().call.options[0].id === d().call.target.id ? -1 : 1) !== d().side)
        btn(1);
      until(() => d().stage === 1, 500);
      tick(32);
      check(d().closed && c.progress === 1, "wait");
      snap("closed");
      tap(155, 623);
      until(() => d().announced, 160);
      check(heard.includes("Terrestre") && d().offer === 1, "ground call");
      until(() => d().jet === 1, 280);
      snap("terrain");
      until(() => d().vents > 0, 100);
      check(c.progress === 1 && !c.wrong && d().shield === 3, "vent reward");
      until(() => !d().closed, 400);
      check(!d().retries && d().width > 60, "open");
    }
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
        process.env.MODES || "launch,charge,swap,crush,shutter,guided,crawler"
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
