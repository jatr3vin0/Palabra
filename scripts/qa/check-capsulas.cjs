// Touch inputs on an isolated page. Only the gate test uses scene.solve to reach the arena.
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
  q.play("capsulas", undefined, undefined, level);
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
  const steer = (x, y) => tap(x, y + 55);
  if (mode === "stick") {
    const pad = document.getElementById("pal-stick");
    check(pad, "missing joystick");
    pad.setPointerCapture = () => {};
    const box = pad.getBoundingClientRect();
    function turn(type, edge) {
      const x = box.x + edge * box.width,
        y = box.y + box.height / 2;
      check(pad.contains(document.elementFromPoint(x, y)), "blocked stick");
      pad.dispatchEvent(
        new PointerEvent("pointer" + type, {
          clientX: x,
          clientY: y,
          pointerType: "touch",
          pointerId: 4,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
    turn("down", 0.1);
    tick(42);
    check(d().x <= 42.1, "left limit");
    snap("rim");
    turn("move", 0.9);
    tick(16);
    turn("up", 0.9);
    check(d().x > 98, "right");
  } else if (mode === "gate") {
    // The pilot flies the approach. Only canvas touch inputs aim the two gate shots.
    for (let n = 0; n < 1800 && !c.over && d().gateTarget < 0; n++) {
      s.solve();
      tick(8);
    }
    const right = d().gateTarget,
      score = c.progress;
    check(right >= 0 && score === c.goal, "arrival");
    steer(262, right ? 434 : 690);
    tick(44);
    snap("ports");
    until(() => d().rebounds > 0, 540);
    check(
      !d().locked && d().reform > 0 && c.progress === score,
      "returning decoy",
    );
    snap("reform");
    steer(262, right ? 690 : 434);
    until(() => d().locked, 480);
    snap("breach");
    check(d().cracks === 1 && c.progress === score, "gate and score");
  } else if (mode === "guns") {
    const before = d().salvo;
    tap(66, 306);
    tick(42);
    check(!d().gunsOn && d().salvo === before, "hold fire");
    snap("silent");
    tap(66, 306);
    tick(24);
    check(d().gunsOn && d().salvo > before, "resume fire");
  } else if (mode === "return") {
    until(() => d().target >= 0, 820);
    const name = d().signal,
      first = calls.length;
    while (d().target >= 0 && !c.over) {
      const a = d(),
        p = a.couriers;
      if (p[0].x > 166) steer(255, Math.min(764, p[0].y + 129));
      else steer(255, Math.max(300, p[1].y - 129));
      if (a.replayed) snap("repeat");
      tick(4);
    }
    check(!c.wrong && !c.progress, "pass without collision");
    until(() => d().target >= 0, 750);
    check(
      d().signal === name && calls.length === first && heard.includes(name),
      "same call",
    );
  } else if (mode === "sites") {
    const seen = new Set();
    for (let i = 0; i < 680 && !c.over; i++) {
      const a = d();
      for (const v of a.sites)
        if (v.x > 280 && v.x < 589 && v.word) {
          seen.add(v.kind);
          snap("mount" + v.kind);
          check(v.live === (a.signal === v.word), "wrong active mount");
        }
      if (seen.size === 2) break;
      if (a.target >= 0) {
        const p = a.couriers[a.target];
        if (p.x < 435 || a.target === 0)
          steer(264, Math.max(300, Math.min(765, p.y)));
        else steer(264, Math.min(761, a.couriers[0].y + 170));
      } else if (i % 7 === 0) steer(264, 560);

      tick(5);
    }
    check(seen.size === 2, "both mounts");
  } else {
    until(() => d().target >= 0, 820);
    const i = mode === "miss" ? 1 - d().target : d().target;
    snap("call");

    steer(309, i ? 662 : 463);
    for (let j = 0; j < 250 && d().target >= 0; j++) {
      const a = d();
      if (i === 1 && a.couriers[0].x > 226)
        steer(309, Math.min(770, a.couriers[0].y + 155));
      else steer(309, Math.max(290, Math.min(776, a.couriers[i].y)));
      tick(3);
    }
    if (mode === "miss")
      check(c.progress === 0 && c.wrong === 1 && c.lives === 2, "miss");
    else {
      check(
        c.progress === 1 && !c.wrong && d().tier === 2 && d().boost > 0,
        "twin",
      );
      if (mode === "equip") {
        const a = d();
        const btn = document.querySelector("#pal-thumbs button");
        btn.setPointerCapture = () => {};
        btn.dispatchEvent(
          new PointerEvent("pointerdown", {
            pointerId: 6,
            bubbles: true,
            cancelable: true,
          }),
        );
        btn.dispatchEvent(
          new PointerEvent("pointerup", { pointerId: 6, bubbles: true }),
        );
        check(a.bank > 0 && d().bank === 0, "equip");
      }
    }
  }
  tick(9);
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
        process.env.MODES || "stick,sites,hit,miss,equip,guns,return,gate"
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
