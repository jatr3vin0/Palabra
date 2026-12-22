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
  q.play("defensor", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c),
    round = c.round.bind(c),
    calls = [];
  let jumpIndex = -1;
  c.round = (...args) => {
    const r = round(...args);
    jumpIndex = r.options.indexOf(r.target);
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
  function go(getPoint, done, n = 500) {
    fire("down", 360, 560);
    for (let i = 0; i < n && !done() && !c.over; i++) {
      const a = d(),
        [x, y] = getPoint(a);
      let gap = x - a.x;
      if (Math.abs(gap) > a.width / 2) gap -= Math.sign(gap) * a.width;
      const want = Math.abs(gap) > 71 ? 435 : y;
      fire(
        "move",
        360 + Math.max(-136, Math.min(136, gap * 1.62)),
        Math.max(329, Math.min(868, want + 52)),
      );
      tick(3);
    }
    fire("up", 360, 540);
    check(done(), "flight");
  }
  function load() {
    go(
      (a) => [a.people[0].x, a.people[0].y],
      () => d().target >= 0,
    );
    check(d().word && d().people[0].status === "aboard", "catch");
    snap("call");
  }
  function button(i) {
    const btn = document.querySelectorAll("#pal-thumbs button")[i];
    btn.setPointerCapture = () => {};
    for (const type of ["pointerdown", "pointerup"])
      btn.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 3,
          bubbles: true,
          cancelable: true,
        }),
      );
  }
  if (mode === "jump") {
    button(1);
    tick(6);
    check(d().jump > 0, "jump");
    snap("jump");
    const r = calls.at(-1);
    check(r, "jump call");
    const steer = jumpIndex ? 490 : 230,
      lives = c.lives;
    fire("down", steer, 540);
    tick(20);
    fire("up", steer, 540);
    until(() => d().jump <= 0);
    check(
      Math.abs(d().x - d().hubs[jumpIndex]) < 12 && lives === c.lives,
      "safe landing",
    );
    check(d().jump <= 0 && d().recharge > 0 && !c.wrong, "jump done");
  } else if (mode === "lift") {
    load();
    button(0);
    check(!d().drained && !d().burst, "free pulse");
  } else if (mode === "abduction") {
    // Fly above the ground away from the first rider until a raider lifts them.
    fire("down", 235, 404);
    tick(100);
    fire("up", 350, 410);
    until(() => d().changed > 0 || c.over, 1850);
    check(d().changed > 0, "mutation");
    snap("mutant");
  } else {
    load();
    const a = d(),
      dest = a.target;
    if (mode === "retry") {
      go(
        (v) => [v.hubs[1 - dest], 830],
        () => d().rejected >= 0,
      );
      check(
        c.wrong === 1 &&
          c.lives === 2 &&
          c.progress === 0 &&
          d().word === a.word &&
          d().saved === 0,
        "wrong",
      );
      snap("wrong");
    }
    go(
      (v) => [v.hubs[dest], 831],
      () => d().saved === 1,
    );
    check(
      c.progress === 1 && d().charges.length === 1 && !d().burst,
      "pickup required",
    );
    snap("charge");
    if (mode === "relief") {
      const earned = d();
      check(earned.markerTime > 0 && !earned.relieved, "relief ring unlocked");
      go((v) => [v.markerX, v.markerY], () => d().relieved);
      check(d().score >= earned.score + 950 && c.progress === 1 && !c.wrong, "physical relief ring");
      snap("relief");
    }
    if (mode === "rescue") {
      go(
        (v) => [v.charges[0].x, v.charges[0].y],
        () => d().collected > 0,
      );
      check(d().burst === 1 && heard.includes("Pulso"), "arm");
      button(0);
      tick(6);
      check(d().drained === 1 && !d().burst, "pulse");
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
          viewport: process.env.WIDE
            ? {width: 844, height: 390}
            : {width: 390, height: 844},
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
        process.env.MODES || "jump,lift,abduction,rescue,retry,relief"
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
