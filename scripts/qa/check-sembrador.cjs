// Native mission uses its guide to reach the finale. Finale inputs use only
// the visible numbered clues and real pointer/keyboard events.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

async function play(mode) {
  const q = window.__quest;
  const e = q.engine;
  const canvas = e.canvas;
  const g = e.g;
  const shots = {};
  const cues = [];
  const tickRate = 1 / 60;
  q.closeAll();
  let seed = 713 * 31 + 10 * 427 + "buscaminas".length;
  const originalRandom = Math.random;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("buscaminas", undefined, undefined, 10);
  const c = q.session();
  const s = c.scene;
  const arena = () => s.realm().sembrador;
  const say = c.say.bind(c);
  if (mode === "audio") {
    c.say = (word, ...args) => {
      if (arena() && typeof args[2] === "function") {
        const cue = { word, start: -1, end: -1, serial: arena().serial };
        const played = args[0],
          started = args[2];
        args[0] = () => {
          cue.end = performance.now();
          played();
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
  const check = (ok, message) => {
    if (!ok)
      throw Error(
        message +
          " " +
          JSON.stringify({
            mode,
            state: arena(),
            lives: c.lives,
            credit: c.progress,
          }),
      );
  };
  function tick(frames) {
    for (let i = 0; i < frames && !c.over; i++) {
      c.tick(tickRate);
      s.update(tickRate);
      c.fx.update(tickRate);
    }
  }
  function wait(predicate, limit = 720) {
    for (let i = 0; i < limit && !predicate() && !c.over; i++) tick(1);
    check(predicate(), "timed wait");
  }
  canvas.setPointerCapture = () => {};
  const paint = () => {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
  };
  function grab(name) {
    paint();
    shots[name] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function pointer(type, x, y, id) {
    const box = canvas.getBoundingClientRect();
    const clientX = box.left + (x * box.width) / 720;
    const clientY = box.top + (y * box.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "covered controls at " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 180),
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
  const tap = (x, y, long = false, id = 1) => {
    pointer("down", x, y, id);
    if (long) tick(34);
    pointer("up", x, y, id);
  };
  const tile = (i, long = false) =>
    tap(85 + (i % 6) * 110, 380 + Math.floor(i / 6) * 80, long);
  function key(code) {
    for (const type of ["keydown", "keyup"]) {
      const key = code === "Space" ? " " : code;
      document.dispatchEvent(
        new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }),
      );
    }
  }
  const neighbors = Array.from({ length: 36 }, (_, i) =>
    Array.from({ length: 36 }, (_, j) => j).filter(
      (j) =>
        i !== j &&
        Math.abs((i % 6) - (j % 6)) <= 1 &&
        Math.abs(Math.floor(i / 6) - Math.floor(j / 6)) <= 1,
    ),
  );
  paint();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let frame = 0; frame < 16000 && !c.over && !arena(); frame += 8) {
    const input = s.solve();
    if (input) tap(input.x, input.y);
    tick(8);
  }
  Math.random = originalRandom;
  check(
    arena()?.phase === 0 && c.progress === c.goal,
    "native mission enters Sembrador",
  );
  const credit = c.progress,
    wrong = c.wrong;
  tick(180);
  let actualChords = 0;
  for (let phase = 0; phase < 3; phase++) {
    check(arena().phase === phase, "phase reached");
    grab("phase-" + (phase + 1));
    if (!phase) {
      const fresh = arena();
      tap(576, 890);
      check(arena().spent === 1 && arena().hintCell >= 0, "touch sonar");
      const proposed = arena().hintCell;
      check(fresh.grounds[proposed] === 0, "sonar marks covered ground");
      // An accidental flag on safe ground can be removed; both touches are physical.
      const safeTile = fresh.grounds.findIndex(
        (value, i) => value === 0 && fresh.clues[i] >= 0,
      );
      const sx = 85 + (safeTile % 6) * 110;
      const sy = 380 + Math.floor(safeTile / 6) * 80;
      pointer("down", sx, sy, 1);
      tap(355, 890, false, 2);
      check(
        arena().grounds[safeTile] === 0 && !arena().marking,
        "second contact cannot operate the grid",
      );
      tick(34);
      pointer("up", sx, sy, 1);
      check(
        arena().grounds[safeTile] === 2,
        "held pointer flags despite the second contact",
      );
      pointer("down", sx, sy, 1);
      pointer("cancel", sx, sy, 1);
      tick(34);
      check(
        arena().grounds[safeTile] === 2,
        "cancelled contact does not change the flag",
      );
      tile(safeTile, true);
      check(arena().grounds[safeTile] === 0, "held pointer removes flag");
      const cursor = arena().cursor;
      key(cursor % 6 ? "ArrowLeft" : "ArrowRight");
      check(
        arena().cursor === cursor + (cursor % 6 ? -1 : 1),
        "keyboard cursor",
      );
      if (mode === "rotate") {
        const before = JSON.stringify(arena());
        await window.rotateSurvey();
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        check(
          c === q.session() && JSON.stringify(arena()) === before,
          "rotate preserves the live field",
        );
        grab("rotated");
      }
    }
    for (let action = 0; !arena().unlocked && action < 48; action++) {
      const z = arena();
      let known;
      for (let i = 0; i < 36 && !known; i++) {
        if (z.grounds[i] !== 1) continue;
        const covered = neighbors[i].filter((j) => !z.grounds[j]);
        const flagged = neighbors[i].filter((j) => z.grounds[j] === 2).length;
        if (covered.length && flagged === z.clues[i])
          known = { chord: i, covered };
        else if (covered.length && flagged + covered.length === z.clues[i])
          known = { mine: covered[0] };
      }
      check(known, "visible clues determine a move");
      if ("mine" in known) {
        tap(355, 890);
        tile(known.mine);
        if (!arena().unlocked) tap(133, 890);
      } else {
        wait(
          () => !known.covered.some((i) => arena().tel === Math.floor(i / 6)),
        );
        const before = arena().chords;
        tile(known.chord);
        if (arena().chords > before) actualChords++;
      }
      tick(10);
    }
    check(
      arena().unlocked && arena().safe + arena().flags === 36,
      "minefield cleared",
    );
    grab("relays-" + (phase + 1));
    for (let cut = 0; cut <= phase; cut++) {
      tick(35);
      if (mode === "audio") {
        const timer = performance.now();
        const serial = arena().serial;
        while (
          !cues.some((cue) => cue.serial === serial && cue.end >= 0) &&
          performance.now() - timer < 7000
        ) {
          tick(1);
          await new Promise((r) => setTimeout(r, 16));
        }
        check(
          cues.some(
            (cue) =>
              cue.serial === serial &&
              cue.word === arena().words[arena().word] &&
              cue.end >= 0,
          ),
          "recording played",
        );
      } else wait(() => arena().wait <= 0);
      const order = arena();
      if (mode === "wrong" && !cut && !phase) {
        const hearts = c.lives;
        tile(order.relays[(order.word + 1) % order.options]);
        tick(2);
        check(
          c.lives === hearts - 1 &&
            arena().word === order.word &&
            arena().cuts === 0,
          "decoy costs a heart and keeps the named relay",
        );
        check(
          c.progress === credit && c.wrong === wrong,
          "finale error preserves native word grades",
        );
        grab("wrong-relay");
        tick(150);
      }
      tile(order.relays[order.word]);
      tick(8);
      if (cut < phase)
        check(arena().cuts === cut + 1, "correct relay was disconnected");
    }
    if (phase < 2) {
      wait(() => arena()?.phase === phase + 1);
      tick(180);
    }
  }
  const start = arena();
  check(
    start.escape && start.pos !== start.exit && !c.over,
    "final relay opens the gate, player must still escape",
  );
  grab("escape");
  if (mode === "tremor") {
    const row = Math.floor(start.pos / 6);
    wait(() => arena().tel === row && arena().impact, 5000);
    tick(4);
    check(
      !arena().ward || c.lives < 3,
      "ignoring telegraph spends a ward or heart",
    );
    check(c.progress === credit && c.wrong === wrong, "tremor is a hazard");
    grab("tremor");
  }
  tile(start.exit);
  tick(10);
  check(
    !c.over && arena().pos !== start.exit,
    "distant exit cannot be tapped to skip the route",
  );
  // Navigate using the visible opened cells. A warned row is crossable after its pulse recedes.
  for (let steps = 0; steps < 24 && !c.over; steps++) {
    const z = arena();
    const paths = [[z.pos]];
    const seen = new Set([z.pos]);
    for (const path of paths) {
      const pos = path.at(-1);
      if (pos === z.exit) {
        const next = path[1];
        if (next !== undefined) {
          wait(() => arena().tel !== Math.floor(next / 6));
          tile(next);
          wait(() => arena().pos === next || c.over, 30);
          tick(14);
        }
        break;
      }
      for (const j of neighbors[pos]) {
        if (
          seen.has(j) ||
          z.grounds[j] !== 1 ||
          (j % 6 !== pos % 6 && Math.floor(j / 6) !== Math.floor(pos / 6))
        )
          continue;
        seen.add(j);
        paths.push([...path, j]);
      }
    }
  }
  wait(() => c.over, 120);
  check(
    c.endWin && arena().pos === start.exit && actualChords > 5,
    "chords and real exit complete the finale",
  );
  if (mode === "audio") {
    check(cues.length === 6, "six cuts each call a word");
    check(
      cues.every(
        (cue, i) => cue.end > cue.start && (!i || cue.start >= cues[i - 1].end),
      ),
      "spoken cues never overlap",
    );
  }
  grab("win");
  return { lives: c.lives, credit, actualChords, cues, shots };
}

(async () => {
  const browserType = process.env.BROWSER;
  for (const lib of [chromium, webkit]) {
    if (browserType && browserType !== lib.name()) continue;
    const browser = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,tremor").split(
        ",",
      )) {
        const page = await browser.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        });
        if (mode === "rotate") {
          await page.exposeFunction("rotateSurvey", async () => {
            const { width, height } = page.viewportSize();
            await page.setViewportSize({ width: height, height: width });
          });
        }
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/");
        await page.waitForFunction(() => window.__quest);
        if (await page.locator("#play").isVisible()) await page.tap("#play");
        await page.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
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
