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
  q.play("tunel", undefined, undefined, level);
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
  const lives = c.lives;
  const steer = (q) => tap(q.x, q.y);
  const focus = () => steer(d().markers[d().correct]);
  const fuel = (i) => steer(d().positions[d().ports[i]]);
  if (mode === "hold" || mode === "fuel") {
    fire("down", 360, 925);
    tick(20);
    check(d().charges === 1 && d().fireHold > 0, "early discharge");
    until(() => d().used, 140);
    fire("up", 360, 925);
    check(d().charges === 0, "debit");
    until(() => d().task === "fuel", 240);
    const word = d().word;
    until(() => d().wait > 1.1);
    snap("fuel");
    if (mode === "fuel") {
      fuel(1 - d().correct);
      until(() => c.wrong > 0, 190);
      check(
        !c.progress && c.lives === lives - 1 && d().charges === 0,
        "bad fuel",
      );
      until(() => d().task === "fuel", 300);
      check(d().word === word, "repeat fuel");
      until(() => d().wait > 1.1);
    }
    fuel(d().correct);
    until(() => d().reloads > 0, 200);
    check(
      c.progress === 1 && d().charges === 1 && d().reloads === 1,
      "reload once",
    );
  } else {
    until(() => d().task === "vent", 240);
    const word = d().word;
    if (mode === "miss") {
      until(() => d().task === "none", 650);
      check(!c.progress && !c.wrong, "idle miss");
      until(() => d().task === "vent", 250);
      check(d().word === word, "idle repeat");
    }
    if (mode === "steer") {
      const p = d().markers[d().correct];
      fire("down", p.x, p.y);
      until(() => d().wait > 1.25);
      fire("up", p.x, p.y);
      check(!d().used && d().charges === 1, "drag spent charge");
    } else if (mode === "retry") {
      steer(d().markers[1 - d().correct]);
      until(() => c.wrong === 1, 260);
      check(!c.progress && c.lives === lives - 1, "bad vent");
      snap("wrong");
      until(() => d().task === "vent", 240);
      check(d().word === word, "repeat vent");
    }
    snap("vent");
    focus();
    until(() => c.progress === 1, 240);
    check(d().split > 12 && d().charges === 1, "triple");
    until(() => new Set(d().shots).size >= 3, 100);
    check(new Set(d().shots).size >= 3, "three unique lanes");
    snap("triple");
  }
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    reloads: d().reloads,
    split: d().split,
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
        process.env.MODES || "steer,retry,hold,fuel,miss"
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
