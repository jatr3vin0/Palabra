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
  q.play("adivina", undefined, undefined, level);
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
    if ((!["rush", "wardHit"].includes(mode) && ![1, 6, 10].includes(level)) || shots[id]) return;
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
  const keys = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  const secret = () =>
    c.cur.es
      .toLocaleUpperCase("es")
      .replaceAll("Ñ", "!")
      .normalize("NFD")
      .replaceAll("!", "Ñ")
      .replace(/[^A-ZÑ]/g, "");
  function press(k) {
    const i = k === "OK" ? 27 : keys.indexOf(k);
    check(i >= 0, "unknown key");
    tap(51 + (i % 7) * 103, 645 + 101 * Math.floor(i / 7));
    tick(1);
  }
  function enter(text) {
    for (const k of text) press(k);
    press("OK");
  }
  const initial = secret(),
    missing = [...keys].filter((k) => !initial.includes(k));
  if (level <= 2) check(d().seen && d().pictured, "picture");
  if (mode === "edit") {
    press("Ñ");
    check(d().entry === "Ñ", "ñ");
    tap(653, 366);
    check(!d().entry, "erase");
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "á", bubbles: true }),
    );
    check(d().entry === "A", "accent");
    tap(653, 516);
    check(d().cash === 0 && d().clue[0] === initial[0], "reveal");
  } else if (mode === "door") {
    enter(initial[0] + missing[0].repeat(initial.length - 1));
    check(d().run === 1 && d().wolf === 1, "race");
    const cash = d().cash;
    tap(653, 566);
    check(d().gate === 0 && d().cash === cash, "door queued");
    until(() => d().tour === 1, 240);
    check(d().cash === cash + 1, "door arrived");
    snap("paid");
  } else if (mode === "rush" || mode === "wardHit") {
    enter(initial[0] + missing[0].repeat(initial.length - 1));
    const cash = d().cash;
    const open = mode === "rush";
    const lives = c.lives;
    // Delay selecting the green door until the local ward is in the
    // desired state. The first press queues travel and the second risks it.
    until(() => d().wardReadyAt(0) === open, 260);
    tap(653, 566);
    check(d().gate === 0, "green door queued");
    snap("ward");
    tap(653, 566);
    check(d().rush === (open ? 1 : -1), "second press checks the ward");
    until(() => d().tour === 1, 240);
    check(!c.progress && !c.wrong && secret() === initial, "ward keeps the word in play");
    check(c.lives === lives - Number(!open && level >= 8), "ward life consequence");
    if (!open) check(d().cash === cash + Number(level >= 8), "ward coin consequence");
    snap("arrival");
  } else if (mode === "snare") {
    enter(initial.slice(0, 2) + missing[0].repeat(initial.length - 2));
    check(d().run === 2 && d().wolf === 1, "earn two keys");
    for (let j = 0; j < 2; j++) {
      tap(653, 566);
      until(() => d().tour === j + 1, 300);
    }
    check(
      d().wolf === 0 && d().limit === 7 && d().snare > 0 && !c.progress,
      "pushback",
    );
    tick(22);
    snap("retreat");
    for (let i = 1; i <= 5; i++) enter(missing[i].repeat(initial.length));
    check(!d().wait && d().limit === 7 && d().wolf === 5, "last turn");
    snap("last");
    enter(initial);
    check(c.progress === 1 && c.lives === 3 && !c.wrong, "seventh guess");
  } else if (mode === "dailyLoss") {
    for (let i = 1; i < c.goal; i++) {
      enter(secret());
      until(() => !d().wait, 420);
    }
    const boss = secret(),
      n = d().limit;
    const absent = [...keys].filter((k) => !boss.includes(k));
    for (let i = 0; i < n; i++) enter(absent[i].repeat(boss.length));
    check(c.wrong === 1 && d().repeat, "chest loss");
    until(() => !d().wait, 420);
    check(secret() === boss && d().dailyTurns === n, "same boss");
    enter(boss);
    check(
      d().tier === 1 && d().dailyTurns === n + 1 && c.progress === c.goal,
      "retry bronze",
    );
    tick(44);
    snap("bronze");
  } else if (mode === "retry") {
    for (let i = 0; i < 6 && !d().wait; i++)
      enter(missing[i].repeat(initial.length));
    check(c.lives === 2 && c.wrong === 1 && d().fall && d().repeat, "wolf");
    snap("lost");
    until(() => !d().wait, 500);
    check(secret() === initial, "retry word");
    enter(initial);
    check(c.progress === 1, "recovered");
  } else if (mode === "trap") {
    enter(missing[0].repeat(initial.length));
    enter(missing[0] + missing[1].repeat(initial.length - 1));
    check(
      d().limit === (level >= 4 ? 5 : 6) && d().wolf === (level >= 4 ? 3 : 2),
      "trap",
    );
  } else if (mode === "tower") {
    for (let i = 0; i < c.goal; i++) {
      check(!d().wait && d().floor === i + 1, "floor");
      check(d().limit === 6 - Number(i >= 2) - Number(i >= 4), "turn budget");
      if (i === c.goal - 1) snap("daily");
      enter(secret());
      check(c.progress === i + 1 && d().success, "grade");
      if (i < c.goal - 1) until(() => !d().wait, 420);
    }
    check(d().tier === 3 && d().medal === 3 && d().album >= 1, "medal");
    tick(38);
    snap("treasure");
  }
  tick(9);
  snap("result");

  return {
    shots,
    goal: c.goal,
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
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "edit,door,retry,trap,tower,snare,dailyLoss,rush,wardHit"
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
