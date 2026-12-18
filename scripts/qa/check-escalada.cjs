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
  q.play("escalada", undefined, undefined, level);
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

  if (mode === "flight") {
    let last = 0,
      earned = 0;
    tap(360, 720);
    for (let i = 0; i < 1400 && !c.over; i++) {
      const a = d();
      if (a.haloLive) {
        if (a.flightRow !== last) {
          last = a.flightRow;
          earned = c.progress;
          check(
            heard.includes(a.engine === 1 ? "sombrero" : "Cohete"),
            "launch cue",
          );
          snap("flight" + last);
        }
        tap(a.haloX, 720);
      } else {
        if (a.haloFlash) {
          check(c.progress === earned && a.armor, "catch is not a grade");
          snap("reward" + last);
        }
        const high = a.h + Math.max(0, a.v) ** 2 / 3480;
        let n = a.next || 5;
        while (n > 0 && a.rows[n][0].h > high) n--;
        if (n % 15 === 14 && !a.flights) n--;
        const pad = a.rows[n][n === a.next && a.word ? a.choice : 0];
        tap(pad.x + pad.amp * Math.sin(a.drift + n), 720);
      }
      tick(5);
      if (d().halos && !d().haloFlash) break;
    }
    check(
      d().halos === 1 &&
        d().flights === 1 &&
        d().flightRow === 13 &&
        c.wrong === 0 &&
        c.lives === 3,
      "first flight reward",
    );
  } else if (mode === "left" || mode === "right") {
    const side = mode === "left" ? -1 : 1;
    fire("down", side === 1 ? 702 : 18, 480);
    until(() => d().wraps, 90);
    tick(6);
    check(
      d().edge === side &&
        d().portal &&
        (side === 1 ? d().x < 150 : d().x > 570),
      "edge crossing",
    );
    snap("wrap");
    fire("up", 360, 480);
    check(c.progress === 0 && c.wrong === 0, "no free answer");
  } else if (mode === "idle") {
    tick(200);
    check(
      d().ready && d().bounces === 0 && d().h === 0 && !c.progress,
      "wait for steering",
    );
  } else {
    const l = c.lives;
    function land(n, i = 0) {
      const p = d().rows[n][i],
        b = d().bounces;
      for (let k = 0; k < 35 && d().bounces === b && !d().death; k++) {
        const x = p.x + p.amp * Math.sin(d().drift + n);
        tap(x, 720);
        tick(5);
      }
      check(d().top === n && !d().death && d().bounces > b, "reach " + n);
    }
    for (let n = 1; n <= 4; n++) land(n);
    check(!!d().word && !c.progress, "await landing");
    snap("choice");
    const name = d().word;
    if (mode === "retry") {
      land(5, 1 - d().choice);
      check(
        c.lives === l - 1 &&
          c.wrong === 1 &&
          !c.progress &&
          d().retry &&
          d().word === name,
        "same order after loss",
      );
      snap("gust");
      tick(63);
      check(
        c.wrong === 1 && !c.progress && d().word === name,
        "no repeated damage",
      );
    }
    land(5, d().choice);
    // A late turn can touch the original pad once more before crossing.
    if (mode === "retry" && !c.progress) {
      check(
        d().retry &&
          d().turned &&
          c.wrong === 1 &&
          c.lives === l - 1 &&
          d().word === name &&
          !d().drops &&
          !d().boosts,
        "ungraded physical rebound",
      );
      until(() => c.progress > 0, 105);
    }
    check(
      c.progress === 1 &&
        c.wrong === Number(mode === "retry") &&
        d().phase > 3 &&
        d().boosts === 1 &&
        !d().word,
      "powered jump",
    );
    snap("bonus");
  }
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    flights: d().flights,
    halos: d().halos,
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
        process.env.MODES || "left,right,hit,retry,idle,flight"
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
