const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().sphinx;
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
  function until(predicate, description, limit, drive) {
    for (let i = 0; i < limit && !predicate() && !c.over; i++) {
      if (drive && i % 5 === 0) drive();
      tick();
    }
    if (!predicate()) throw Error(description + " " + JSON.stringify({ lives: c.lives, state: state() }));
  }
  const guide = () => scene.solve();
  function enter(phase) {
    until(() => state()?.phase === phase && state().time > .06, "reach the real pyramid phase", 20000, () => {
      if (state()?.phase !== phase) guide();
    });
  }
  enter(0);
  if (c.progress !== c.goal) throw Error("The finale opened before the native word quota");
  const before = { progress: c.progress, good: c.correct, wrong: c.wrong, hearts: c.lives };
  const word = state().word, words = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const arrows = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"];
  function press(key) {
    for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { key, cancelable: true }));
  }
  function tap(x, y) {
    const box = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + box.width * x / 720, clientY: box.y + box.height * y / 1000,
      pointerId: 17, pointerType: "touch", bubbles: true, buttons: type === "pointerdown" ? 1 : 0,
    }));
  }
  function jump(dest, byArrow) {
    const d = state(), slot = d.tiles[d.at].links.indexOf(dest);
    if (slot < 0 || d.hop) throw Error("Test attempted an illegal jump");
    if (byArrow) press(arrows[slot]);
    else tap(d.tiles[dest].x, d.tiles[dest].y);
    until(() => state().at === dest && !state().hop, "movement reached its neighbor", 105);
  }
  if (mode === "gate") {
    jump(1, true);
    jump(4);
    jump(7);
    const closed = state();
    press("ArrowLeft");
    for (let i = 0; i < 18; i++) tick();
    if (state().at !== 7 || state().fall || state().leaps !== closed.leaps || state().tiles[3].links.includes(7))
      throw Error("An unlit gate must block passage in both directions");
    jump(4);
    jump(1);
    jump(3);
    until(() => state().bridged, "correct named rune opened seam", 200);
    const opened = state();
    if (!opened.tiles[3].links.includes(7) || !opened.tiles[7].links.includes(3) || opened.frozen <= 0)
      throw Error("The correct rune must open both directions and freeze the hunters");
    jump(7, true);
    if (state().seal !== 1) throw Error("The first seal needs its physical landing");
    jump(11, true);
    const cooling = state();
    if (cooling.at !== 11 || cooling.seal !== 1) throw Error("The second seal should still be cooling");
    until(() => state().seal === 2, "continue charging while standing on the next seal", 200);
    if (state().at !== 11 || state().leaps !== cooling.leaps) throw Error("A charged seal should not require a second jump");
    enter(1);
  } else if (mode === "wrong") {
    jump(2, true);
    jump(5);
    until(() => state().errors === 1, "touch the actual decoy rune", 170);
    if (c.lives !== before.hearts - 1 || state().word !== word || state().bridged)
      throw Error("Wrong named rune did not cost exactly one heart and repeat the word");
    enter(1);
  } else if (mode === "fall") {
    let count = 0;
    while (c.lives === before.hearts && count++ < 5) {
      press("ArrowLeft");
      if (!state().fall) throw Error("An open edge must start a fall");
      until(() => !state().fall, "return to the top after the fall", 130);
    }
    if (c.lives !== before.hearts - 1 || state().at !== 0 || state().errors)
      throw Error("Falling must spend carried armor first and then cost one heart without a word penalty");
  } else if (mode === "disc") {
    enter(1);
    const stageStart = state();
    until(() => state().carried, "recover the called disc beneath the serpent", 1800, guide);
    const ready = state();
    if (ready.at !== ready.runeTile || ready.rides !== stageStart.rides || ready.ended)
      throw Error("The disc should wait at the named rune");
    tap(ready.liftX, ready.tiles[ready.at].y);
    until(() => state().disc && state().rides === stageStart.rides + 1, "board the disc", 80);
    const airborne = state();
    if (airborne.to !== 0 || airborne.at === 0 || airborne.ended) throw Error("Disc ride must travel to the apex");
    enter(2);
    if (state().shield < 1) throw Error("The actual ride should bank one shield");
  } else if (mode === "climax") {
    enter(2);
    until(() => state().warning < .75 && state().ward.includes(1), "red path precedes the strike", 500);
    const warn = state();
    if (warn.flare > 0 || warn.ward[0]) throw Error("Warning must allow time and leave apex open");
    until(() => state().flare > .1, "the forecast becomes active", 155);
    if (!state().ward.every((flag, index) => warn.ward[index] === flag)) throw Error("Warning moved at impact");
    until(() => state().opened, "charge all three seals with real landings", 9500, guide);
    if (state().seal !== 3 || state().at === 0 || state().ended) throw Error("Seals should only open the apex");
    until(() => c.over, "jump physically to the apex", 2300, guide);
    if (!c.endWin || state().at !== 0 || !state().ended) throw Error("Early victory");
  } else if (mode === "rotate") {
    jump(1, true);
    window.continueSphinx = () => {
      if (q.session() !== c || state().at !== 1) throw Error("Rotation reset the board");
      jump(3);
      until(() => state().bridged, "rune after rotation", 190);
      enter(1);
    };
  } else if (mode === "silent") {
    until(() => state().bridged, "silent fallback opens the correct rune", 2000, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent fallback depended on audio");
  } else {
    window.sphinxPhase = phase => { enter(phase); return state().word; };
    window.sphinxHeard = () => state().heard;
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}
function sampleAudio() {
  window.sphinxAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().sphinx) {
      const from = this.context.currentTime;
      sphinxAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      sphinxAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => sphinxHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => sphinxPhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=piramide&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "gate,wrong,fall,disc,climax,silent,rotate").split(",");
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
            await page.evaluate(() => continueSphinx());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
