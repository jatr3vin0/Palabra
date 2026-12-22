// Enter through the complete Columnas tower. Use the actual canvas controls
// for both diagonal circuits, both press bars and both crown cascades.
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
  let seed = 713 * 31 + 10 * 427 + "columnas".length;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("columnas", undefined, undefined, 10);
  const c = q.session();
  const s = c.scene;
  const state = () => s.realm().idol;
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
      idol: state(), realm: state() ? undefined : s.realm(),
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
  function land(correct, drag = false) {
    const a = state();
    const rightColor = () => (state().piece[0] === a.hue) === correct &&
      (!correct || a.phase !== 2 || state().piece.at(-1) === a.hue);
    for (let i = 0; i < 5 && !rightColor(); i++) tap(360, 859);
    check(rightColor(), "rotate the live stack into the specified order");
    if (drag) {
      if (state().x === a.lane) tap(a.lane < 3 ? 504 : 72, 859);
      const start = 143 + (state().x + 0.5) * 72;
      const end = 143 + (a.lane + 0.5) * 72;
      pointer("pointerdown", start, 330);
      pointer("pointermove", end, 330);
      pointer("pointerup", end, 330);
    } else {
      for (let i = 0; i < 6 && state().x !== a.lane; i++) tap(state().x > a.lane ? 72 : 504, 859);
      check(state().x === a.lane, "lane buttons reach the active vein");
      tap(648, 859);
    }
    check(state().mode === "fall", "hard drop moves a physical stack");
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
  check(state() && c.progress === c.goal && s.dbg().remaining === 0, "the five native prisms and Spanish quota unlock the Idol");
  const grade = c.progress, before = c.wrong, hearts = c.lives;
  let wrong = false, attack = false, guarded = false;
  for (let i = 0; i < 6; i++) {
    until(() => state()?.phase === Math.floor(i / 2) &&
      state()?.sequence === i % 2 && s.encounter() && state().rest <= 0, "next real vein");
    if (i === 0) {
      const deadline = performance.now() + 1200;
      const bounds = canvas.getBoundingClientRect();
      while (performance.now() < deadline &&
        document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height * 0.86) !== canvas)
        await new Promise((r) => requestAnimationFrame(r));
    }
    snap("vein-" + i);
    const a = state();
    if (i === 0 && mode === "wrong") {
      land(false);
      until(() => c.lives === hearts - 1 && state().wrong === 1, "wrong bottom hue takes exactly one heart");
      check(a.word === state().word && c.wrong === before &&
        JSON.stringify(a.board) === JSON.stringify(state().board), "same word and boards after rejection");
      snap("wrong");
      until(() => state().rest <= 0, "the ejected stack returns");
      wrong = true;
    }
    if (i === 0 && mode === "attack") {
      check(a.guard === s.dbg().prismShield, "the final well inherits the native ward state");
      until(() => state().warning > 0, "ready warning before salt rain");
      snap("warning");
      until(() => a.guard ? !state().guard : c.lives === hearts - 1, "the live avalanche reaches the chosen lane");
      check(c.lives === hearts - Number(!a.guard) && state().word === a.word && state().wrong === 0, "idle gravity keeps the same hue without spending a heart before the attack");
      snap("guard");
      until(() => state().rest <= 0 && !state().shot, "the rain passes");
      attack = true;
      guarded = a.guard;
    }
    if (i === 0 && mode === "clear") {
      pointer("pointerdown", 318, 330);
      pointer("pointermove", 406, 329);
      pointer("pointercancel", 406, 329);
      check(state().mode === "place", "cancelled drag keeps the live stack");
    }
    await hear();
    land(true, i === 0 && mode === "clear");
    until(() => state().mode === "wave", "native match enters its explosion frame");
    check(state().stageWins === i, "nothing awards a seal before the wave resolves");
    snap("wave-" + i);
    if (i >= 4) {
      check(state().mined === i - 4, "the first wave leaves the prism buried");
      until(() => state().mined === i - 3, "a second real gravity wave releases the buried prism");
      snap("cascade-" + i);
    }
    until(() => state().stageWins === i + 1, "the physical match hits the Idol");
    check(state().matches > a.matches, "an actual line was scanned");
    snap("clear-" + i);
  }
  until(() => c.endWin, "both extracted crown prisms defeat the Idol");
  check(c.progress === grade && c.wrong === before && state().mined === 2, "finale preserves Spanish credit through the crown");
  if (audio) check(cues.length === 6 &&
    cues.every((cue, i) => cue.end > cue.start && (!i || cues[i - 1].end <= cue.start)),
    "all six decoded color clips finish in order without overlap");
  snap("victory");
  return { shots, grade, clearedLines: state().matches, prisms: state().mined, lives: c.lives, wrong, attack, guarded, cues };
}

(async () => {
  for (const library of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== library.name()) continue;
    const browser = await library.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,attack").split(",")) {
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
