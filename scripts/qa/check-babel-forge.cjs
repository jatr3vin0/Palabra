// Finish the native workshop with its guide, then play the finale through
// canvas controls. Archive mode also waits for real decoded Spanish clips.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium, webkit } = require("playwright");

async function scenario(mode) {
  const q = window.__quest;
  const e = q.engine;
  const canvas = e.canvas;
  const shots = {};
  const cues = [];
  const audio = mode === "audio";
  const random = Math.random;
  let seed = 713 * 31 + 10 * 427 + "bloques".length;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("bloques", undefined, undefined, 10);
  const c = q.session();
  const s = c.scene;
  const state = () => s.realm().forge;
  if (audio) {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (state() && typeof args[2] === "function") {
        const cue = { word, version: state().version, start: -1, end: -1 };
        const [ended, , started] = args;
        args[2] = () => { cue.start = performance.now(); started(); };
        args[0] = () => { cue.end = performance.now(); ended(); };
        cues.push(cue);
      }
      say(word, ...args);
    };
  }

  function check(ok, msg) {
    if (!ok) throw Error(msg + " " + JSON.stringify({
      forge: state(), realm: state() ? undefined : s.realm(),
      native: state() ? undefined : s.dbg(), progress: c.progress, lives: c.lives, cues,
    }));
  }
  function tick(n) {
    for (let i = 0; i < n && !c.over; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(condition, message, frames = 1600) {
    for (let i = 0; i < frames && !condition() && !c.over; i++) tick(1);
    check(condition(), message);
  }
  function snap(id) {
    const g = e.g;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (id) shots[id] = canvas.toDataURL("image/jpeg", 0.89).split(",")[1];
  }
  function pointer(type, x, y) {
    const b = canvas.getBoundingClientRect();
    const clientX = b.left + (x * b.width) / 720;
    const clientY = b.top + (y * b.height) / 1000;
    if (type === "pointerdown")
      check(document.elementFromPoint(clientX, clientY) === canvas, "input at " + x + "," + y + " obstructed by " + document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 150));
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX, clientY, pointerId: 1,
      pointerType: "touch", buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
      bubbles: true, cancelable: true,
    }));
  }
  function tap(x, y) {
    pointer("pointerdown", x, y);
    pointer("pointerup", x, y);
  }
  function land(side, drag = false) {
    const [x, angle] = state().ports[side];
    if (state().kind !== 1)
      for (let i = 0; i < 4 && state().angle !== angle; i++) tap(216, 868);
    check(state().angle === angle, "turn buttons reach the specified socket geometry");
    if (drag) {
      if (state().x === x) tap(x < 4 ? 360 : 72, 868);
      const start = 148 + (state().x + 0.5) * 53;
      const end = 148 + (x + 0.5) * 53;
      pointer("pointerdown", start, 320);
      pointer("pointermove", end, 326);
      pointer("pointerup", end, 326);
    } else {
      for (let i = 0; i < 9 && state().x !== x; i++) tap(state().x > x ? 72 : 360, 868);
      check(state().x === x, "buttons reach the selected well column");
      tap(650, 868);
    }
    check(state().drop >= 0, "physical hard drop begins before the lock");
  }
  async function hear() {
    if (!audio) return;
    const token = state().version;
    const start = performance.now();
    while (performance.now() - start < 7500 &&
      !cues.some((cue) => cue.version === token && cue.end >= 0)) {
      tick(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    check(cues.some((cue) => cue.version === token &&
      cue.word === state().word && cue.end > cue.start), "the current Spanish material played through");
  }

  snap();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (let i = 0; i < 20000 && !state() && !c.over; i += 7) {
    const prize = s.solve();
    if (prize) s.down(prize);
    tick(7);
  }
  Math.random = random;
  check(state() && c.progress === c.goal && s.dbg().seals === 3, "all Abismo seals and words open the fight");
  const grade = c.progress, before = c.wrong, hearts = c.lives;
  let wrong = false, guarded = false, lastWord = "";
  for (let i = 0; i < 6; i++) {
    until(() => state()?.rackIndex === i && s.encounter() && state().rest <= 0, "next physical rack");
    if (i === 0) {
      const deadline = performance.now() + 1200;
      const bounds = canvas.getBoundingClientRect();
      while (performance.now() < deadline &&
        document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height * 0.868) !== canvas)
        await new Promise((r) => requestAnimationFrame(r));
    }
    snap("rack-" + i);
    const a = state();
    check(a.word !== lastWord || a.words[0] === a.words[1], "successive racks use different material when available");
    lastWord = a.word;
    if (i === 0 && mode === "wrong") {
      land(1 - a.target);
      until(() => c.lives === hearts - 1 && state().wrongSide >= 0, "wrong material takes exactly one heart");
      check(a.word === state().word && c.wrong === before &&
        JSON.stringify(a.board) === JSON.stringify(state().board), "same Spanish word and unchanged rack");
      snap("wrong");
      until(() => state().rest <= 0, "recover from the rejected material");
      wrong = true;
    }
    if (i === 0 && mode === "guard") {
      check(a.shield, "earned shield carries from the Abismo seal");
      until(() => state().warning > 0, "warning precedes the sweep");
      const dir = state().danger ? 360 : 72;
      for (let n = 0; n < 3; n++) tap(dir, 868);
      for (let n = 0; n < 9; n++) tap(503, 868);
      snap("warning");
      until(() => !state().shield, "remaining in the warned region cracks the shield");
      check(c.lives === hearts && state().word === a.word, "shield prevents the real impact");
      snap("guard");
      until(() => state().rest <= 0 && !state().strike, "recover after the sweep");
      guarded = true;
    }
    if (i === 0 && mode === "clear") {
      pointer("pointerdown", 318, 321);
      pointer("pointermove", 430, 326);
      pointer("pointercancel", 430, 326);
      check(state().drop === -1 && !state().charged, "cancelled drag leaves a falling piece");
    }
    await hear();
    land(state().target, i === 0 && mode === "clear");
    until(() => state().charged, "Spanish socket receives the real falling material");
    check(state().racksCleared === i && state().rows === a.rows, "single delivery cannot finish a row");
    snap("charged-" + i);
    until(() => state().rest <= 0 && !state().strike, "next support piece spawns");
    land(1 - state().target);
    until(() => state().racksCleared === i + 1, "second piece closes actual rows");
    check(state().rows > a.rows, "native row clear is required");
    snap("clear-" + i);
  }
  until(() => c.endWin, "destroy the final crown through the last rack");
  check(c.progress === grade && c.wrong === before, "finale preserves native Spanish grades");
  if (audio) check(cues.length === 6 &&
    cues.every((cue, i) => cue.end > cue.start && (!i || cues[i - 1].end <= cue.start)),
    "all six decoded clips finish in order without overlap");
  snap("victory");
  return { shots, grade, rows: state().rows, lives: c.lives, wrong, guarded, cues };
}

(async () => {
  for (const library of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== library.name()) continue;
    const browser = await library.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,guard").split(",")) {
        const page = await browser.newPage({
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
          isMobile: true, hasTouch: true,
        });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => window.__quest, null, { timeout: 60000 });
        if (process.env.PLAY_URL) await page.tap("#play");
        await page.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          __quest.engine.canvas.setPointerCapture = () => {};
        });
        const { shots, ...result } = await page.evaluate(scenario, mode);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [name, image] of Object.entries(shots))
            fs.writeFileSync(`${process.env.SHOTS}/${library.name()}-${mode}-${name}.jpg`, Buffer.from(image, "base64"));
        }
        console.log(JSON.stringify({ status: "PASS", browser: library.name(), mode, ...result }));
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
