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
  q.play("comecocos", undefined, undefined, level);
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
    if ((!mode.startsWith("fruit") && ![1, 6, 10].includes(level)) || shots[id])
      return;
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
  if (mode === "left" || mode === "right") {
    tap(mode === "left" ? 90 : 630, 925);
    until(() => d().steps > 0, 90);
    check(mode === "left" ? d().a < 162 : d().a > 162, "move");
  } else if (mode === "buffer") {
    tap(445, 925);
    tick(4);
    check(d().want === 2 && !d().steps, "buffer");
  } else if (mode === "turn") {
    tap(90, 925);
    until(() => d().steps > 0, 90);
    tap(630, 925);
    until(() => d().steps > 1, 90);
    check(d().a === 162, "reverse");
  } else if (mode.startsWith("fruit")) {
    until(() => d().call, 270);
    const order = d().call;
    const tiles = d().fruit;
    const correct = tiles[order.options.indexOf(order.target)];
    const other = tiles.find((tile) => tile !== correct);
    function walkTo(target, forbidden) {
      for (let move = 0; move < 120 && d().a !== target; move++) {
        const state = d(),
          queue = [state.a];
        const path = new Map([[state.a, -1]]);
        const dangerous = new Set(
          state.fright || state.grace
            ? []
            : state.hunters.filter((h) => !h.retreat).map((h) => h.a),
        );
        for (let i = 0; i < queue.length && !path.has(target); i++) {
          for (const [direction, next] of state.roads[queue[i]].entries()) {
            if (
              next < 0 ||
              next === forbidden ||
              dangerous.has(next) ||
              path.has(next)
            )
              continue;
            path.set(next, i ? path.get(queue[i]) : direction);
            queue.push(next);
          }
        }
        let direction = path.get(target);
        if (direction === undefined) {
          direction = state.roads[state.a].findIndex(
            (next) =>
              next >= 0 &&
              next !== forbidden &&
              !dangerous.has(next) &&
              next !== state.from,
          );
          if (direction < 0)
            direction = state.roads[state.a].findIndex(
              (next) => next >= 0 && next !== forbidden && !dangerous.has(next),
            );
        }
        check(direction >= 0, "escape turn available");
        tap(90 + 180 * direction, 925);
        until(() => d().steps > state.steps || d().dead, 50);
        check(!d().dead, "safe route to fruit");
      }
      check(d().a === target, "reached the fruit");
    }
    if (mode === "fruit-retry") {
      walkTo(other, correct);
      check(
        c.wrong === 1 && c.lives === 2 && c.progress === 0,
        "wrong fruit spends one life",
      );
      check(
        d().call.target === order.target &&
          d().missedFruit === other &&
          !d().favorPaid,
        "same word, no favor",
      );
      snap("wrong");
    }
    walkTo(correct, other);
    check(
      c.progress === 1 && d().fright >= 8 - 0.1 && d().favorPaid,
      "correct fruit reverses the chase",
    );
    snap("reward");
  } else {
    until(() => d().call, 250);
    check(d().fruit.length === 2 && d().route.length > 0, "order and trail");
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
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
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
        process.env.MODES || "left,right,buffer,turn,order"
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
