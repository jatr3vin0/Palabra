// Native table uses the guide to reach the new cabinet. All Clockmaker
// flights use timed pointer flips and real collision. It never calls its guide.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function play(mode) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  const random = Math.random;
  let seed = 713 * 31 + 10 * 427 + "flipper".length;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("flipper", undefined, undefined, 10);
  const c = q.session(),
    s = c.scene;
  const arena = () => s.realm().watchmaker;
  const shots = {},
    cues = [];
  if (mode === "audio") {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (arena() && typeof args[2] === "function") {
        const cue = { word, token: arena().serial, start: -1, end: -1 };
        const ended = args[0],
          started = args[2];
        args[0] = () => {
          cue.end = performance.now();
          ended();
        };
        args[2] = () => {
          cue.start = performance.now();
          started();
        };
        cues.push(cue);
      }
      say(word, ...args);
    };
  }
  function check(ok, msg) {
    if (!ok)
      throw Error(
        msg +
          " " +
          JSON.stringify({
            state: arena(),
            native: arena() ? undefined : s.dbg(),
            credit: c.progress,
            lives: c.lives,
          }),
      );
  }
  function tick(n) {
    for (let i = 0; i < n && !c.over; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function snap(name) {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (name) shots[name] = canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
  }
  function tap(x, y) {
    const r = canvas.getBoundingClientRect();
    const clientX = r.x + (x * r.width) / 720,
      clientY = r.y + (y * r.height) / 1000;
    const hit = document.elementFromPoint(clientX, clientY);
    check(
      hit === canvas,
      "covered control at " +
        x +
        "," +
        y +
        " by " +
        hit?.textContent?.slice(0, 80),
    );
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(
        new PointerEvent(type, {
          clientX,
          clientY,
          pointerId: 1,
          pointerType: "touch",
          buttons: type === "pointerdown" ? 1 : 0,
          bubbles: true,
          cancelable: true,
        }),
      );
  }
  function wait(ok, n = 2400) {
    for (let i = 0; i < n && !c.over && !ok(); i++) tick(1);
    check(ok(), "time to reach the expected table state");
  }
  snap();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let f = 0; f < 24000 && !c.over && !arena(); f += 5) {
    s.solve();
    tick(5);
  }
  Math.random = random;
  check(
    arena()?.room === 0 && c.progress === c.goal,
    "native Celestial Crown leads to Relojero",
  );
  const credit = c.progress,
    wrong = c.wrong;
  let rejected = false,
    drained = false,
    double = false,
    stoppedAtGate = false;
  const lane = [203, 360, 517];
  const flip = [128, 590];
  tick(126);
  const settleCall = async () => {
    if (mode !== "audio") {
      wait(() => arena().wait <= 0);
      return;
    }
    const token = arena().serial;
    const deadline = performance.now() + 7200;
    while (
      !cues.some((item) => item.token === token && item.end >= 0) &&
      performance.now() < deadline
    ) {
      tick(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    check(
      cues.some(
        (item) =>
          item.token === token &&
          item.word === arena().words[arena().target] &&
          item.end >= 0,
      ),
      "actual called word audio",
    );
  };
  function plunge(i) {
    tap(lane[i], 204);
    tap(360, 921);
  }
  for (let phase = 0; phase < 3; phase++) {
    check(arena().room === phase, "correct bespoke table phase");
    await settleCall();
    snap("opening-" + phase);
    if (phase === 0 && mode === "wrong") {
      const a = arena(),
        hearts = c.lives;
      plunge((a.target + 1) % a.words.length);
      wait(() => arena().serve && arena().serial !== a.serial, 600);
      check(
        c.lives === hearts - 1 &&
          arena().target === a.target &&
          arena().hits === 0,
        "incorrect physical lane costs one life without scoring",
      );
      rejected = true;
      snap("wrong-lane");
      await settleCall();
      wait(() => !arena().reload, 300);
    }
    if (phase === 0 && mode === "drain") {
      const a = arena(),
        hearts = c.lives;
      plunge(a.target);
      wait(() => arena().resaves > 0, 2100);
      snap("saved");
      wait(() => arena().serve && !c.over, 2700);
      check(
        c.lives === hearts - 1 &&
          arena().target === a.target &&
          c.progress === credit,
        "real unprotected drain spends one heart, with no word regrade",
      );
      drained = true;
      await settleCall();
      wait(() => !arena().reload);
    }
    for (
      let frames = 0;
      frames < 14000 && !c.over && arena().room === phase && !arena().done;
      frames += 4
    ) {
      const a = arena();
      if (a.serve && !a.reload) {
        await settleCall();
        plunge(a.target);
      }
      if (a.multiball && a.live === 2 && !double) {
        double = true;
        snap("multiball");
      }
      if (phase === 2 && a.blocked && !stoppedAtGate) {
        stoppedAtGate = true;
        snap("shutters");
      }
      for (const b of a.balls) {
        if (!b.live || b.chute || a.launchTime || b.vy < 10 || b.y < 651)
          continue;
        const lead = b.y + b.vy * 0.077;
        const projectedX = b.x + b.vx * 0.079;
        if (lead > 752 && b.y < 832) {
          tap(flip[projectedX < 360 ? 0 : 1], 920);
          if (
            Math.abs(projectedX - 360) < 38 &&
            !a.tilt &&
            a.save <= 0 &&
            a.nudges < 2
          )
            tap(360, 906);
        } else if (b.y >= 832 && a.magnet && a.save <= 0) tap(360, 969);
      }
      if (a.hits === 2 && phase === 2 && !shots.dial) snap("dial");
      tick(4);
    }
    if (phase !== 2) {
      wait(() => arena().room > phase);
      tick(91);
    } else wait(() => c.over);
  }
  check(
    c.endWin &&
      arena().done &&
      arena().hits === 3 &&
      c.progress === credit &&
      c.wrong === wrong,
    "win using physical flips without regrading Spanish",
  );
  check(
    double && stoppedAtGate && arena().kickCount > 0,
    "two actual balls, live gate and flippers all exercised",
  );
  if (mode === "audio")
    check(
      cues.length >= 3 &&
        cues.every(
          (cue, i) =>
            cue.start >= 0 &&
            cue.end >= cue.start &&
            (!i || cues[i - 1].end <= cue.start),
        ),
      "lane calls play in sequence",
    );
  snap("victory");
  return {
    credit,
    lives: c.lives,
    rejected,
    drained,
    double,
    stoppedAtGate,
    cues,
    shots,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && lib.name() !== process.env.BROWSER) continue;
    const browser = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,drain").split(
        ",",
      )) {
        const page = await browser.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        const errors = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        await page.waitForFunction(() => window.__quest, null, {
          timeout: 60000,
        });
        if (process.env.PLAY_URL) await page.tap("#play");
        await page.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          __quest.engine.canvas.setPointerCapture = () => {};
        });
        const { shots, ...result } = await page.evaluate(play, mode);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [name, data] of Object.entries(shots))
            fs.writeFileSync(
              process.env.SHOTS +
                "/" +
                [lib.name(), mode, name].join("-") +
                ".jpg",
              Buffer.from(data, "base64"),
            );
        }
        console.log(
          JSON.stringify({
            status: "PASS",
            browser: lib.name(),
            mode,
            ...result,
          }),
        );
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
