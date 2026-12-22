// Complete the regular squadron with its guide. Fly the finale with the game's
// pointer controls and shots. The finale solver is never used.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function run(mode) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  let seed = 713 * 31 + 10 * 427 + "escuadron".length;
  const random = Math.random;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("escuadron", undefined, undefined, 10);
  const c = q.session(),
    s = c.scene;
  const state = () => s.realm().accuser;
  const images = {},
    cues = [];
  const sound = c.say.bind(c);
  if (mode === "audio")
    c.say = (word, ...args) => {
      if (state() && typeof args[2] === "function") {
        const played = args[0],
          started = args[2];
        const cue = { word, call: state().version, start: -1, end: -1 };
        cues.push(cue);
        args[0] = () => {
          cue.end = performance.now();
          played();
        };
        args[2] = () => {
          cue.start = performance.now();
          started();
        };
      }
      sound(word, ...args);
    };
  function check(ok, text) {
    if (!ok)
      throw Error(
        text +
          " " +
          JSON.stringify({
            state: state(),
            native: state() ? undefined : s.dbg(),
            lives: c.lives,
            progress: c.progress,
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
  function capture(name) {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (name) images[name] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function touch(type, x, y, id = 1) {
    const rect = canvas.getBoundingClientRect();
    const clientX = rect.x + (x * rect.width) / 720;
    const clientY = rect.y + (y * rect.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "covered canvas at " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.textContent?.slice(0, 160),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + type, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        bubbles: true,
        cancelable: true,
        buttons: type === "up" ? 0 : 1,
      }),
    );
  }
  function tap(x, y) {
    touch("down", x, y);
    touch("up", x, y);
  }
  function steer(x, y) {
    // Start the drag outside the joystick and fire button. Keep the same
    // pointer for the relative movement, as in the native flight.
    touch("down", 360, 810);
    touch(
      "move",
      360 + (Math.max(50, Math.min(670, x)) - 360) / 1.13,
      810 + (Math.min(914, y) - 758) / 1.13,
    );
    touch("up", 360, 810);
  }
  function burst() {
    tap(638, 942);
  }
  function dodge(z, xx, yy) {
    if (z.railTime > 0 && Math.abs(z.rail - xx) < 78)
      xx = z.rail >= 340 ? z.rail - 105 : z.rail + 105;
    for (const shot of z.hostile) {
      const seconds = (z.y - shot.y) / shot.vy;
      if (seconds < 0 || seconds > 0.42) continue;
      const threat = shot.x + seconds * shot.vx;
      if (Math.abs(threat - z.x) > 50 && Math.abs(threat - xx) > 42) continue;
      if (z.focus >= 3 && seconds < 0.36) burst();
      else xx = threat >= 365 ? threat - 98 : threat + 98;
      break;
    }
    for (const mine of z.mines) {
      if (
        Math.abs(mine.y - z.y) > 100 ||
        Math.min(
          Math.abs(mine.x - z.x),
          Math.abs(mine.x + mine.vx * 0.35 - xx),
        ) > 82
      )
        continue;
      if (z.focus >= 3) burst();
      else yy = Math.min(909, Math.max(yy, mine.y + 112));
      break;
    }
    steer(xx, yy);
  }
  const lanes = [119, 360, 601];
  capture();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let i = 0; i < 17000 && !c.over && !state(); i += 8) {
    s.solve();
    tick(8);
  }
  Math.random = random;
  check(
    state()?.phase === 0 && c.progress === c.goal,
    "native mission did not reach Accuser",
  );
  tick(110);
  capture("escorts");
  let correction = false,
    last = state(),
    waited = -1,
    rescued = false;
  let doorBlock = false,
    exitSeen = false,
    fired = 0,
    shipHits = 0,
    stage = 0;
  const credit = c.progress,
    gradedWrong = c.wrong;
  let seenCargo = -1;
  for (let frame = 0; frame < 20000 && !c.over; frame += 6) {
    const z = state();
    if (z.phase !== stage) {
      capture("phase-" + z.phase);
      stage = z.phase;
      fireAtCurrent();
    }
    function fireAtCurrent() {
      last = state();
    }
    if (z.phase === 2 && z.doorBlocks && !doorBlock) {
      doorBlock = true;
      capture("doors");
    }
    if (z.rescued && !rescued) {
      rescued = true;
      capture("wing-rescued");
    }
    if (z.hits > 0 && z.phase === 0 && z.power && !images.beam) capture("beam");
    if (z.escape && !exitSeen) {
      exitSeen = true;
      check(!z.done && z.y > 650, "core break must leave a physical escape");
      capture("extraction");
    }
    if (z.cargo >= 400 && z.version !== seenCargo) {
      seenCargo = z.version;
      capture("cargo-" + z.phase + "-" + z.objective);
    }
    if (z.escape) steer(360, 589);
    else if (z.cargo >= 0) {
      if (mode === "audio" && waited !== z.version) {
        const start = performance.now();
        while (
          !cues.some((cue) => cue.call === z.version && cue.end >= 0) &&
          performance.now() - start < 6400
        ) {
          tick(1);
          await new Promise((resolve) => setTimeout(resolve, 16));
        }
        check(
          cues.some(
            (cue) =>
              cue.call === z.version &&
              cue.word === z.words[z.word] &&
              cue.end >= 0,
          ),
          "expected recorded cargo call was not heard",
        );
        waited = z.version;
      }
      const chooseWrong = mode === "wrong" && !correction && z.phase === 0;
      const xx = lanes[chooseWrong ? (z.word + 1) % z.words.length : z.word];
      let yy = Math.max(714, Math.min(905, z.cargo + 54));
      if (z.phase === 2 && yy < 763) yy = 763;
      const hearts = c.lives;
      dodge(z, xx, yy);
      tick(6);
      if (chooseWrong && state().cargo < 0) {
        check(
          c.lives === hearts - 1 &&
            state().lastThreat === "Wrong cargo" &&
            state().word === z.word,
          "wrong pod should cost one heart and keep the order",
        );
        capture("wrong-pod");
        correction = true;
      }
      last = z;
      continue;
    } else {
      const escort = z.escorts.findIndex((unit) => unit.hp > 0);
      const enemy = escort < 0 ? z.bossX : z.escorts[escort].x;
      const previousX = escort < 0 ? last.bossX : last.escorts[escort].x;
      const elapsed = Math.max(0.06, z.time - last.time);
      const lead = Math.max(
        -115,
        Math.min(115, ((enemy - previousX) / elapsed) * 0.36),
      );
      let xx = enemy + lead;
      if (z.phase === 2) xx = Math.max(z.gap - 75, Math.min(z.gap + 75, xx));
      dodge(z, xx, 891);
    }
    fired = Math.max(fired, z.shots);
    shipHits = Math.max(shipHits, z.hits);
    last = z;
    tick(6);
  }
  check(
    c.endWin &&
      c.progress === credit &&
      c.wrong === gradedWrong &&
      state().done,
    "finish with original credit",
  );
  check(
    rescued && doorBlock && exitSeen && shipHits > 7 && fired > 0,
    "escort, hits, rescue, doors and exit all required",
  );
  if (mode === "wrong")
    check(correction, "wrong cargo collision entered retry");
  if (mode === "audio") {
    check(cues.length >= 5, "all five separate objectives called a cargo word");
    check(
      cues.every(
        (cue, i) =>
          cue.start >= 0 &&
          cue.end >= cue.start &&
          (!i || cue.start >= cues[i - 1].end),
      ),
      "all cargo speech played in sequence without overlap",
    );
  }
  capture("victory");
  return {
    credit,
    lives: c.lives,
    shipHits,
    fired,
    correction,
    rescued,
    doorBlock,
    exitSeen,
    cues,
    images,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
    const b = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "flight,wrong").split(",")) {
        const p = await b.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        const errors = [];
        p.on("pageerror", (error) => errors.push(error.message));
        await p.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        await p.waitForFunction(() => window.__quest, null, { timeout: 60000 });
        if (process.env.PLAY_URL) await p.tap("#play");
        await p.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          __quest.engine.canvas.setPointerCapture = () => {};
        });
        const { images, ...result } = await p.evaluate(run, mode);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [name, data] of Object.entries(images))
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
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
