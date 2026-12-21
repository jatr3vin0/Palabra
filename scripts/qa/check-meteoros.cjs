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
  q.play("meteoros", undefined, undefined, level);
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

  if (mode === "two") {
    const a = d().angle;
    fire("down", 72, 925, 1);
    fire("down", 216, 925, 2);
    tick(16);
    check(d().angle !== a && Math.hypot(d().ship.vx, d().ship.vy) > 15,
      "two touches turn and thrust together");
    fire("up", 72, 925, 1);
    check(d().padMask === 2, "lifting turn leaves thrust held");
    const velocity = Math.hypot(d().ship.vx, d().ship.vy);
    tick(26);
    check(Math.hypot(d().ship.vx, d().ship.vy) > velocity + 15,
      "thrust continues independently");
    fire("cancel", 216, 925, 2);
    check(d().padMask === 0, "cancel clears the last finger");
    fire("down", 72, 925, 3);
    fire("down", 216, 925, 4);
    window.dispatchEvent(new Event("palabra:pause"));
    check(d().padMask === 0 && d().button < 0 && !d().shooting, "pause clears both fingers");
    snap("two");
  } else if (mode === "thrust") {
    const a = d().angle;
    fire("down", 72, 925);
    tick(13);
    fire("up", 72, 925);
    check(d().angle !== a, "turn");
    fire("down", 216, 925);
    tick(18);
    fire("up", 216, 925);
    tick(18);
    const { x, y } = d().ship;
    tick(9);
    check(
      Math.hypot(x - d().ship.x, y - d().ship.y) > 4 && d().button < 0,
      "coast",
    );
    snap("coast");
  } else {
    until(() => d().call, 300);
    snap("radio");
    const named = d().call,
      l = c.lives;
    function aim(wrong) {
      const n = wrong ? 1 - d().choice : d().choice,
        r = d().ore[n],
        rad = r.size === 2 ? 57 : 41;
      tap(
        Math.max(rad, Math.min(720 - rad, r.x)),
        208 + Math.max(rad, Math.min(644 - rad, r.y)),
      );
      check(d().tracking === n, "touch aim");
    }
    if (mode === "override") {
      aim(false);
      tick(1);
      tap(72, 925);
      check(d().tracking === undefined, "quick turn did not release lock");
      const n = d().warp;
      tap(648, 869);
      check(d().warp === n, "reading instruments spent a jump");
      tick(5);
      snap("manual");
      check(
        !c.progress && !c.wrong && d().call === named,
        "override graded word",
      );
    } else if (mode === "warp") {
      const n = d().warp;
      tap(648, 925);
      check(
        d().warp === n - 1 && d().immune > 3 && !c.progress && c.lives === l,
        "safe exit",
      );
      snap("jump");
    } else if (mode === "idle") {
      tap(360, 523);
      tick(90);
      check(!c.progress && !c.wrong && d().call === named, "no passive credit");
    } else {
      if (mode === "retry") {
        aim(true);
        until(() => c.wrong, 300);
        snap("loss");
        check(
          !c.progress && c.lives === l - 1 && c.wrong === 1,
          "single penalty",
        );
        until(() => d().call, 480);
        check(d().call === named && calls.length === 1, "repeat");
        snap("repeat");
      }
      aim(false);
      check(!c.progress, "no tap credit");
      until(() => {
        if (c.progress) return true;
        const flight = d();
        if (mode === "retry" && flight.call === named && !flight.dead && !flight.shooting && !c.over) {
          if (flight.warp) tap(648, 925);
          aim(false);
        }
        return false;
      }, 620);
      check(
        c.progress === 1 && c.wrong === Number(mode === "retry") && d().jam > 0 && d().immune > 0 && d().warp >= 2,
        "impact rewards",
      );
      if (level >= 7) check(d().pulses && d().shock > 0, "pulse");
      snap("reward");
    }
  }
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
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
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
        process.env.MODES || "thrust,hit,retry,warp,idle,override,two"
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
