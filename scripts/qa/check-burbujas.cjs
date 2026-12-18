// Drive the canvas with pointer events. Only the portal run consults solve().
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
  let pack;
  if (mode === "small") {
    q.play("burbujas", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("burbujas", pack, undefined, level);
  // Use a fresh yellow opening for the left support cut, before any input.
  if (mode.startsWith("wild")) {
    for (let i = 0; i < 80 && q.session().scene.dbg().loaded !== 1; i++) {
      q.closeAll();
      q.play("burbujas", pack, undefined, level);
    }
  }
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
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
    if (
      (mode !== "fuse" &&
        !mode.startsWith("wild") &&
        ![1, 6, 10].includes(level)) ||
      shots[id]
    )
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

  const shoot = (x, y) => {
    until(() => d().reload <= 0);
    tap(x, y);
    until(() => d().phase === "aim");
  };
  const a = d(),
    l = c.lives;
  if (mode === "fuse") {
    check(a.loaded === 0 && a.next === 2, "initial pair");
    const ignite = (i) => {
      const target = d().board.find(
        (b) => b.chain === i && b.c === (i === 1 ? 1 : 7),
      );
      check(target, "marked target");
      until(() => d().reload <= 0);
      tap(target.x, target.y);
      until(() => d().phase === "fuse" || d().phase === "aim", 240);
      check(d().phase === "fuse", "start spark");
      const size = d().rows;
      tick(4);
      check(d().rows === size, "no instant pop");
      snap("lit" + i);
      until(() => d().burning > 0 || d().phase === "aim");
      check(d().phase === "fuse" && d().rows < size, "travelling front");
      snap("hop" + i);
      until(() => d().phase === "aim");
    };
    ignite(1);
    until(() => heard.includes("azul"));
    check(
      heard.indexOf("Primero rojo, después azul") >= 0 &&
        heard.indexOf("Primero rojo, después azul") < heard.indexOf("azul"),
      "order before blue",
    );
    check(
      d().fuse === 1 && d().loaded === 2 && heard.includes("azul"),
      "blue cue",
    );
    const coins = c.extraCoins;
    ignite(2);
    check(c.extraCoins >= coins + 3 && d().stage > a.stage, "detonate");
    check(!c.progress && c.lives === l, "ungraded");
    snap("cascade");
  } else if (mode === "charge" || mode.startsWith("wild")) {
    tap(a.answer ? 150 : 570, 851);
    check(
      c.lives === l - 1 &&
        d().target === a.target &&
        !c.progress &&
        !d().charge,
      "penalty",
    );
    tick(95);
    tap(a.answer ? 570 : 150, 851);
    check(c.progress === 1 && d().charge === 2, "word");
    const after = heard.length;
    shoot(360, 510);
    check(d().charge === 1, "shot");
    const active = d().wild >= 0 ? d().wild : d().loaded;
    const expected = ["rojo", "amarillo", "azul", "verde", "morado"][active];
    until(() => heard.slice(after).includes(expected), 360);
    if (mode.startsWith("wild")) {
      check(d().wild >= 0, "wild active");
      const color = d().wild;
      snap("choice");
      tap(360, 789);
      check(d().wild === color, "ignore tap outside cards");
      if (mode === "wildTimeout") until(() => d().wild < 0);
      else tap((((color + Number(mode === "wildMiss")) % 4) + 0.5) * 180, 875);
      check(
        d().loaded === (mode === "wildHit" ? color : 7) && d().wild < 0,
        "wild shot",
      );
      check(c.progress === 1 && d().charge === 1, "wild credit");
    }
    snap("charged");
  } else if (mode === "swap") {
    tap(62, 710);
    tap(62, 710);
    check(d().loaded === a.spare && d().spare === a.loaded, "held");
    fire("down", 320, 714);
    fire("move", 548, 712);
    fire("up", 548, 712);
    check(Math.abs(d().x - 548) < 1 && !d().shots, "slide");
  } else if (mode === "guide") {
    fire("down", 360, 420);
    fire("move", 360, 420);
    s.draw(g);
    const guide = d().guide;
    fire("up", 360, 420);
    until(() => d().phase === "aim");
    const b = d();
    if (![3, 8, 9].includes(level))
      check(
        Math.hypot(guide.x - b.impact.x, guide.y - b.impact.y) < 8,
        "forecast",
      );
  } else if (mode === "five") {
    tap(600, 956);
    snap("start");
    for (const i of [0, 1, 2, 3, 4]) {
      const target = d().board.find(
        (b) => b.r === 1 && b.c === (i === 4 ? 7 : i * 2),
      );
      check(target, "pair");
      shoot(target.x, target.y);
    }
    until(() => s.encounter());
    check(
      [
        "Quedan cinco",
        "Quedan cuatro",
        "Quedan tres",
        "Quedan dos",
        "Queda uno",
      ].every((t) => heard.includes(t)),
      "counts",
    );
    check(s.encounter() && d().shots === 5 && !c.progress, "star");
  } else if (mode === "tower") {
    tap(360, 956);
    until(() => d().minute >= 1, 12500);
    check(!c.over && d().minute >= 1, "minute");
    snap("tower");
  } else if (mode === "duel") {
    tap(120, 956);
    until(() => d().drops > 0);
    tap(360, 715);
    until(() => d().caught);
    check(d().rival >= 1, "counter");
    snap("duel");
  } else if (mode === "rescue" || mode === "miss") {
    until(() => d().gold, 22000);
    check(c.lives === l, "early loss");
    snap("danger");
    if (mode === "rescue") {
      tap(d().answer ? 570 : 150, 851);
      const b = d().board.reduce((p, v) => (v.y > p.y ? v : p));
      shoot(b.x, b.y);
    } else shoot(360, 565);
    check(d().shots === 1 && c.lives >= l - 1, "gold shot");
  } else if (mode === "bank") {
    shoot(685, 668);
    check(d().bank > 0, "ricochet");
    snap("bank");
  } else {
    for (let j = 0; j < 1300 && !c.over && !s.encounter(); j++) {
      if (d().boss) snap("ring" + d().core);
      const p = s.solve();
      if (p) tap(p.x, p.y);
      tick(8);
    }
    check(d().won && d().roof && s.encounter(), "rear strike");
    check(
      heard.filter((v) =>
        ["rojo", "amarillo", "azul", "verde", "morado"].includes(v),
      ).length >= 39,
      "rapid ammo calls",
    );
  }
  return {
    shots,
    heard,
    progress: c.progress,
    lives: c.lives,
    bank: d().bank,
    gold: d().gold,
    core: d().core,
    won: d().won,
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
        "charge,guide,swap,five,tower,duel,rescue,miss,bank,portal,fuse,wildHit,wildMiss,wildTimeout"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          if (mode === "portal" && level !== 10) continue;
          if (mode.startsWith("wild") && level !== 4) continue;
          if (mode === "fuse" && level !== 2) continue;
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
