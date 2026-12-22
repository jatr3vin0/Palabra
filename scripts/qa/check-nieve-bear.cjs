const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().bear;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture = () => {};
  const speak = c.say.bind(c), calls = [], forecasts = [];
  c.say = (line, ...args) => {
    if (state()) {
      if (["¡Viento!", "¡Granizo!", "¡Tormenta!"].includes(line)) forecasts.push(line);
      else calls.push(line);
    }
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
  if (c.progress !== c.goal) throw Error("The snow finale opened before the native word quota");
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
  function key(type, value) {
    window.dispatchEvent(new KeyboardEvent(type, { key: value, cancelable: true }));
  }
  function walkTo(goal, message) {
    let pressed = -1;
    for (let i = 0; i < 1400 && Math.abs(goal - state().hero.x) > 15; i++) {
      const dir = goal < state().hero.x ? 69 : 217;
      if (dir !== pressed) {
        if (pressed >= 0) pointer("pointerup", pressed, 938);
        pointer("pointerdown", dir, 938);
        pressed = dir;
      }
      tick();
    }
    if (pressed >= 0) pointer("pointerup", pressed, 938);
    if (Math.abs(goal - state().hero.x) > 21) throw Error(message);
  }
  function firstShelf() {
    tap(496, 938);
    until(() => state().hero.deck === 1, "jump and land on the first shelf", 320);
  }
  function aimAndBury(slot) {
    const a = state().animals[slot];
    walkTo(a.x + (slot === 0 ? -94 : 89), "walk into firing range");
    const x = a.x < state().hero.x ? 69 : 217;
    pointer("pointerdown", x, 938);
    for (let i = 0; i < 3; i++) tick();
    pointer("pointerup", x, 938);
    pointer("pointerdown", 640, 938);
    until(() => state().animals[slot].snow === 3, "bury the selected creature with real snow shots", 650);
    pointer("pointerup", 640, 938);
  }
  function kick(slot) {
    const a = state().animals[slot];
    walkTo(a.x - 42, "approach the frozen creature before kicking");
    pointer("pointerdown", 217, 938);
    tick();
    pointer("pointerup", 217, 938);
    tap(640, 938);
  }
  function cover() {
    enter(1);
    firstShelf();
    walkTo(407, "approach the left side of the penguin");
    pointer("pointerdown", 217, 938);
    tick();
    pointer("pointerup", 217, 938);
    pointer("pointerdown", 640, 938);
    until(() => state().bird.snow === 3, "freeze the live penguin for cover", 1280);
    pointer("pointerup", 640, 938);
    if (state().gate || state().shieldHits) throw Error("Frozen cover must intercept an actual hailstone");
    until(() => state().gate, "the frozen penguin physically blocks the hail", 2200);
    if (state().shieldHits !== 1 || !state().armor || state().hail.ttl > 0)
      throw Error("Cover has to use the rolling hail collision");
  }
  if (mode === "bury") {
    firstShelf();
    const slot = state().correct;
    aimAndBury(slot);
    const buried = state();
    if (buried.kicks || buried.ball.ttl > 0 || buried.animals[slot].thaw <= 0)
      throw Error("The gun must accumulate snow before the separate kick");
    kick(slot);
    until(() => state().ball.ttl > 0, "release the frozen prisoner down the shelf", 150);
    const start = state();
    if (start.hits !== 0 || start.ball.y < 680 || start.ball.y > 720)
      throw Error("The kick cannot hit before the snowball leaves the ledge");
    until(() => state().ball.y > start.ball.y + 48, "fall off the actual shelf edge", 850);
    enter(1);
    if (state().hits !== 1) throw Error("The downhill trajectory must supply the hit");
  } else if (mode === "wrong") {
    firstShelf();
    const slot = 1 - state().correct;
    aimAndBury(slot);
    const lost = state().faults;
    kick(slot);
    until(() => state().faults === lost + 1, "kick the decoy to trigger one life penalty", 450);
    if (c.lives !== before.hearts - 1 || state().word !== word || state().hits || state().ball.ttl > 0)
      throw Error("A wrong kick must repeat the word without creating a damaging roll");
    until(() => calls.filter(w => w === word).length === 2, "repeat the same order", 110);
  } else if (mode === "thaw") {
    firstShelf();
    const slot = state().correct;
    aimAndBury(slot);
    const beforeThaw = state().thaws;
    until(() => state().thaws > beforeThaw, "let the unopened snowball thaw", 1800);
    if (!state().animals[slot].angry || state().animals[slot].snow || state().word !== word ||
        state().hits || c.lives !== before.hearts)
      throw Error("A thaw returns an angry creature and preserves the original order");
  } else if (mode === "cover") {
    cover();
  } else if (mode === "ride") {
    enter(1);
    until(() => state().gate && state().animals[state().correct].snow === 3,
      "freeze the called creature after blocking hail", 4500, guide);
    const slot = state().correct;
    kick(slot);
    until(() => state().ball.ttl > 0, "kick a live snowball before mounting", 210);
    tap(496, 938);
    until(() => state().riding && state().rides === 1, "mount with the jump control", 320);
    until(() => state().ball.x > state().gateX - 94 && state().ball.vx > 0, "ride to the raised gate", 650);
    tap(496, 938);
    until(() => state().exitLeap && !state().riding && state().leaves === 1,
      "jump off the moving snowball", 210);
    enter(2);
  } else if (mode === "chain") {
    enter(2);
    const base = state();
    until(() => state().escaped, "roll from all three elevations", 16000, guide);
    const open = state();
    if (open.layers !== 3 || open.hits !== base.hits + 3 || open.chains < base.chains + 2 || open.done)
      throw Error("All three impacts and real chains must precede the escape");
    until(() => c.over, "climb to the exit above the avalanche", 7500, guide);
    const end = state();
    if (!c.endWin || !end.done || end.hero.deck !== 3 || Math.abs(end.hero.x - end.exitX) >= 45 ||
        end.snowline >= open.snowline) throw Error("Winning requires a real climb above the avalanche");
  } else if (mode === "weather") {
    enter(2);
    until(() => state().weatherOrder > 0 && state().weatherClock <= 1.38,
      "warn of the avalanche column", 2800);
    const forecast = state();
    const direction = forecast.column > 360 ? 69 : 217;
    pointer("pointerdown", direction, 938);
    until(() => Math.abs(state().hero.x - forecast.column) > 122, "steer clear of the warning", 220);
    pointer("pointerup", direction, 938);
    until(() => state().swell > .48, "let the advertised column fire", 1100);
    if (state().column !== forecast.column || c.lives !== before.hearts || !forecasts.includes("¡Tormenta!"))
      throw Error("The attack must strike the advertised lane and let a player evade");
  } else if (mode === "silent") {
    until(() => state().kicks > 0, "progress through the caption without audio", 4200, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent mode depended on a recording");
  } else if (mode === "rotate") {
    const x = state().hero.x;
    walkTo(x - 48, "move before rotation");
    const kept = state().hero.x;
    window.continueSnow = () => {
      if (q.session() !== c || state().hero.x !== kept) throw Error("Rotation reset the cliff");
      until(() => state().kicks > 0, "kick after rotation", 4200, guide);
    };
  } else if (mode === "keyboard") {
    const x = state().hero.x;
    key("keydown", "ArrowRight");
    key("keydown", " ");
    key("keyup", " ");
    until(() => state().hero.x > x + 43, "steer while the keyboard fire action is active", 300);
    key("keyup", "ArrowRight");
    key("keydown", "ArrowUp");
    key("keyup", "ArrowUp");
    until(() => state().hero.y < 785 && state().hero.vy < 0, "jump by keyboard", 200);
  } else {
    window.bearPhase = phase => { enter(phase); return state().word; };
    window.bearHeard = () => state().heard;
    window.bearLayer = n => {
      until(() => state()?.phase === 2 && state().layers === n, "enter the next bear armor order", 17500, guide);
      tick();
      return state().word;
    };
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, forecasts, word, words };
}
function sampleAudio() {
  window.bearAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().bear) {
      const from = this.context.currentTime;
      bearAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      bearAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => bearHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => bearPhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  for (const i of [1, 2]) {
    const word = await page.evaluate(n => bearLayer(n), i);
    assert.ok(result.words.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=nieve&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "bury,wrong,thaw,cover,ride,chain,weather,silent,rotate").split(",");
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
            await page.evaluate(() => continueSnow());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
