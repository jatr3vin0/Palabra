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
  q.play("simon", undefined, undefined, level);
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
  const hit = (i) => tap(d().x[i], d().y[i]);
  const ready = () =>
    d().phase === "echo" && !d().lock && (!d().boss || d().live);
  const play = () => {
    until(ready, 1300);
    const a = d();
    hit(a.seq[a.reverse ? a.seq.length - 1 - a.index : a.index]);
    tick(2);
  };
  if (mode === "duet") {
    for (
      let n = 0;
      n < 80 && !(d().duet && ready() && d().index === d().voiceIndex);
      n++
    ) {
      until(ready, 1300);
      if (d().duet && d().index === d().voiceIndex) break;
      play();
    }
    const a = d(),
      n = heard.length,
      credit = c.progress;
    check(
      a.duet && !a.reverse && a.shield && a.index === a.voiceIndex,
      "duet before miss",
    );
    hit((a.seq[a.index] + 1) % 4);
    tick(1);
    check(
      c.wrong === 1 && c.lives === 2 && c.progress === credit,
      "spoken miss",
    );
    until(ready, 1400);
    check(
      heard.length > n && d().seq[a.index] === a.seq[a.index],
      "same duet retry",
    );
    snap("reprise");
    for (let i = 0; i < 130 && d().phase !== "coda"; i++) play();
    until(() => d().remix === 3, 520);
    snap("chord");
    check(c.progress === c.goal && c.wrong === 1 && c.lives === 2, "coda");
  } else if (mode === "first") {
    play();
    check(d().index === 1, "first pad");
  } else if (mode === "early") {
    hit(d().seq[0]);
    check(
      d().phase === "listen" && d().rounds === 0 && c.lives === 3,
      "listen",
    );
  } else if (mode === "wrong") {
    while (d().rounds === 0) play();
    until(ready, 1200);
    while (d().index !== d().solo) play();
    until(ready, 240);
    const w = d().seq[d().solo];
    hit((w + 1) % 4);
    tick(2);
    check(c.wrong === 1 && c.lives === 2 && c.progress === 0, "single miss");
    snap("wrong");
    until(ready, 1200);
    check(d().seq[d().solo] === w, "order replay");
    while (!c.progress) play();
  } else {
    for (let i = 0; i < 120; i++) {
      if (mode === "tempo" && d().rounds === 2) break;
      if (
        mode === "boss" &&
        d().phase === "extend" &&
        d().rounds === (level === 1 ? 7 : level === 2 ? 9 : 11)
      ) {
        until(() => d().boss, 300);
        break;
      }
      play();
    }
    if (mode === "tempo")
      check(d().rounds === 2 && d().pace > 0.9, "slow movement");
    else {
      check(d().boss, "boss");
      until(() => d().phase === "echo", 520);
      snap("listen");
      until(ready, 250);
      snap("beat");
      play();
      check(d().index === 1, "boss beat");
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
        process.env.MODES || "first,wrong,early,tempo,boss,duet"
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
