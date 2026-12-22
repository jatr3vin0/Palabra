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
  q.play("zona", undefined, undefined, level);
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
  function bomb() {
    const button = [...document.querySelectorAll("#pal-thumbs button")].find(b => b.textContent === "Bomb");
    const r = button?.getBoundingClientRect();
    check(r?.width >= 44, "phone bomb control");
    button.setPointerCapture = () => {};
    for (const type of ["pointerdown", "pointerup"]) {
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      check(document.elementFromPoint(x, y) === button, "bomb is obstructed");
      button.dispatchEvent(new PointerEvent(type, { pointerId: 6, pointerType: "touch",
        clientX: x, clientY: y, bubbles: true, cancelable: true }));
    }
  }

  tick(9);
  snap("start");
  const word = d().signal.target.es;
  if (mode === "left" || mode === "right") {
    const x = mode === "left" ? 130 : 530;
    fire("down", x, 710);
    tick(18);
    fire("up", x, 710);
    check(mode === "left" ? d().plane.x < 315 : d().plane.x > 405, "steer");
  } else if (mode === "bomb") {
    bomb();
    tick(2);
    check(d().flash > 0 && d().plane.x === 360, "button");
  } else {
    function aim(wrong) {
      const i = d().signal.options.findIndex((v) => (v.es === word) !== wrong);
      const a = d().relays[i];
      fire("down", a.x, 602);
      until(
        () =>
          Math.abs(d().scroll - a.m + 180 - 410) < 37 &&
          Math.abs(d().plane.x - a.x) < 20,
        950,
      );
      const expected = !wrong && mode === "wrong" ? 2 : 3;
      check(c.lives === expected, "lives on approach " + c.lives);
      snap("aim");
      fire("up", a.x, 602);
      tick(2);
    }
    if (mode === "wrong") {
      aim(true);
      check(c.lives === 2 && c.progress === 0 && !d().cleared, "penalty");
      snap("wrong");
      until(() => d().signal && !d().rewind, 250);
      check(d().signal.target.es === word, "same order");
    }
    aim(false);
    check(
      c.lives >= (mode === "wrong" ? 2 : 3) &&
        c.lives <= 3 &&
        c.progress === 1 &&
        d().cleared === 1 &&
        d().silent,
      "disarm " + c.lives + " " + c.progress,
    );
  }
  snap("result");
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    gift: s.realm().gift,
    earned: s.realm().earned,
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
        process.env.MODES || "left,right,bomb,supply,wrong"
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
