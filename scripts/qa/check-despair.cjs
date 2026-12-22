// The native climb uses its normal guide to enter the finale. All three
// finale rooms use actual thumb, jump and USE input, never the finale guide.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function play(mode) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  let seed = 713 * 31 + 10 * 427 + "barriles".length;
  const originalRandom = Math.random;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("barriles", undefined, undefined, 10);
  const c = q.session(),
    s = c.scene;
  const z = () => s.realm().despair;
  const audio = [],
    shots = {};
  if (mode === "audio") {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (z() && typeof args[2] === "function") {
        const cue = { word, token: z().serial, start: -1, end: -1 };
        const finish = args[0],
          start = args[2];
        args[0] = () => {
          cue.end = performance.now();
          finish();
        };
        args[2] = () => {
          cue.start = performance.now();
          start();
        };
        audio.push(cue);
      }
      say(word, ...args);
    };
  }
  const check = (condition, msg) => {
    if (!condition)
      throw Error(
        msg +
          " " +
          JSON.stringify({
            state: z(),
            native: z() ? undefined : s.dbg(),
            lives: c.lives,
            progress: c.progress,
          }),
      );
  };
  function tick(frames) {
    for (let i = 0; i < frames && !c.over; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function snapshot(name) {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (name) shots[name] = canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
  }
  function pointer(event, x, y, id = 1) {
    const b = canvas.getBoundingClientRect();
    const clientX = b.x + (x * b.width) / 720,
      clientY = b.y + (y * b.height) / 1000;
    const hit = document.elementFromPoint(clientX, clientY);
    check(
      hit === canvas,
      "canvas blocked at " +
        x +
        "," +
        y +
        " by " +
        hit?.textContent?.slice(0, 100),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + event, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        buttons: event === "up" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  const tap = (x, y) => {
    pointer("down", x, y);
    pointer("up", x, y);
  };
  function use() {
    wait(() => z().h === 0 && z().rung < 0 && !z().ride && !z().falling, 130);
    tap(445, 928);
  }
  const jump = () => tap(625, 928);
  function dodge() {
    const a = z();
    if (a.h > 9 || a.falling || a.ride || a.rung >= 0) return;
    for (const barrel of a.hazards) {
      if (barrel.kind !== 0 || barrel.floor !== a.deck) continue;
      const distance = (a.x - barrel.x) * barrel.sign;
      if (distance >= 0 && distance < 110) {
        if (a.tool && a.room === 0) use();
        else jump();
        return;
      }
    }
  }
  function wait(test, max = 780, react = false) {
    for (let i = 0; i < max && !test() && !c.over; i += 3) {
      if (react) dodge();
      tick(3);
    }
    check(test(), "movement or timed objective");
  }
  function walk(target, safe = true) {
    tap(target, 600);
    wait(
      () => Math.abs(z().x - target) < 16 || (z().room === 2 && z().done),
      480,
      safe,
    );
  }
  function climb(wanted, x) {
    walk(x);
    pointer("down", 132, 881);
    wait(() => z().deck === wanted || z().ride, 850);
    if (z().ride) {
      snapshot("riding-car");
      wait(() => z().deck === wanted, 800);
    }
    pointer("up", 132, 881);
    tick(2);
    check(z().rung < 0 && !z().ride, "arrived at next floor");
  }
  function goAroundWarning() {
    const a = z();
    if (
      a.warning > 0 &&
      a.warningKind > 0 &&
      a.aimDeck === a.deck &&
      Math.abs(a.aimX - a.x) < 71
    ) {
      walk(a.x < 400 ? a.x + 87 : a.x - 87, false);
    }
  }
  snapshot();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let f = 0; f < 24000 && !z() && !c.over; f += 8) {
    const item = s.solve();
    if (item) tap(item.x, item.y);
    tick(8);
  }
  Math.random = originalRandom;
  check(
    z()?.room === 0 && c.progress === c.goal,
    "complete ordinary rescue before the boss",
  );
  const credit = c.progress,
    wrong = c.wrong;
  tick(122);
  let wrongSeen = false,
    barrel = 0;
  for (let stage = 0; stage < 3; stage++) {
    check(z().room === stage, "authored room reached");
    snapshot("room-" + stage);
    if (mode === "audio") {
      const token = z().serial;
      const timer = performance.now();
      while (
        !audio.some((cue) => cue.token === token && cue.end >= 0) &&
        performance.now() - timer < 7500
      ) {
        tick(1);
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
      check(
        audio.some(
          (cue) =>
            cue.token === token &&
            cue.word === z().words[z().choice] &&
            cue.end >= 0,
        ),
        "correct recording must play",
      );
    } else wait(() => z().waiting <= 0);
    if (!stage && mode === "wrong") {
      const state = z();
      walk(state.benches[(state.choice + 1) % state.options]);
      wait(() => z().h === 0, 130);
      const hearts = c.lives;
      use();
      tick(2);
      check(
        c.lives === hearts - 1 &&
          z().words[z().choice] === state.words[state.choice] &&
          !z().tool,
        "wrong bench costs one heart and holds the same order",
      );
      wrongSeen = true;
      snapshot("wrong-tool");
      wait(() => z().waiting <= 0);
    }
    const state = z();
    walk(state.benches[state.choice]);
    use();
    tick(3);
    check(z().tool, "called tool acquired on the physical bench");
    if (!stage) {
      // Stand in the live barrel's path and swing towards it before the ladder.
      walk(391);
      wait(() => z().hazards.some((o) => o.kind === 0 && o.floor === 0), 600);
      const next = z().hazards.find((o) => o.kind === 0 && o.floor === 0);
      const face = next.x < z().x ? -1 : 1;
      walk(z().x + face * 30, false);
      wait(
        () =>
          z().hazards.some(
            (o) => o.kind === 0 && o.floor === 0 && Math.abs(o.x - z().x) < 74,
          ),
        500,
      );
      use();
      tick(5);
      check(z().shattered > 0, "hammer destroys a rolling barrel");
      barrel = z().shattered;
      snapshot("hammer");
      climb(1, state.ladders[0]);
      walk(296);
      use();
      tick(4);
      check(z().broken === 1, "lower latch shattered");
      climb(2, state.ladders[1]);
      climb(3, state.ladders[2]);
      walk(598);
      use();
      tick(4);
    } else if (stage === 1) {
      climb(1, state.ladders[0]);
      climb(2, 218);
      check(z().lifted, "physical car delivered the player");
      if (mode === "gap") {
        tap(408, 600);
        wait(() => z().deck === 1 && !z().falling);
        check(!z().crossed, "walking into the break drops to the lower floor");
        climb(2, 218);
      }
      walk(318);
      jump();
      tap(557, 600);
      wait(() => z().x > 490 && z().deck === 2, 480);
      check(z().crossed, "jump crossed the physical gap");
      snapshot("jump-catwalk");
      climb(3, state.ladders[2]);
      walk(608);
      use();
      tick(4);
    } else {
      for (let d = 0; d < 3; d++) climb(d + 1, state.ladders[d]);
      walk(602);
      use();
      tick(3);
      check(
        z().rescued && !c.over && z().deck === 3,
        "release opens the descent, not the final result",
      );
      snapshot("captive");
      for (let floor = 3; floor >= 1; floor--) {
        goAroundWarning();
        walk(z().exit);
        use();
        wait(() => z().deck === floor - 1 && !z().falling);
        check(z().drops === 4 - floor, "one physical drop per deck");
      }
      walk(z().exit);
      wait(() => c.over);
      snapshot("victory");
    }
    if (stage < 2) {
      wait(() => z()?.room === stage + 1);
      tick(85);
    }
  }
  check(
    c.over &&
      c.endWin &&
      c.progress === credit &&
      c.wrong === wrong &&
      barrel &&
      z().drops === 3,
    "scaffold won without grading native words again",
  );
  if (mode === "audio") {
    check(
      audio.length === 3 &&
        audio.every(
          (cue, i) =>
            cue.start >= 0 &&
            cue.end > cue.start &&
            (!i || audio[i - 1].end <= cue.start),
        ),
      "each tool's speech played in sequence",
    );
  }
  return {
    lives: c.lives,
    credit,
    drops: z().drops,
    barrel,
    wrongSeen,
    audio,
    shots,
  };
}

(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
    const browser = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,gap").split(",")) {
        const page = await browser.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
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
                lib.name() +
                "-" +
                mode +
                "-" +
                name +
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
