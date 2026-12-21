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
  q.play("bombas", undefined, undefined, level);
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
    if ((!mode.startsWith("tool") && ![1, 6, 10].includes(level)) || shots[id])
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
  if (mode === "plant" || mode === "blast") {
    tap(635, 926);
    tick(3);
    check(d().seeds.length === 1, "plant");
    if (mode === "blast") {
      until(() => !d().seeds.length, 300);
      check(
        c.lives === 2 && !c.wrong && !c.progress,
        "a spark costs health without grading Spanish",
      );
      snap("blast");
    }
  } else if (mode.startsWith("tool")) {
    const controls = [70, 213, 355, 497];
    function walkTo(target, forbidden) {
      for (let n = 0; d().pos !== target && n < 60; n++) {
        const state = d();
        const q = [state.pos];
        const route = new Map([[state.pos, -1]]);
        for (let j = 0; j < q.length && !route.has(target); j++) {
          const p = q[j],
            col = p % 9;
          const neighbors = [
            col ? p - 1 : -1,
            p - 9,
            p + 9,
            col < 8 ? p + 1 : -1,
          ];
          for (let dir = 0; dir < 4; dir++) {
            const next = neighbors[dir];
            if (
              next < 0 ||
              next >= 81 ||
              state.wall[next] ||
              route.has(next) ||
              next === forbidden
            )
              continue;
            route.set(next, j ? route.get(p) : dir);
            q.push(next);
          }
        }
        check(route.has(target), "connected path to the tool");
        tap(controls[route.get(target)], 926);
        tick(3);
        until(() => !d().walk, 120);
      }
      check(d().pos === target, "arrive on tool tile");
    }
    const state = d();
    const i = state.call.options.indexOf(state.call.target);
    if (mode === "tool-retry") {
      walkTo(state.slots[1 - i], state.slots[i]);
      check(
        c.wrong === 1 && c.lives === 2 && !c.progress && !d().favor,
        "wrong pickup costs one life",
      );
      check(
        d().call.target.id === state.call.target.id,
        "same word after miss",
      );
      tick(45);
      check(c.lives === 2 && c.wrong === 1, "one debit while standing still");
      snap("retry");
    }
    walkTo(state.slots[i], state.slots[1 - i]);
    check(
      c.progress === 1 && d().kick && d().capacity >= 2 && d().favor,
      "correct tool grants favor",
    );
    snap("earned");
  } else {
    if (mode === "board") tap(196, 257);
    else tap(mode === "right" ? 502 : 356, 923);
    tick(8);
    check(d().pos === (mode === "down" ? 9 : 1), "walk");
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
        process.env.MODES || "right,down,board,plant,tool"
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
