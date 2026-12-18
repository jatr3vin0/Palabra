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
  q.play("arcoiris", undefined, undefined, level);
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
  if (mode === "far" || mode === "cancel" || mode === "far-wrong") {
    const word = d().cache.target,
      correct = d().cache.options[1].id === word.id ? 1 : 0;
    const goal = mode === "far-wrong" ? 1 - correct : correct;
    const direction = goal ? 70 : 210;
    fire("down", direction, 932);
    until(() => (goal ? d().hero.x < 151 : d().hero.x > 569), 150);
    fire("up", direction, 932);
    const start = d().hero.x;
    tap(goal ? 505 : 215, 654);
    tick(6);
    check(
      !c.progress &&
        !c.wrong &&
        d().aimed === goal &&
        Math.abs(d().hero.x - start) > 3,
      "approach",
    );
    snap("aim");
    if (mode === "cancel") {
      tap(498, 930);
      tick(12);
      check(
        d().aimed === -1 && d().hero.h > 20 && !c.progress && !c.wrong,
        "jump interrupts",
      );
    } else {
      until(() => c.progress || c.wrong, 150);
      if (mode === "far-wrong") {
        check(
          c.wrong === 1 &&
            c.lives === 2 &&
            d().cache.target.id === word.id &&
            !c.progress,
          "far debit",
        );
        tap(goal ? 505 : 215, 654);
        tick(6);
        check(c.wrong === 1 && c.lives === 2 && !c.progress, "no double bill");
        tick(60);
        const second = d().cache.options[1].id === word.id ? 1 : 0;
        tap(second ? 505 : 215, 654);
        until(() => c.progress, 180);
      }
      check(
        c.progress === 1 &&
          c.wrong === Number(mode === "far-wrong") &&
          d().boosts === 1,
        "selected gem",
      );
    }
  } else if (mode === "empty") {
    tap(d().cache.target === d().cache.options[1] ? 80 : 642, 420);
    tick(4);
    check(
      !c.progress && !c.wrong && d().arcs.length === 1 && d().cache,
      "empty cast",
    );
  } else if (mode === "jump") {
    tap(498, 930);
    tick(9);
    check(d().hero.h > 15, "jump");
  } else {
    const cast = (ok) => {
      const a = d().cache;
      const right = a.options[1].id === a.target.id;
      tap(ok === right ? 520 : 205, 560);
      tick(1);
      return a.target.id;
    };
    if (mode === "retry") {
      const w = cast(false);
      check(c.lives === 2 && c.wrong === 1 && !c.progress, "loss");
      snap("miss");
      check(d().cache.target.id === w, "retry");
      tick(52);
    }
    cast(true);
    check(c.progress === 1 && d().boosts === 1, "freeze");
    if (mode === "jewels") {
      const start = c.extraCoins;
      for (let ink = 0; ink < 7; ink++) {
        if (ink) {
          // Alternate facing on the starting shelf, using real touch events.
          tap(d().hero.x > 360 ? 180 : 540, 550);
          tick(1);
        }
        tap(360, 932);
        tick(5);
        check(
          d().order === ink && d().jewelDrop.ink === ink,
          "physical drop " + ink,
        );
        const x = d().jewelDrop.x > d().hero.x ? 211 : 65;
        if (!ink) snap("fall");
        fire("down", x, 930);
        until(() => d().order === ink + 1, 135);
        fire("up", x, 930);
        tick(5);
        check(
          c.extraCoins === start + ink + 1 + (ink === 6 ? 10 : 0) &&
            d().jewelDrop.ink < 0,
          "one payout " + ink,
        );
        check(!c.wrong && c.progress === 1, "no free word");
      }
      const cycle = [
        "Rojo",
        "Naranja",
        "Amarillo",
        "Verde",
        "Azul",
        "Añil",
        "Violeta",
        "Rojo",
      ];
      check(
        heard.filter((t) => cycle.includes(t)).join("|") === cycle.join("|"),
        "ordered color calls",
      );
      snap("rainbow");
      check(d().glory > 0 && d().frost > 5 && d().shortcut, "full set");
    }
    if (mode === "collapse") {
      tap(360, 932);
      tick(6);
      check(
        d().arcs.some((a) => a.sink > 0),
        "collapse",
      );
    }
    if (mode === "climb") {
      const x = d().hero.face > 0 ? 211 : 65;
      fire("down", x, 930);
      tick(32);
      fire("up", x, 930);
      check(d().hero.h > 28, "climb");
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
        process.env.MODES ||
        "jump,gem,collapse,climb,retry,jewels,far,cancel,far-wrong,empty"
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
