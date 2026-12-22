const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().deluge;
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
    until(() => state()?.phase === phase && state().time > .06, "enter this real phase", 23000, () => {
      if (state()?.phase !== phase) guide();
    });
  }
  enter(0);
  if (c.progress !== c.goal) throw Error("The rainbow finale opened before the native word quota");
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
  function walk(left, frames) {
    const x = left ? 70 : 211;
    pointer("pointerdown", x, 941);
    for (let i = 0; i < frames; i++) tick();
    pointer("pointerup", x, 941);
  }
  function gem(slot) {
    const s = state();
    tap(s.gem[slot], 741 + s.camera - s.hero.h - 87);
  }
  function waitForGem() { until(() => state().canRead, "make both gems available", 1400); }
  if (mode === "freeze") {
    waitForGem();
    const base = state();
    gem(base.correct);
    until(() => state().charged, "walk into range and catch the called gem with an arc", 1300);
    const frost = state();
    if (frost.freeze < 6 || frost.sea > base.sea - 27 || frost.floats !== base.floats + 1)
      throw Error("A correct crystal must actually freeze and lower the flood");
    for (let i = 0; i < 45; i++) tick();
    if (state().sea !== frost.sea || state().freeze >= frost.freeze)
      throw Error("The water should stay still while the finite freeze counts down");
  } else if (mode === "wrong") {
    waitForGem();
    gem(1 - state().correct);
    until(() => state().damages === 1, "select the decoy with the gem input", 1200);
    if (c.lives !== before.hearts - 1 || state().charged || state().word !== word)
      throw Error("A wrong gem must cost a heart and repeat the same word");
    waitForGem();
    gem(state().correct);
    until(() => state().charged, "take the same word correctly on the recovery", 1400);
    if (c.lives !== before.hearts - 1 || state().word !== word) throw Error("Retry changed the original gem order");
  } else if (mode === "climb") {
    waitForGem();
    const base = state();
    tap(638, 940);
    if (state().raises !== base.raises + 1 || state().charged || c.lives !== before.hearts)
      throw Error("Casting into open sky must build a bridge and leave the order alone");
    enter(1);
    until(() => state().charged && state().hero.deck === 2, "secure the climbing charge", 9500, guide);
    const height = state().hero.h;
    const destination = state().hero.x < 451 ? 211 : 70;
    walk(destination === 70, 4);
    tap(638, 940);
    pointer("pointerdown", destination, 941);
    until(() => state().hero.arc >= 0 && state().hero.h > height + 55,
      "walk on the physical curved surface", 360);
    pointer("pointerup", destination, 941);
    tap(500, 940);
    until(() => state().hero.arc < 0 && state().hero.vy > 400, "jump from a live arc", 160);
  } else if (mode === "sluice") {
    enter(1);
    until(() => state().charged && state().hero.arc >= 0 && state().high === 2,
      "place a charged bridge above the sluice", 9500, guide);
    const armed = state();
    tap(351, 940);
    const dropping = state();
    if (dropping.drops <= armed.drops || dropping.shutters || !dropping.arcs.some(a => a.fall > 0))
      throw Error("Down must drop a real charged arc before the sluice gets credit");
    until(() => state().shutters === 1, "the falling arc reaches the still-moving sluice", 650);
    if (!state().escaped || state().impacts !== armed.impacts + 1 || state().gateX === armed.gateX)
      throw Error("The physical hit should free the summit");
  } else if (mode === "flood") {
    const base = state();
    until(() => state().sea > base.sea + 35, "real tide rises toward the idle climber", 2100);
    until(() => c.lives < before.hearts, "wait for physical contact with the tide", 2500);
    if (c.lives !== before.hearts - 1 || state().word !== word || state().hero.deck !== 0 || state().charged)
      throw Error("Flood recovery must preserve the target and restore the dry checkpoint");
  } else if (mode === "escape") {
    enter(2);
    const base = state();
    until(() => state().escaped, "free all three sluices in sequence", 13000, guide);
    const free = state();
    if (free.impacts !== base.impacts + 3 || free.floats !== base.floats + 3 || free.done || free.high > 3)
      throw Error("Each moving lock needs an actual hit before the summit can open");
    until(() => c.over, "climb to the physical summit", 9600, guide);
    if (!c.endWin || !state().done || state().hero.deck !== 6 ||
        Math.abs(state().hero.x - state().summit) >= 39) throw Error("The final lock is not the exit");
  } else if (mode === "silent") {
    until(() => state().charged, "collect from the fallback labels", 4300, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent mode required speech");
  } else if (mode === "rotate") {
    const x = state().hero.x;
    walk(true, 17);
    const kept = state().hero.x;
    if (!(kept < x)) throw Error("The movement control should move the climber");
    window.continuePrism = () => {
      if (q.session() !== c || state().hero.x !== kept) throw Error("Rotation reset the climb");
      until(() => state().charged, "collect the gem after rotation", 4500, guide);
    };
  } else if (mode === "keyboard") {
    const key = (type, value) => window.dispatchEvent(new KeyboardEvent(type, { key: value, cancelable: true }));
    const x = state().hero.x;
    key("keydown", " ");
    key("keyup", " ");
    key("keydown", "ArrowRight");
    until(() => state().hero.x > x + 45 && state().hero.h > 40, "keyboard cast and arc traversal", 180);
    key("keyup", "ArrowRight");
    key("keydown", "ArrowUp");
    key("keyup", "ArrowUp");
    until(() => state().hero.arc < 0 && state().hero.vy > 400, "jump from the arc with the keyboard", 120);
  } else {
    window.delugePhase = phase => { enter(phase); return state().word; };
    window.delugeHeard = () => state().heard;
    window.delugeGate = n => {
      until(() => state()?.phase === 2 && state().shutters === n, "enter the next sluice order", 14000, guide);
      tick();
      return state().word;
    };
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}
function sampleAudio() {
  window.delugeAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().deluge) {
      const from = this.context.currentTime;
      delugeAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      delugeAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => delugeHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => delugePhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  for (const i of [1, 2]) {
    const word = await page.evaluate(n => delugeGate(n), i);
    assert.ok(result.words.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=arcoiris&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "freeze,wrong,climb,sluice,flood,escape,silent,rotate").split(",");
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
            await page.evaluate(() => continuePrism());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
