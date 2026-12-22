// Exercise the browser event contract with a synthetic recognition service.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

async function micScenario(level) {
  const q = window.__quest, e = q.engine;
  const canvas = e.canvas;
  const capture = [];
  let behavior = "";
  class Receiver {
    start() {
      capture.push(this);
      if (behavior === "throw") throw Error("synthetic start failure");
      this.onstart?.();
    }
    abort() { this.aborted = true; }
  }
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Receiver });
  let c, s, d;
  async function open() {
    q.closeAll();
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.play("frases", undefined, undefined, level);
    c = q.session();
    s = c.scene;
    d = () => s.dbg();
  }
  await open();
  cancelAnimationFrame(e.raf);
  const failures = [];
  function check(condition, label) {
    if (!condition) failures.push({ label, level, progress: c.progress, wrong: c.wrong });
  }
  function tap(x, y) {
    const b = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: b.x + x * b.width / 720, clientY: b.y + y * b.height / 1000,
        pointerId: 7, pointerType: "touch", bubbles: true, cancelable: true,
        buttons: type === "pointerdown" ? 1 : 0,
      }));
  }
  function frame(n = 1) {
    for (let i = 0; i < n; i++) { c.tick(1 / 60); s.update(1 / 60); c.fx.update(1 / 60); }
  }
  const mic = () => tap(560, 929);
  const event = (text, final = true) => ({
    resultIndex: 0,
    results: [Object.assign([{ transcript: text }], { isFinal: final })],
  });
  canvas.setPointerCapture = () => {};
  const misses = () => c.wrong === 0 && c.progress === 0 && c.lives === 3;
  async function waitForQuiet() {
    const until = performance.now() + 6500;
    while (d().micSpeechBusy && performance.now() < until)
      await new Promise(requestAnimationFrame);
    check(!d().micSpeechBusy, "narration settles");
  }

  const count = capture.length;
  mic();
  check(capture.length === count, "first tap grants no microphone access");
  if (d().micSpeechBusy) {
    mic();
    check(capture.length === count, "narration blocks capture");
  }
  await waitForQuiet();
  mic();
  const previous = capture.at(-1);
  check(previous?.lang === "es-MX", "Mexican Spanish recognition");
  const staleError = previous?.onerror, staleResult = previous?.onresult;
  mic();
  check(previous?.aborted && misses(), "second live tap cancels without a grade");
  mic();
  const next = capture.at(-1);
  staleError?.({ error: "aborted" });
  staleResult?.(event(d().order));
  check(!next?.aborted && misses(), "stale capture cannot cancel or score a newer capture");
  if (next && !next.aborted) {
    next.onresult?.(event(d().order, false));
    check(!next.aborted && misses() && d().placed === 0, "interim transcripts never load crates");
    next.onresult?.(event("No " + d().order));
    check(next.aborted && misses() && d().placed === 0, "an extra negation is rejected without a grade");
  }

  await open();
  behavior = "throw";
  mic();
  await waitForQuiet();
  mic();
  check(capture.at(-1)?.aborted && misses(), "start rejection keeps manual input available");
  behavior = "";
  mic();
  const denied = capture.at(-1);
  denied?.onerror?.({ error: "not-allowed" });
  check(denied?.aborted && misses(), "permission denial keeps the order");
  mic();
  const replayed = capture.at(-1), replayTime = d().orderTime;
  tap(653, 931);
  check(replayed?.aborted && d().orderTime < replayTime && misses(), "replay closes mic and charges its usual time");

  await open();
  mic();
  await waitForQuiet();
  mic();
  const suspended = capture.at(-1);
  window.dispatchEvent(new Event("palabra:pause"));
  check(suspended?.aborted && misses(), "pause closes the capture");
  mic();
  const spoken = capture.at(-1);
  const revealed = d().order;
  spoken?.onresult?.(event("¡" + revealed.normalize("NFD").replace(/\u0301/g, "") + "!"));
  check(spoken?.aborted && d().placed === 0 && misses(), "final result starts a physical crane, no instant grade");
  frame(28);
  check(d().placed === 1 && misses(), "only one word moves on the first crane beat");
  const pending = d().placed;
  window.dispatchEvent(new Event("palabra:pause"));
  frame(45);
  check(d().placed === pending && misses(), "pause cancels remaining spoken moves");
  if (d().placed >= 0 && d().stage === 0 && d().repair < 0) {
    mic();
    capture.at(-1)?.onresult?.(event(revealed));
    for (let i = 0; i < 420 && d().stage === 0 && d().repair < 0; i++) frame();
    check(d().stage !== 0 || d().repair >= 0, "sentence flows through dispatch or normal sabotage");
    check(c.wrong === 0, "spoken loading never guesses at a word");
    if(d().stage === 1) check(c.progress === 0, "the crew must complete the field action");
  }
  await open();
  mic();
  await waitForQuiet();
  const nativeSet = window.setTimeout;
  let expire;
  window.setTimeout = (fn, ms, ...args) => {
    if (ms === 9000) expire = fn;
    return nativeSet(fn, ms, ...args);
  };
  try {
    mic();
    const stuck = capture.at(-1);
    check(typeof expire === "function", "capture has a real-time deadline");
    expire?.();
    check(stuck?.aborted && d().micState === "idle" && misses(), "stalled browser releases the microphone");
  } finally {
    window.setTimeout = nativeSet;
  }
  await open();
  mic();
  await waitForQuiet();
  mic();
  const hotMic = capture.at(-1);
  c.say(d().order);
  frame();
  check(hotMic?.aborted && misses(), "a newly queued narrator clip closes the capture");

  await open();
  mic();
  await waitForQuiet();
  mic();
  const heldThroughRotation = capture.at(-1);
  const sameSession = c;
  await window.rotateMicFixture();
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  check(heldThroughRotation?.aborted && misses() && __quest.session() === sameSession,
    "rotation closes the capture without grading or restarting");
  await window.rotateMicFixture();

  return failures;
}

(async () => {
  const all = [];
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const bounds = process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 };
      const p = await browser.newPage({ viewport: bounds, isMobile: true, hasTouch: true });
      await p.exposeFunction("rotateMicFixture", async () => {
        const { width, height } = p.viewportSize();
        await p.setViewportSize({ width: height, height: width });
      });
      const errors = [];
      p.on("pageerror", error => errors.push(error.message));
      await p.goto(process.env.URL || "http://127.0.0.1:8123/");
      if (process.env.URL) await p.locator("#play").tap();
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const level of [1, 4, 7, 10]) {
        const failures = await p.evaluate(micScenario, level);
        console.log(JSON.stringify({browser: engine.name(), level, ...bounds,failures}));
        all.push(...failures);
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
  if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(all, null, 2));
  assert.deepEqual(all, []);
})().catch(e=>{ console.error(e); process.exitCode=1; });
