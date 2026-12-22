// Finish the native ward first. Drive each linked, split and reversed dose
// through ordinary canvas input in the three new treatment rooms.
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
  let seed = 713 * 31 + 10 * 427 + "pildoras".length;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("pildoras", undefined, undefined, 10);
  const c = q.session();
  const s = c.scene;
  const state = () => s.realm().rencor;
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
      ward: state(), realm: state() ? undefined : s.realm(),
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
  function rotateTo(rot) {
    for (let i = 0; i < 5 && state().rot !== rot; i++) tap(270, 862);
    check(state().rot === rot, "the pill uses its actual joint rotation");
  }
  function slideTo(x, drag = false, release = true) {
    if (drag) {
      if (state().x === x) tap(x < 4 ? 450 : 90, 862);
      const a = 133 + (state().x + 0.5) * 51, b = 133 + (x + 0.5) * 51;
      pointer("pointerdown", a, 325);
      pointer("pointermove", b, 330);
      pointer(release ? "pointerup" : "pointercancel", b, 330);
    } else for (let i = 0; i < 9 && state().x !== x; i++) tap(state().x > x ? 90 : 450, 862);
    check(state().x === x, "physical dose arrives at the chosen guide");
  }
  function ordered(correct, drag = false) {
    const a = state();
    const rot = a.phase === 0 ? correct ? 2 : 0
      : a.phase === 1 ? 0 : [2, 0, 3][a.sequence];
    const x = a.phase === 0 ? a.lane + Number(correct) : a.phase === 2 ? a.sequence === 1 ? 4 : 3 : a.lane;
    rotateTo(rot);
    slideTo(x, drag);
    if (!drag) tap(630, 862);
    check(state().flight >= 0, "released dose actually falls through the bottle");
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
  check(state() && c.progress === c.goal && s.dbg().won > 0, "the three native wards end at full Spanish credit");
  const grade = c.progress, before = c.wrong, hearts = c.lives;
  let wrong = false, attack = false, reversed = false, splitRetry = false;
  for (let i = 0; i < 9; i++) {
    const phase = i < 2 ? 0 : i < 6 ? 1 : 2;
    until(() => state()?.phase === phase && state()?.completed === i &&
      s.encounter() && state().delay <= 0, "live treatment slot");
    if (!i) {
      const deadline = performance.now() + 1200;
      const bounds = canvas.getBoundingClientRect();
      while (performance.now() < deadline &&
        document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height * 0.86) !== canvas)
        await new Promise((r) => requestAnimationFrame(r));
    }
    snap("ward-" + i);
    const a = state();
    if (!i && mode === "wrong") {
      ordered(false);
      until(() => c.lives === hearts - 1 && state().rejection === 1, "wrong colored end takes exactly one heart");
      check(a.word === state().word && c.wrong === before &&
        JSON.stringify(a.cells) === JSON.stringify(state().cells), "same treatment and unchanged bottle");
      snap("wrong");
      until(() => state().delay <= 0, "same dose is returned");
      wrong = true;
    }
    if (!i && mode === "attack") {
      check(a.shield === s.dbg().shield, "the finale takes the correct native shield state");
      until(() => state().pulse > 0, "the red leap is forecast before any impact");
      snap("warning");
      until(() => a.shield ? !state().shield : c.lives === hearts - 1, "the warned real leap reaches the vial");
      check(c.lives === hearts - Number(!a.shield) && state().word === a.word &&
        state().rejection === 0, "idle gravity keeps the prescription before the real attack");
      snap("attack");
      until(() => state().delay <= 0 && !state().hot, "the leap clears the inlet");
      attack = true;
    }
    if (!i && mode === "clear") {
      slideTo(4, true, false);
      check(state().flight < 0, "cancelled touch never releases a dose");
    }
    if (phase === 1 && !a.half) {
      if (i === 2 && mode === "split") {
        tap(102, 781);
        check(state().colors.length === 1 && state().spared >= 0, "the two halves can detach");
        tap(102, 781);
        check(state().colors.length === 2 && state().spared === -1, "rejoining before a drop restores the original pair");
        tap(102, 781);
        ordered(false);
        until(() => state().rejection === 1 && c.lives === hearts - 1, "a wrong split loses one heart");
        check(state().colors.length === 2 && state().word === a.word, "an incorrect split returns the pair for reordering");
        until(() => state().delay <= 0, "the split retry can proceed");
        splitRetry = true;
      }
      rotateTo(2);
      tap(102, 781);
      check(state().colors.length === 1 && state().spared >= 0, "separate the linked halves before delivery");
      snap("split-" + i);
    }
    if (i === 8) {
      check(state().up && state().hp === 1, "the last core remains in the genuinely inverted bottle");
      snap("inverted");
      reversed = true;
    }
    await hear();
    ordered(true, !i && mode === "clear");
    until(() => state().completed === i + 1, "physical dose completes the current treatment");
    if (phase < 2) check(state().chain >= 1 && state().lesions.some(Boolean), "native color line cleared actual units");
    if (phase === 2) check(state().hp === 8 - i, "matching dose alone strips a real core layer");
    snap("cure-" + i);
  }
  until(() => c.endWin, "the final core can be neutralized after reversal");
  check(c.progress === grade && c.wrong === before && reversed, "the final fight preserves the ward Spanish credit");
  if (audio) check(cues.length === 9 &&
    cues.every((cue, i) => cue.end > cue.start && (!i || cues[i - 1].end <= cue.start)),
    "the nine decoded treatment color clips play without overlap");
  snap("victory");
  return { shots, grade, treatments: state().completed, lives: c.lives, wrong, attack, reversed, splitRetry, cues };
}

(async () => {
  for (const library of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== library.name()) continue;
    const browser = await library.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,attack,split").split(",")) {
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
