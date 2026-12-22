const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const state = () => scene.realm().mole;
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
  if (c.progress !== c.goal) throw Error("The real tunnels opened before the native word quota");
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
  function tile(cell) { tap(72 + cell % 9 * 72, 333 + Math.floor(cell / 9) * 59); }
  function shaft(dir) {
    const keys = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"];
    for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { key: keys[dir], cancelable: true }));
  }
  function lineOfSight(m) {
    const x = m.pos % 9, y = Math.floor(m.pos / 9), end = m.mole.pos;
    const u = end % 9, v = Math.floor(end / 9);
    if ((x === u) === (y === v)) return false;
    const dir = Math.sign(u - x) + 9 * Math.sign(v - y);
    for (let step = 1, tile = m.pos + dir; step <= m.hose && m.ground[tile] === 1; step++, tile += dir)
      if (tile === end) return true;
    return false;
  }
  if (mode === "rock") {
    const starting = state();
    if (starting.ground[starting.prop] || !starting.shell) throw Error("Rock support already removed");
    until(() => state().rockWind > .2, "wooden prop triggers a visible cave-in warning", 5000, guide);
    const loose = state();
    if (!loose.ground[loose.prop] || !loose.shell || loose.rockY !== starting.rockY)
      throw Error("Warning should precede the boulder drop");
    until(() => state().cracks === 1, "falling boulder must actually hit the armored body", 1000, guide);
    if (state().shell || !state().mole.hp || state().rockY <= loose.rockY + 130)
      throw Error("Falling boulder bypassed the shell or traveled too little");
    enter(1);
  } else if (mode === "wrong") {
    tile(state().decoy);
    until(() => state().misses === 1, "dig a physical path to the decoy supply", 1600);
    if (c.lives !== before.hearts - 1 || state().word !== word || state().routed || state().pos !== 4)
      throw Error("Wrong supply should take one heart and repeat the same order");
    enter(1);
  } else if (mode === "hose") {
    enter(1);
    const original = state();
    pointer("pointerdown", 598, 945);
    for (let i = 0; i < 65; i++) tick();
    pointer("pointerup", 598, 945);
    if (state().mole.hp !== original.mole.hp) throw Error("A hose through dirt cannot damage the Mole");
    until(() => state().routed && !state().walk && lineOfSight(state()) && state().mole.hp === original.mole.hp,
      "reach a reachable live tunnel without spending the first tank strike", 5500, guide);
    const m = state();
    const u = m.mole.pos % 9, v = Math.floor(m.mole.pos / 9);
    const x = m.pos % 9, y = Math.floor(m.pos / 9);
    const dir = u !== x ? u > x ? 3 : 0 : v > y ? 2 : 1;
    // The tap aims the nozzle without teleporting the miner. The held button supplies pressure.
    tile(m.mole.pos);
    if (state().facing !== dir || state().pos !== m.pos) throw Error("Tap missed the aligned creature");
    pointer("pointerdown", 598, 945);
    until(() => state().mole.hp === original.mole.hp - 1, "real pump pressure releases a hit", 1400);
    pointer("pointerup", 598, 945);
    if (state().hose <= original.hose || state().tanked !== 1) throw Error("The named tank must pay once");
    enter(2);
  } else if (mode === "rescue") {
    enter(2);
    const start = state();
    until(() => state().freed, "finish all live armor hits to free the miner", 7000, guide);
    if (state().carrying || state().ended || state().rescues !== start.rescues)
      throw Error("The miner cannot reach the lift before pickup");
    tile(76);
    until(() => state().carrying, "walk through the tunnels and pick up the miner", 4300);
    if (state().pos !== 76 || state().ended) throw Error("Pickup should not teleport the miner");
    tile(4);
    until(() => c.over, "reach the lift with the miner", 7700, guide);
    if (!c.endWin || state().pos !== 4 || !state().ended || state().rescues !== start.rescues + 1)
      throw Error("Victory must follow the real rescue trip");
  } else if (mode === "cave") {
    enter(2);
    until(() => state().routed, "recover the named brace first", 4700, guide);
    until(() => state().warn < .68 && state().blasts > 0 && state().eruption <= 0,
      "show the column before a cave-in", 1500);
    const warning = state();
    until(() => state().eruption > .25, "activate the warned column", 550);
    if (state().dangerLane !== warning.dangerLane) throw Error("Danger moved when the cave-in began");
  } else if (mode === "silent") {
    until(() => state().routed, "silent fallback lets the player recover the correct supply", 3800, guide);
    if (state().heard || !calls.includes(word)) throw Error("Silent fallback depended on the narrator");
  } else if (mode === "rotate") {
    shaft(2);
    until(() => state().pos === 13 && !state().walk, "take first physical dig step", 200);
    window.continueMole = () => {
      if (q.session() !== c || state().pos !== 13) throw Error("Rotation reset the tunnel");
      tile(state().kit);
      until(() => state().routed, "take the correct supply after rotation", 3100);
    };
  } else {
    window.molePhase = phase => { enter(phase); return state().word; };
    window.moleHeard = () => state().heard;
  }
  return { before, progress: c.progress, good: c.correct, wrong: c.wrong, calls, word, words };
}
function sampleAudio() {
  window.moleAudio = [];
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
    if (marks.has(this.buffer) && window.__quest?.session()?.scene.realm?.().mole) {
      const from = this.context.currentTime;
      moleAudio.push({ hash: marks.get(this.buffer), from, until: from + this.buffer.duration / this.playbackRate.value });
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
      moleAudio.find(event => event.hash === hash && event.from >= time),
    { hash, time }, { timeout: 10000 });
    return event.jsonValue();
  }
  let previous = await sample(result.word, 0);
  const heard = [result.word];
  assert.ok(await page.evaluate(() => moleHeard()));
  for (const phase of [1, 2]) {
    const word = await page.evaluate(n => molePhase(n), phase);
    assert.ok(result.words.includes(word) && !heard.includes(word));
    previous = await sample(word, previous.until - .025);
    heard.push(word);
  }
  return heard;
}

(async () => {
  const url = pathToFileURL(resolve(process.argv[2]));
  url.search = "?game=excava&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  const modes = (process.env.MODES || "rock,wrong,hose,rescue,cave,silent,rotate").split(",");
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
            await page.evaluate(() => continueMole());
          }
          if (mode === "voice" || mode === "backlog") result.recordings = await verifyClips(page, result);
          assert.deepEqual(errors, []);
          console.log("PASS", type.name(), width, mode, JSON.stringify(result));
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
