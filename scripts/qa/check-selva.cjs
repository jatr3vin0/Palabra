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
  q.play("selva", undefined, undefined, level);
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
  const stick = document.getElementById("pal-stick");
  const buttons = new Map([...document.querySelectorAll("#pal-thumbs button")].map(b => [b.textContent, b]));
  function fire(type, target, id = 1) {
    const element = target === "right" ? stick : buttons.get(target);
    check(element, "missing real phone control " + target);
    element.setPointerCapture = () => {};
    const box = element.getBoundingClientRect();
    const clientX = box.x + box.width * (target === "right" ? .95 : .5);
    const clientY = box.y + box.height / 2;
    check(document.elementFromPoint(clientX, clientY)?.closest("#pal-thumbs"), "obstructed " + target);
    element.dispatchEvent(new PointerEvent("pointer" + type, {
      clientX, clientY, pointerId: id, pointerType: "touch",
      buttons: type === "up" ? 0 : 1, bubbles: true, cancelable: true,
    }));
  }
  function tap(target, id = 2) {
    fire("down", target, id);
    fire("up", target, id);
  }

  tick(9);
  snap("start");
  const word = d().signal.target.es;
  if (mode === "aim") {
    tap("Aim");
    tick(3);
    check(d().aim === -1, "aim");
  } else if (mode === "jump") {
    tap("Jump");
    tick(14);
    check(d().hero.y < 780, "jump");
  } else if (mode === "duck") {
    tap("Duck");
    tick(6);
    check(d().hero.duck, "duck");
  } else {
    function run(wrong) {
      const high = (d().signal.options[1].es === word) !== wrong;
      fire("down", "right");
      if (high) {
        until(() => d().hero.x >= 264, 120);
        tap("Jump");
      }
      until(() => (wrong ? c.wrong : c.progress), 200);
      fire("up", "right");
    }
    if (mode === "wrong") {
      run(true);
      check(c.lives === 2 && c.progress === 0 && d().box === 0, "penalty");
      snap("wrong");
      until(() => d().signal && !d().retry, 250);
      check(d().signal.target.es === word, "same order");
    }
    run(false);
    check(c.progress === 1 && d().rapid > 0 && d().coat, "reward");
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
        process.env.MODES || "jump,aim,duck,supply,wrong"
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
