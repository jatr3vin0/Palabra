const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene;
  const state = () => scene.realm().joust;
  cancelAnimationFrame(q.engine.raf);
  q.engine.canvas.setPointerCapture = () => {};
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
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  const pressed = new Set();
  function key(name, held) {
    if (held === pressed.has(name)) return;
    if (held) pressed.add(name);
    else pressed.delete(name);
    window.dispatchEvent(new KeyboardEvent(held ? "keydown" : "keyup", { key: name, cancelable: true }));
  }
  function release() {
    for (const name of keys) key(name, false);
  }
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function requireUntil(check, text, count, drive) {
    for (let i = 0; i < count && !check() && !c.over; i++) {
      if (drive && i % 6 === 0) drive();
      tick();
    }
    if (!check()) throw Error(text + " " + JSON.stringify({ lives: c.lives, state: state() }));
  }
  const guide = () => scene.solve();
  const variants = new Set();
  function record() { const d = state(); if (d.attack > 0) variants.add(d.dangerCount); guide(); }
  function enter(phase) {
    release();
    requireUntil(() => state()?.phase === phase && state().time > .06, "reach this phase normally", 12500, guide);
  }
  function aim(x, y) {
    const d = state(), dx = (x - d.x + 1080) % 720 - 360;
    const correction = dx - d.vx * .29;
    key("ArrowLeft", correction < -19);
    key("ArrowRight", correction > 19);
    key("ArrowUp", d.y + d.vy * .18 > y && d.vy > -125);
    key("ArrowDown", d.y < y - 110 && Math.abs(dx) < 44 && d.vy < 100 && d.dive <= 0);
  }
  enter(0);
  if (c.progress !== c.goal) throw Error("The finale opened before the native word quota");
  const before = { progress: c.progress, good: c.correct, wrong: c.wrong, hearts: c.lives };
  const word = state().word, words = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const waitEggs = () => requireUntil(() => state().eggs.every(e => e.life > 0),
    "two real eggs follow both lance hits", 1800, guide);
  const penalty = () => {
    if (c.lives !== before.hearts - 1 || state().word !== word || state().routed)
      throw Error("The decoy must cost one heart and repeat the word");
  };
  if (mode === "duel") {
    if (state().riders[0].hp !== 2 || state().dropping) throw Error("Sentry began defeated");
    requireUntil(() => state().hits === 1, "first high lance", 1600, guide);
    if (state().riders[0].hp !== 1 || state().dropping) throw Error("First lance bypassed the second hit");
    waitEggs();
    if (state().hits !== 2 || !state().dropping) throw Error("Eggs bypassed the second lance " + JSON.stringify(state()));
    enter(1);
  } else if (mode === "wrong") {
    waitEggs();
    requireUntil(() => state().errors === 1, "fly into the actual decoy egg", 570, () => {
      const egg = state().eggs.find(e => !e.good);
      aim(egg.x + egg.vx * .10, Math.min(815, egg.y + 16));
    });
    penalty();
    release();
    enter(1);
  } else if (mode === "hatch") {
    waitEggs();
    requireUntil(() => state().hatches === 1, "unused egg should hatch into a rider", 1500, () => {
      const egg = state().eggs.find(e => e.good);
      aim(egg.x + 315, 428);
    });
    release();
    if (state().routed || state().riders[2].hp !== 1) throw Error("No live hatchling");
    enter(1);
  } else if (mode === "reserve") {
    enter(1);
    requireUntil(() => state().routed, "catch the correct moving egg after both escorts", 2200, guide);
    if (state().riders.some(r => r.hp) || state().reserve || state().went)
      throw Error("The egg must be carried to the tower");
    enter(2);
    if (state().reserve !== 1) throw Error("Landing did not bank the reserve");
  } else if (mode === "climax") {
    enter(2);
    const beforeFinalHits = state().hits;
    requireUntil(() => state().open, "capture the banner and strike in three recovery windows", 6500, record);
    if (state().hits !== beforeFinalHits + 3 || !state().routed || state().went || variants.size < 3)
      throw Error("Wrong final combat sequence " + [...variants].join(","));
    requireUntil(() => c.over, "land to finish", 1900, guide);
    if (!c.endWin || !state().went) throw Error("Victory before a real landing");
  } else if (mode === "wrongBanner") {
    enter(2);
    requireUntil(() => state().errors === 1, "physically touch the other banner", 1000, () => {
      const d = state();
      aim(d.banner[1 - d.side], 619);
    });
    release();
    if (state().routed || c.lives !== before.hearts - 1)
      throw Error("Wrong banner did not repeat the order and cost a heart");
    requireUntil(() => state().routed, "recover at the correct banner", 1600, guide);
  } else if (mode === "wrap") {
    const before = state();
    key("ArrowLeft", true);
    key("ArrowUp", true);
    requireUntil(() => state().wraps > before.wraps, "steering should wrap the board", 420);
    const wrapped = state();
    if (wrapped.x < 530 || wrapped.y >= before.y - 100) throw Error("Steering interfered with flap");
    release();
  } else if (mode === "silent") {
    waitEggs();
    if (state().heard) throw Error("Silent play unexpectedly used the recording");
    enter(1);
    if (!calls.includes(word)) throw Error("Missing attempted call");
  } else if (mode === "rotate") {
    requireUntil(() => state().hits === 1, "land first lance before rotation", 1600, guide);
    window.continueJoust = () => {
      enter(1);
      if (q.session() !== c || state().hits !== 2) throw Error("Orientation changed the game state");
    };
  } else {
    window.flyPhase = phase => { enter(phase); return state().word; };
    window.joustHeard = () => state().heard;
  }
  release();
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}

function sampleAudio() {
  window.joustAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().joust) {
      const from = this.context.currentTime;
      joustAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      joustAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => joustHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => flyPhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=justa&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "duel,wrong,hatch,reserve,climax,wrongBanner,wrap,silent,rotate").split(",");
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
            await page.evaluate(() => continueJoust());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
