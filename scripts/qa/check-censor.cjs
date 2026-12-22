// Reach the finale using the ordinary crossword guide. Copy, walk and bind
// with real pointer events inside the Censor's archive, without its guide.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function play(mode) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  const original = Math.random;
  let seed = 713 * 31 + 10 * 427 + "crucigrama".length;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("crucigrama", undefined, undefined, 10);
  const c = q.session(),
    scene = c.scene;
  const state = () => scene.realm().censor;
  const shots = {},
    cues = [];
  if (mode === "audio") {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (state() && typeof args[2] === "function") {
        const cue = { word, version: state().version, start: -1, end: -1 };
        const started = args[2],
          ended = args[0];
        args[2] = () => {
          cue.start = performance.now();
          started();
        };
        args[0] = () => {
          cue.end = performance.now();
          ended();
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
            state: state(),
            native: state() ? undefined : scene.dbg(),
            lives: c.lives,
            progress: c.progress,
          }),
      );
  }
  function tick(n) {
    for (let i = 0; i < n && !c.over; i++) {
      c.tick(1 / 60);
      scene.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function snap(id) {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    scene.draw(g);
    if (id) shots[id] = canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
  }
  function tap(x, y) {
    const box = canvas.getBoundingClientRect();
    const clientX = box.left + (x * box.width) / 720,
      clientY = box.top + (y * box.height) / 1000;
    const target = document.elementFromPoint(clientX, clientY);
    check(
      target === canvas,
      "control obstruction at " +
        x +
        "," +
        y +
        " by " +
        target?.textContent?.slice(0, 100),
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
  function tile(i) {
    const p = state().tiles[i];
    tap(p.x, p.y);
  }
  const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  function write(word) {
    for (const char of word) {
      const i = alphabet.indexOf(char);
      tap(53 + (i % 9) * 76, 816 + Math.floor(i / 9) * 46);
    }
    tick(3);
  }
  const act = () => tap(335, 953);
  function wait(ok, limit = 900, note = "timed state") {
    for (let f = 0; f < limit && !ok() && !c.over; f++) tick(1);
    check(ok(), note);
  }
  snap();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let f = 0; f < 21000 && !state() && !c.over; f += 7) {
    const p = scene.solve();
    if (p) {
      scene.down(p);
      if (p.to) scene.move(p.to);
      scene.up(p.to || p);
    }
    tick(7);
  }
  Math.random = original;
  check(
    state()?.phase === 0 && c.progress === c.goal,
    "native district ends before the Censor",
  );
  const credit = c.progress,
    nativeWrong = c.wrong;
  tick(122);
  let rejected = false,
    actualCross = false,
    braced = false,
    inkAttack = false;
  async function hear() {
    if (mode !== "audio") return;
    const token = state().version;
    const start = performance.now();
    while (
      !cues.some((cue) => cue.version === token && cue.end >= 0) &&
      performance.now() - start < 7500
    ) {
      tick(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    check(
      cues.some(
        (cue) =>
          cue.version === token &&
          cue.word === state().clues[state().which].word &&
          cue.end >= 0,
      ),
      "selected clue clip actually played",
    );
  }
  function pathTo(z, goal, avoid) {
    const paths = [[z.at]];
    const seen = new Set([z.at]);
    for (const trail of paths) {
      const from = trail.at(-1);
      if (from === goal) return trail[1];
      for (const n of z.tiles[from].links) {
        if (
          n < 0 ||
          seen.has(n) ||
          !z.tiles[n].live ||
          (avoid && n === z.activePress && (z.warn || z.press) && !z.brace)
        )
          continue;
        if (n === z.exit && z.leaves !== (1 << z.clues.length) - 1) continue;
        seen.add(n);
        paths.push([...trail, n]);
      }
    }
  }
  function go(goal, avoid = true) {
    for (let i = 0; i < 520 && !c.over && state().at !== goal; i++) {
      const z = state();
      if (z.walk > 0) {
        tick(7);
        continue;
      }
      const next = pathTo(z, goal, avoid);
      if (next !== undefined) tile(next);
      tick(7);
    }
    check(state().at === goal, "walk reaches the physical type cell " + goal);
    wait(() => !state().walk || c.over, 75);
  }
  for (let phase = 0; phase < 3; phase++) {
    const start = state();
    check(start.phase === phase, "correct archive reached");
    snap("room-" + phase);
    if (!phase && mode !== "audio") {
      tile(start.clues[0].slots[0]);
      tick(6);
      check(
        state().at === start.origin && state().copies === 0,
        "unwritten type cannot be walked",
      );
    }
    if (!phase && mode === "wrong") {
      tap(35 + 325 / start.clues.length, 207);
      tick(3);
      check(
        state().which === 0 && state().cursor === 0,
        "select the across clue from its first slot",
      );
      const before = c.lives;
      const wrong = start.clues[0].text[0] === "Q" ? "Z" : "Q";
      write(wrong.repeat(start.clues[0].text.length));
      act();
      tick(3);
      check(
        c.lives === before - 1 &&
          state().copies === 0 &&
          state().clues[0].word === start.clues[0].word &&
          c.wrong === nativeWrong,
        "a false checked entry costs one heart and keeps the clue",
      );
      rejected = true;
      snap("wrong-clue");
      wait(() => !state().recheck);
    }
    for (let i = 0; i < start.clues.length; i++) {
      if (state().clues[i].done) continue;
      if (state().which !== i) {
        tap(35 + ((i + 0.5) * 650) / start.clues.length, 207);
        tick(3);
      }
      await hear();
      write(start.clues[i].text);
      check(state().clues[i].done, "typed word seals the printed line");
      if (!phase && !i) {
        const a = state();
        const crossing = a.crossings[0];
        check(
          a.tiles[crossing].live &&
            a.tiles[crossing].letter === a.tiles[crossing].expect &&
            a.clues.filter((q) => q.slots.includes(crossing)).length > 1 &&
            a.copies === 1,
          "the accepted crossing letter lights a real tile shared with the unsolved line",
        );
        go(a.clues[0].slots[0]);
        actualCross = true;
        snap("shared-letter");
      }
    }
    check(
      state().copies === state().clues.length,
      "keys open the physical routes",
    );
    if (phase === 1 && mode === "brace") {
      const crossing = state().crossings[0];
      go(crossing);
      wait(() => state().warn > 0, 710);
      snap("press-warning");
      act();
      tick(2);
      check(
        state().brace > 0 && state().press === 0 && state().braces === 1,
        "bracing a physical crossing cancels the coming clamp",
      );
      braced = true;
      snap("press-braced");
    }
    for (let i = 0; i < start.clues.length; i++) {
      const goal = start.clues[i].seal;
      if (!(state().leaves & (1 << i))) go(goal);
      check(state().leaves & (1 << i), "seal collected by visiting endpoint");
    }
    if (phase === 2) {
      check(
        state().carried && state().censor >= 0 && !c.over,
        "carried testimony wakes the Censor",
      );
      inkAttack = true;
      snap("ink-pursuit");
    }
    go(start.exit);
    if (phase < 2) {
      wait(() => state().phase > phase, 400);
      tick(83);
    } else {
      check(
        !c.over && !state().complete,
        "reaching the desk still requires binding",
      );
      wait(() => state().bindingReady, 480, "gold binding desk");
      act();
      tick(2);
      check(state().bound > 0, "binding takes time at the desk");
      snap("binding");
      wait(() => c.over, 330);
    }
  }
  check(
    c.endWin &&
      actualCross &&
      inkAttack &&
      c.progress === credit &&
      c.wrong === nativeWrong,
    "complete the crossed path and physical binding without regrading",
  );
  if (mode === "wrong") check(rejected, "wrong-entry penalty verified");
  if (mode === "brace") check(braced, "timed press control verified");
  if (mode === "audio")
    check(
      cues.length >= 6 &&
        cues.every(
          (item, i) =>
            item.end > item.start && (!i || cues[i - 1].end <= item.start),
        ),
      "clue recordings play in order without overlap",
    );
  snap("victory");
  return {
    credit,
    lives: c.lives,
    rejected,
    actualCross,
    inkAttack,
    braced,
    cues,
    shots,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
    const browser = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,brace").split(
        ",",
      )) {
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
          for (const [name, data] of Object.entries(shots)) {
            fs.writeFileSync(
              process.env.SHOTS +
                "/" +
                [lib.name(), mode, name].join("-") +
                ".jpg",
              Buffer.from(data, "base64"),
            );
          }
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
