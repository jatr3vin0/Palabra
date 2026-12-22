const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().glutton;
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
  if (c.progress !== c.goal) throw Error("The kitchen finale opened before the native word quota");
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
  function tile(cell) {
    tap(48 + cell % 13 * 52, 298 + Math.floor(cell / 13) * 120);
  }
  function glideTo(cell) {
    tile(cell);
    until(() => state().at === cell && !state().slide,
      "walk to cell " + cell, 3900);
  }
  function closeGuard(m) {
    return m.guard.some(g => g.stun <= 0 &&
      Math.hypot(52 * (g.at % 13 - m.at % 13),
        120 * (Math.floor(g.at / 13) - Math.floor(m.at / 13))) < 155);
  }

  if (mode === "stack") {
    until(() => state().ready, "listen or show the ingredient", 1900);
    const base = state(), layer = base.layers[base.side * 3];
    const first = base.side ? 1 : -1;
    for (const segment of [first, 0, -first]) glideTo(layer.row * 13 + layer.col + segment);
    const drop = state();
    const falling = drop.layers[drop.side * 3];
    if (falling.mask !== 7 || falling.warning <= .35 || drop.crushed !== base.crushed)
      throw Error("The ingredient must sink in three parts, telegraph, and then drop");
    until(() => {
      const m = state(), upper = m.layers[m.side * 3];
      return upper.height > falling.height + 46;
    }, "fall through real vertical space", 300, guide);
    enter(1);
    if (state().crushed !== base.crushed + 1 || state().cascades !== base.cascades + 2)
      throw Error("The lead layer must knock down both layers and hit the Glutton");
  } else if (mode === "wrong") {
    enter(1);
    const base = state();
    const hearts = c.lives;
    tile(base.side ? 2 : 10);
    until(() => state().wrong === base.wrong + 1, "touch the decoy ticket", 1300);
    if (c.lives !== hearts - 1 || state().word !== base.word || state().routed || state().at !== 4)
      throw Error("A wrong ticket must take one heart and repeat that word");
    until(() => state().routed && state().serving, "recover the correct order on the retry", 2300, guide);
    if (state().at !== base.ticket) throw Error("The order was collected outside its tile");
  } else if (mode === "pepper") {
    enter(1);
    until(() => state().routed && state().serving, "pick up the order", 2500, guide);
    const start = state();
    tap(610, 943);
    if (state().pepper !== start.pepper - 1 || state().pepperHits !== start.pepperHits)
      throw Error("Pepper should spend one dose without stunning distant pursuers");
    const ladder = state().side ? 9 : 4;
    glideTo(ladder);
    glideTo(ladder + 13);
    until(() => closeGuard(state()), "let a live pursuer move into pepper range", 1900);
    const close = state();
    const fired = () => {
      tap(610, 943);
      tick();
    };
    until(() => state().pepperHits > close.pepperHits, "pepper affects a nearby live pursuer", 85, fired);
    if (!state().guard.some(g => g.stun > 2))
      throw Error("Pepper must briefly stop a pursuer");
    enter(2);
    if (state().served !== start.served + 1) throw Error("The oven must cook the carried order");
  } else if (mode === "delivery") {
    enter(2);
    const base = state();
    until(() => state().opened, "land both opposing stacks", 10000, guide);
    const open = state();
    if (open.crushed !== base.crushed + 2 || open.cascades !== base.cascades + 4 ||
        open.serving || open.loaded || open.done)
      throw Error("Two real cascades must finish before the plate can be loaded");
    until(() => state().loaded, "reach the oven and lift the final plate", 4800, guide);
    const load = state();
    if (!load.serving || load.at !== load.oven || load.heat > 0 ||
        load.guard.some(g => g.stun < 1.8) || load.done)
      throw Error("Pickup must begin at the oven and release the heat buildup");
    tile(load.door);
    until(() => c.over, "walk from the oven to the exit with the plate", 4600);
    if (!c.endWin || !state().done || state().at !== load.door || state().served !== base.served + 1)
      throw Error("Victory requires the literal final delivery");
  } else if (mode === "steam") {
    enter(2);
    until(() => state().beat === 1 && state().warning <= 1.23 && state().heat <= 0,
      "telegraph a particular steam lane", 1900);
    const forecast = state();
    if (forecast.warning < 1.14) throw Error("There should be time to evade the forecast");
    until(() => state().heat > .75, "ignite that same advertised lane", 1000);
    if (state().lane !== forecast.lane || state().beat !== forecast.beat || c.lives !== before.hearts)
      throw Error("Steam moved lanes or hurt a player on the safe catwalk");
  } else if (mode === "silent") {
    until(() => state().routed, "finish the named route without a recording", 4000, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent fallback depended on a voice clip");
  } else if (mode === "rotate") {
    glideTo(3);
    window.continueKitchen = () => {
      if (q.session() !== c || state().at !== 3) throw Error("Rotation reset the kitchen");
      glideTo(4);
      until(() => state().routed, "take the order after rotation", 3600, guide);
    };
  } else {
    window.gluttonPhase = phase => { enter(phase); return state().word; };
    window.gluttonHeard = () => state().heard;
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}
function sampleAudio() {
  window.gluttonAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().glutton) {
      const from = this.context.currentTime;
      gluttonAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      gluttonAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => gluttonHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => gluttonPhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=hamburguesa&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "stack,wrong,pepper,delivery,steam,silent,rotate").split(",");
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
            await page.evaluate(() => continueKitchen());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
