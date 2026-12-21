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
  q.play("honda", undefined, undefined, level);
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
  if (mode === "dive" || mode === "fan" || mode === "ghost") {
    tap(mode === "dive" ? 270 : mode === "fan" ? 630 : 90, 941);
    fire("down", 163, 727);
    fire("move", 141, 774);
    fire("up", 141, 774);
    tick(6);
    check(d().orb, "launched");
    if (mode === "ghost") {
      until(() => d().reveal > 0, 80);
      check(d().sign === 1, "abajo");
      snap("banner");
      until(() => !d().orb && !d().cool);
      check(d().reveal > 7.8, "aim clock");
      check(!c.wrong && !c.progress, "banner graded");
      fire("down", 163, 727);
      fire("move", 95, 853);
      snap("ghost");
      until(() => d().reveal <= 0);
      fire("up", 163, 727);
    } else {
      tap(270, 555);
      check(d().activated, "activation");
      if (mode === "fan") check(d().split.length === 2, "split");
      else check(d().orb.vy >= 440, "dive");
      tick(6);
      snap("ability");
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
  const choice =
    mode === "gold"
      ? 0
      : ["wood", "flight", "blast", "split", "wrong"].indexOf(mode);
  tap(90 + 180 * (choice % 4), 941);
  check(d().chosen === choice % 4, "verb");
  const first = d().word;
  const col = mode === "wrong" ? 1 - d().target : d().target;
  let found,
    best = -1;
  const layout = d().pieces;
  for (let x = 20; x <= 150; x += 4)
    for (let y = 880; y >= 708; y -= 4) {
      const vx = (163 - x) * 5.9,
        vy = (727 - y) * 6.65;
      for (let j = 1; j < 277; j++) {
        const t = j / 180,
          X = 163 + vx * t,
          Y = 727 + vy * t + 561 * t * t;
        if (X > 735 || Y > 892) break;
        const p = layout.find(
          (p) =>
            Math.abs(p.x - X) < p.w / 2 + 15 &&
            Math.abs(p.y - Y) < p.h / 2 + 15,
        );
        if (!p) continue;
        const quality =
          p.w / 2 + 15 - Math.abs(p.x - X) + (p.h / 2 + 15 - Math.abs(p.y - Y));
        if (
          p.col === col &&
          (mode !== "gold" || p.kind === "gem") &&
          quality > best
        ) {
          best = quality;
          found = { x, y };
        }
        break;
      }
    }
  check(!!found, "arc");
  fire("down", 163, 727);
  fire("move", found.x, found.y);
  snap("pull");
  fire("up", found.x, found.y);
  tick(5);
  check(d().orb, "release");
  until(() => !d().orb, 420);
  if (mode === "wrong")
    check(
      c.wrong === 1 &&
        c.lives === 2 &&
        !c.progress &&
        d().word === first &&
        !d().refunds,
      "wrong",
    );
  else check(!c.wrong && c.progress === 1 && d().refunds === 1 && d().favor, "refund and favor");
  if (mode === "gold") {
    check(d().gold && d().medal & 4, "gold reward");
    until(() => !d().cool && !d().clear);
    snap("gold");
    fire("down", 163, 727);
    fire("move", 95, 853);
    fire("up", 95, 853);
    tick(5);
    tap(630, 941);
    check(
      d().wild && d().verb === 3 && d().activated && d().split.length === 2,
      "wild choice",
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
        process.env.MODES || "wood,flight,blast,split,wrong,dive,fan,ghost,gold"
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
