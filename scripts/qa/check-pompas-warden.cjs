const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().warden;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture = () => {};
  const speak = c.say.bind(c), calls = [];
  c.say = (line, ...args) => {
    if (state()) calls.push(line);
    if (mode !== "silent" || !state()) speak(line, ...args);
  };
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = won => {
      if (won && !state()) for (let i = 0; i < 12; i++) c.say("mil");
      finish(won);
    };
  }
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function until(predicate, message, limit, drive) {
    for (let i = 0; i < limit && !predicate() && !c.over; i++) {
      if (drive && i % 5 === 0) drive();
      tick();
    }
    if (!predicate()) throw Error(message + " " + JSON.stringify({ lives: c.lives, state: state() }));
  }
  const guide = () => scene.solve();
  function enter(phase) {
    until(() => state()?.stage === phase && state().time > .06, "enter this real phase", 23000, () => {
      if (state()?.stage !== phase) guide();
    });
  }
  enter(0);
  if (c.progress !== c.goal) throw Error("The lagoon finale opened before the native word quota");
  const before = { progress: c.progress, good: c.correct, wrong: c.wrong, hearts: c.lives };
  const word = state().word, words = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  function pointer(type, x, y) {
    const r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: r.x + r.width * x / 720, clientY: r.y + r.height * y / 1000,
      pointerId: 19, pointerType: "touch", bubbles: true, buttons: type === "pointerdown" ? 1 : 0,
    }));
  }
  function tap(x, y) {
    pointer("pointerdown", x, y);
    pointer("pointerup", x, y);
  }
  function walk(left) {
    const x = left ? 70 : 211;
    pointer("pointerdown", x, 940);
    for (let i = 0; i < 4; i++) tick();
    pointer("pointerup", x, 940);
  }
  function trap(slot) {
    until(() => state().ready, "reveal the prisoner symbols", 1500);
    const a = state().swimmers[slot];
    walk(a.x < state().player.x);
    tap(632, 937);
    until(() => state().swimmers[slot].state === 1, "capture after a real bubble flight", 190);
  }
  function chase(slot, test) {
    let held = -1;
    for (let i = 0; i < 425 && !c.over && !test(); i++) {
      const m = state(), a = m.swimmers[slot], h = m.player;
      const dx = a.x - h.x, next = Math.abs(dx) < 9 ? -1 : dx < 0 ? 70 : 211;
      if (held !== next) {
        if (held > 0) pointer("pointerup", held, 940);
        if (next > 0) pointer("pointerdown", next, 940);
        held = next;
      }
      if (h.ground && h.y - 43 - a.y > 40) tap(499, 940);
      tick();
    }
    if (held > 0) pointer("pointerup", held, 940);
    if (!test()) throw Error("Manual chase missed the captive " + JSON.stringify(state()));
  }
  if (mode === "capture") {
    const target = state().correct, start = state();
    trap(target);
    const trapped = state();
    if (trapped.catches !== start.catches + 1 || trapped.bursts !== start.bursts || trapped.lit)
      throw Error("A hit must trap a swimmer before it can be burst");
    chase(target, () => state().volley.ttl > 0);
    const launch = state();
    if (launch.bursts !== start.bursts + 1 || launch.lit)
      throw Error("The capture scored before the projectile traveled");
    until(() => state().volley.y < launch.volley.y - 60, "projectile crosses real lagoon space", 180);
    enter(1);
  } else if (mode === "wrong") {
    const slot = 1 - state().correct, mark = state();
    trap(slot);
    chase(slot, () => state().injuries === mark.injuries + 1);
    if (c.lives !== before.hearts - 1 || state().word !== word || state().lit !== 0 || state().volley.ttl > 0)
      throw Error("A wrong burst must cost one heart and repeat the same Spanish word");
    until(() => calls.filter(w => w === word).length === 2, "repeat that word", 55);
  } else if (mode === "lift") {
    enter(1);
    const start = state();
    tap(499, 940);
    until(() => state().lifts === start.lifts + 1, "the player lands on the actual moon bubble", 380);
    if (!state().bounced || state().player.vy > -860 || state().lit)
      throw Error("The moon bounce must produce a real ascent before either chain breaks");
    until(() => state().player.ground && state().player.y <= 657, "land on the raised shelf", 390);
    if (state().player.y < 657) {
      tap(352, 940);
      until(() => state().player.ground && state().player.y === 657, "drop to the prisoners' shelf", 390);
    }
    enter(2);
    if (state().lifts !== start.lifts + 1) throw Error("An ascent should carry across the encounter");
  } else if (mode === "escape") {
    enter(2);
    const begin = state();
    until(() => state().doorOpen, "break all three pearl shutters", 9000, guide);
    const open = state();
    if (open.lit !== 3 || open.bursts < begin.bursts + 3 || open.done || !open.moonReady)
      throw Error("The exit must open after three physical counterattacks");
    until(() => state().lifts === open.lifts + 1, "bounce up while the tide advances", 3500, guide);
    if (state().tide.y === open.tide.y && state().tide.x === open.tide.x)
      throw Error("The tide stalled while the player escaped");
    until(() => c.over, "reach the real upper exit", 5200, guide);
    if (!c.endWin || !state().done || state().player.y !== 500 ||
        Math.abs(state().player.x - 360) > 38)
      throw Error("The final hit cannot count as escape");
  } else if (mode === "current") {
    enter(2);
    until(() => state().warning <= 1.19 && state().current <= 0, "warn about one lane", 1800);
    const warning = state();
    if (warning.warning < 1.1) throw Error("The warning must precede the surge");
    // Leave the advertised lane using the real steering control.
    const left = warning.lane >= 360, x = left ? 70 : 211;
    pointer("pointerdown", x, 940);
    until(() => Math.abs(state().player.x - warning.lane) > 120, "evade the warned column", 160);
    pointer("pointerup", x, 940);
    until(() => state().current > .6, "fire the warned lane", 500);
    if (state().lane !== warning.lane || c.lives !== before.hearts)
      throw Error("The active surge moved lanes or damaged an evading player");
  } else if (mode === "tide") {
    enter(2);
    until(() => state().doorOpen, "clear the last shutter", 9500, guide);
    const open = state(), hearts = c.lives;
    until(() => c.lives < hearts, "an advancing tide reaches a player who stays behind", 3900);
    if (c.lives !== hearts - 1 || state().word !== open.word || !state().doorOpen ||
        state().lit !== 3 || state().tide.y >= open.tide.y)
      throw Error("A physical hit should preserve the opened exit and the word tally");
  } else if (mode === "silent") {
    until(() => state().bursts > 0, "capture and pop using the silent label", 5200, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent mode required speech");
  } else if (mode === "rotate") {
    const x = state().player.x;
    walk(true);
    for (let i = 0; i < 13; i++) tick();
    const kept = state().player.x;
    if (!(kept < x)) throw Error("Steering should move the player");
    window.continueLagoon = () => {
      if (q.session() !== c || state().player.x !== kept) throw Error("Rotation reset the lagoon");
      until(() => state().bursts > 0, "catch and burst after rotation", 4800, guide);
    };
  } else {
    window.wardenPhase = phase => { enter(phase); return state().word; };
    window.wardenHeard = () => state().heard;
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}
function sampleAudio() {
  window.wardenAudio = [];
  window.clipHash = bytes => {
    let hash = 2166136261;
    for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
    return hash;
  };
  const marks = new WeakMap();
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
    const hash = clipHash(bytes);
    const result = decode.call(this, bytes, ...args);
    result?.then(buffer => marks.set(buffer, hash), () => {});
    return result;
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().warden) {
      const from = this.context.currentTime;
      wardenAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
    }
    return start.apply(this, args);
  };
}

async function verifyClips(page, result) {
  async function sample(word, time) {
    const hash = await page.evaluate(async word => {
      const archive = await window.__clipBoot, file = archive.manifest.clips.narrator[word];
      if (!file) throw Error("Missing recording " + word);
      return clipHash(await (await fetch(archive.url(file))).arrayBuffer());
    }, word);
    const event = await page.waitForFunction(({ hash, time }) =>
      wardenAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => wardenHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => wardenPhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=pompas&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "capture,wrong,lift,escape,current,tide,silent,rotate").split(",");
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    try {
      for (const [width, height] of sizes) for (const mode of modes) {
        const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        if (mode === "voice" || mode === "backlog") await page.addInitScript(sampleAudio);
        try {
          await page.goto(url.href);
          if (desktop) await page.click("#play");
          else await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          const result = await page.evaluate(trial, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.good, result.before.good);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every(word => result.words.includes(word)));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(w => innerWidth === w, height);
            await page.evaluate(() => continueLagoon());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
