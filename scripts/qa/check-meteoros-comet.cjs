const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  const realm = () => scene.realm(), state = () => realm().comet;
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = (won) => {
      if (won && !realm().active) for (let i = 0; i < 12; i++) c.say("mil", () => {});
      finish(won);
    };
  }
  function guide() {
    const p = scene.solve();
    if (!p) return;
    scene.down(p);
    if (p.to) scene.move(p.to);
    scene.up(p.to || p);
  }
  function until(test, max, reason, drive) {
    for (let i = 0; i < max && !test() && !c.over; i++) {
      if (drive && i % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ lives: c.lives, calls, state: state() }));
  }
  const calls = [], effects = [], orders = new Map();
  until(() => realm().active, 17000, "finish the native asteroid campaign", guide);
  if (c.progress !== c.goal) throw Error("The guardian opened before full vocabulary progress");
  const learned = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => {
    calls.push(word);
    if (state()?.call === word && !orders.has(realm().phase)) {
      orders.set(realm().phase, word);
      if (realm().phase === 0) window.cometFirstCue = performance.now();
    }
    if (mode !== "silent") say(word, ...args);
  };
  c.fx.burst = (x, y, color, n) => { effects.push(color); burst(x, y, color, n); };
  function post(type, x, y, pointerId = 11) {
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: rect.x + x / 720 * rect.width, clientY: rect.y + y / 1000 * rect.height,
      pointerType: pointer, pointerId, bubbles: true, buttons: +(type === "pointerdown" || type === "pointermove"),
    }));
  }
  function tap(x, y) { post("pointerdown", x, y); post("pointerup", x, y); }
  function key(type, key, code) { window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true })); }
  function enter(phase) {
    until(() => realm().phase === phase && state().time > .1, 5400, "reach live phase " + phase, guide);
  }
  function aimAt(r) {
    const s = state().ship;
    let lead = Math.hypot(r.x - s.x, r.y - s.y) / 570;
    for (let i = 0; i < 4; i++) lead = Math.hypot(r.x + r.vx * lead - s.x, r.y + r.vy * lead - s.y) / 570;
    tap(r.x + r.vx * lead, 240 + r.y + r.vy * lead);
  }
  function ready() { until(() => state().ready, 350, "hear the word or see the written fallback"); }
  until(() => scene.encounter() && orders.has(0), 290, "begin the named flight order");
  if (mode === "rotate" || mode === "motion") {
    if (pointer === "touch") {
      post("pointerdown", 300, 943, 29);
      post("pointerdown", 180, 943, 31);
    } else {
      key("keydown", "ArrowRight", "ArrowRight");
      key("keydown", "ArrowUp", "ArrowUp");
    }
    const start = state();
    until(() => state().time > start.time + .27, 95, "turn and thrust concurrently");
    const inMotion = state();
    if (Math.hypot(inMotion.ship.vx, inMotion.ship.vy) < 43 || Math.abs(inMotion.angle - start.angle) < .4)
      throw Error("The controls did not add physical rotation and velocity together");
    if (pointer === "touch") {
      if (inMotion.mask !== 6) throw Error("Both fingers must be held independently");
      post("pointerup", 300, 943, 29);
      if (state().mask !== 2) throw Error("Lifting the turn finger canceled active thrust");
      post("pointercancel", 180, 943, 31);
    } else {
      key("keyup", "ArrowRight", "ArrowRight");
      key("keyup", "ArrowUp", "ArrowUp");
    }
    if (state().mask) throw Error("Cancel left a finger active");
    if (mode === "rotate") {
      const s = state();
      window.continueComet = () => {
        const next = state();
        if (quest.session() !== c || next.time !== s.time || next.ship.x !== s.ship.x ||
            next.ship.y !== s.ship.y || next.reserve !== s.reserve) throw Error("Rotation restarted the drifting ship");
        until(() => Math.abs(state().ship.x - s.ship.x) > 9, 54, "the ship must coast after rotation");
      };
    }
  } else if (mode === "wrap") {
    tap(699, 240 + state().ship.y);
    post("pointerdown", 180, 943);
    until(() => state().seamCross > 0, 520, "fly the same ship across the arena seam");
    post("pointerup", 180, 943);
    if (state().ship.x > 117 || state().ship.vx < 100)
      throw Error("Wrapping the viewport zeroed the ship's momentum");
  } else if (mode === "wrong" || mode === "mine" || mode === "silent") {
    if (mode === "silent" && (state().heard || state().revealed || state().ready)) throw Error("No listening window");
    ready();
    if (mode === "silent" && (!state().revealed || state().heard || state().time < 1.5))
      throw Error("Muted play did not show a timed written order");
    if (mode === "wrong") {
      const first = state().call;
      const at = state().named === 1 ? 0 : 1;
      tap(state().ore[at].x, 240 + state().ore[at].y);
      until(() => state().wreckTime > 0, 170, "a physical shot at the wrong crystal must cost a heart");
      if (state().call !== first || c.lives !== before.lives - 1 || !effects.includes("#ff735e")) throw Error("Wrong-word retry failed");
      until(() => !state().wreckTime, 170, "recover the same pilot");
      ready();
      until(() => calls.filter(word => word === first).length >= 2, 90, "call the same word after impact");
      tap(state().ore[state().named].x, 240 + state().ore[state().named].y);
      until(() => state().armed, 700, "recover by firing at the named crystal", guide);
    } else {
      tap(state().ore[state().named].x, 240 + state().ore[state().named].y);
      if (state().armed) throw Error("A tap must not immediately arm the phase");
      until(() => state().armed, 300, "a real bolt must reach the called ore");
      if (state().shieldEarned !== 1 || state().shell !== 2) throw Error("Ore failed to arm the crust gate or grant armor");
      if (mode === "mine") enter(1);
    }
  } else if (mode === "salvage") {
    enter(1);
    ready();
    until(() => state().released, 280, "lead a shot to the moving cable", () => {
      const s = state();
      const x = s.anchor.x, y = s.anchor.y;
      if (x > 80 && x < 600) aimAt({ x, y, vx: 93, vy: 35 });
    });
    if (state().carrying || state().ore.length !== 3) throw Error("Cutting the cable skipped the physical pickup");
    until(() => state().carrying, 1400, "fly into the correct moving parcel", guide);
    if (state().cargoGate || state().ship.vx === 0) throw Error("Salvage transport condition failed");
    enter(2);
  } else if (mode === "wrongCargo") {
    enter(1);
    ready();
    until(() => state().released, 680, "release a moving group of cargo", guide);
    const initial = state();
    const lives = c.lives;
    const wrongIndex = initial.ore.map((r, index) => ({
      index, range: Math.hypot(r.x - initial.ship.x, r.y - initial.ship.y),
    })).filter(r => r.index !== initial.named).sort((a, b) => a.range - b.range)[0].index;
    key("keydown", "ArrowUp", "ArrowUp");
    until(() => state().wreckTime > 0 && !state().released, 1120, "fly the ship into the wrong parcel and lose a heart", () => {
      const parcel = state().ore[wrongIndex];
      tap(parcel.x + parcel.vx * .25, 240 + parcel.y + parcel.vy * .25);
    });
    key("keyup", "ArrowUp", "ArrowUp");
    if (c.lives !== lives - 1 || state().call !== initial.call || state().carrying)
      throw Error("The wrong parcel sped through the gate or changed the order");
    enter(2);
  } else if (mode === "core") {
    enter(2);
    until(() => state().armed, 480, "mine the crystal that charges the pulse", guide);
    if (!state().pulseReady) throw Error("The Spanish crystal should enable repulsion");
    tap(660, 943);
    until(() => state().surge > 0 && state().skew > 0, 72, "pulse physically pushes the escort");
    if (state().core !== 3) throw Error("A pulse must not directly damage the core");
    until(() => state().surge === 0 && state().pulseReady, 750, "an expired window must recharge the pulse");
    if (state().core !== 3) throw Error("The core lost armor without an intercept");
    until(() => c.over && c.endWin, 4300, "recharge and destroy the moving core using real projectiles", guide);
  } else if (mode === "retry") {
    until(() => c.over, 15600, "leave the ship in the debris field until it loses");
    if (c.endWin || c.lives || !effects.includes("#ff735e")) throw Error("Idle flight did not lose lives");
    window.oldComet = c;
  } else if (mode === "voice" || mode === "backlog") {
    window.cometVoiceState = () => ({ calls, state: state(), phase: realm().phase });
    window.nextCometOrder = (chapter) => {
      until(() => orders.has(chapter - 1), 4800, "announce the next flight order", guide);
      return orders.get(chapter - 1);
    };
  }
  const g = engine.g;
  g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(g); c.fx.draw(g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned, firstOrder: orders.get(0) };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=meteoros&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,motion,wrap,wrong,mine,salvage,wrongCargo,core,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if ((mode === "voice" || mode === "backlog")) await page.addInitScript(() => {
            window.cometClips = [];
            window.cometHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = cometHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                cometClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          if (desktop) await page.click("#play");
          else await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) {
            assert.ok(["practice", "gentle"].includes(process.env.PACE));
            await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          }
          const result = await page.evaluate(pilot, { mode, pointer: desktop ? "mouse" : "touch" });
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => word === "Rojo" || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueComet());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldComet &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if ((mode === "voice" || mode === "backlog")) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return cometHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  cometClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: cometClips, scene: cometVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: cometFirstCue, heard: cometVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextCometOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = cometHash(await (await fetch(library.url(file))).arrayBuffer());
                return cometClips.some(clip => clip.hash === hash && clip.from > first);
              }, first.from);
              assert.equal(scoreAfterStart, false, "a native score clip leaked after the guardian's first order");
            }
          }
          assert.deepEqual(errors, []);
          if (process.env.SHOTS) await page.screenshot({
            path: resolve(dirname(file), lib.name() + "-" + width + "-" + mode + ".jpg"),
          });
          console.log("PASS", lib.name(), width, mode, JSON.stringify(result));
          await page.context().close();
        }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
