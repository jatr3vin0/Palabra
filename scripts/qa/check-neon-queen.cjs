const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const realm = () => scene.realm(), state = () => realm().queen;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture = () => {};
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function guide() {
    const p = scene.solve();
    if (!p) return;
    scene.down(p);
    if (p.to) scene.move(p.to);
    scene.up(p.to || p);
  }
  const calls = [], effects = [], orders = new Map();
  function until(test, max, reason, drive) {
    for (let f = 0; f < max && !test() && !c.over; f++) {
      if (drive && f % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ lives: c.lives, calls, state: state() }));
  }
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = (won) => {
      if (won && !realm().active) for (let i = 0; i < 12; i++) c.say("mil", () => {});
      finish(won);
    };
  }
  until(() => realm().active, 14500, "clear the live arena", guide);
  if (c.progress !== c.goal) throw Error("Full native Spanish credit must precede the finale");
  const learned = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...rest) => {
    calls.push(word);
    if (state()?.word === word && !orders.has(realm().phase)) {
      orders.set(realm().phase, word);
      if (realm().phase === 0) window.queenFirstCue = performance.now();
    }
    if (mode !== "silent") say(word, ...rest);
  };
  c.fx.burst = (x, y, ink, n) => { effects.push(ink); burst(x, y, ink, n); };
  function post(type, x, y, pointerId = 11) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x / 720 * box.width,
      clientY: box.y + y / 1000 * box.height,
      pointerType: pointer, pointerId, bubbles: true,
      buttons: +(type === "pointerdown" || type === "pointermove"),
    }));
  }
  function tap(x, y) { post("pointerdown", x, y); post("pointerup", x, y); }
  function key(type, key, code) { window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true })); }
  function enter(phase) {
    until(() => realm().phase === phase && state().time > .1, 5500, "reach Queen phase " + phase, guide);
  }
  function ready() { until(() => state().ready, 390, "wait for the order or its timed text fallback"); }
  function arm() {
    ready();
    const p = state().wells[state().correct];
    post("pointerdown", p.x, p.y);
    if (state().armed) throw Error("Touching a well directly awarded the power");
    until(() => state().armed, 400, "a fired shot must reach the named well");
    post("pointerup", p.x, p.y);
    if (!state().shots || !state().bent || !effects.includes("#77ffe5")) throw Error("No physical deflection or reward feedback");
  }
  until(() => scene.encounter() && orders.has(0), 300, "begin a live Spanish order");
  if (mode === "rotate" || mode === "twin" || mode === "keyboard") {
    const start = state();
    if (mode === "keyboard") {
      key("keydown", "ArrowLeft", "ArrowLeft");
      key("keydown", "l", "KeyL");
      until(() => state().pilot.x < start.pilot.x - 38 && state().shots > 0, 168, "strafe left while firing right");
      const rightward = state().bolts.find(shot => shot.vx > 650 && !shot.hostile);
      if (!rightward || state().ax) throw Error("Aim key did not fire independently of movement");
      key("keyup", "ArrowLeft", "ArrowLeft");
      key("keyup", "l", "KeyL");
    } else {
      post("pointerdown", 90, 936, 29);
      post("pointerdown", 624, 936, 31);
      until(() => state().pilot.x < start.pilot.x - 34 && state().shots > 0, 168, "strafe left and shoot right concurrently");
      if (state().mx >= -.7 || state().ax <= .7) throw Error("Movement or aim finger was ignored");
      post("pointermove", 402, 936, 29);
      if (state().mx <= .7 || state().ax <= .7) throw Error("Crossing the center reclassified a stick");
      post("pointercancel", 624, 936, 31);
      if (state().ax || state().ay || state().mx <= .7) throw Error("Aim release swallowed independent movement");
      const prior = state();
      if (mode === "rotate") window.continueQueen = () => {
        const later = state();
        if (q.session() !== c || prior.time !== later.time || prior.shots !== later.shots || prior.pilot.x !== later.pilot.x)
          throw Error("Rotation reset Queen progress or the current flight");
        post("pointerup", 402, 936, 29);
        if (state().mx || state().my) throw Error("The remaining touch did not release after rotation");
      };
      else {
        window.dispatchEvent(new Event("palabra:pause"));
        if (state().mx || state().ax) throw Error("Pausing left a live stick");
      }
    }
  } else if (mode === "wrong") {
    ready();
    if (c.lives !== before.lives || state().dead) throw Error("A hit interrupted the opening order");
    const initial = state(), bad = initial.wells[1 - initial.correct];
    post("pointerdown", bad.x, bad.y);
    until(() => c.lives < before.lives && state().order !== initial.order, 310, "shoot the wrong well and take a heart penalty");
    post("pointerup", bad.x, bad.y);
    if (state().word !== initial.word || state().armed || c.lives !== before.lives - 1 ||
        !effects.includes("#ff638c") || state().foes.length < 2) throw Error("Wrong well didn't restore the same order or spawn a counterattack");
    arm();
    if (calls.filter(word => word === initial.word).length !== 2)
      throw Error("Expected a single same-word retry " + JSON.stringify({ initial: initial.word, calls, state: state() }));
  } else if (mode === "prism") {
    arm();
    const points = [[156, 365], [360, 321], [564, 365]];
    const [x,y] = points[(state().currentPrism + 2) % 3];
    post("pointerdown", x, y);
    until(() => state().reflect > 0, 195, "a decoy prism must reflect a physical projectile");
    post("pointerup", x, y);
    if (!state().bolts.some(s => s.hostile) || state().prismsLeft !== 2)
      throw Error("A reflected shot failed to remain a threat or damaged the real prism");
    enter(1);
  } else if (mode === "cage") {
    enter(1);
    arm();
    key("keydown", "ArrowUp", "ArrowUp");
    until(() => state().pilot.y < 489, 280, "strafe to the closed physical wall");
    const a = state();
    until(() => state().time > a.time + .24, 100, "try pushing during the closed cage");
    key("keyup", "ArrowUp", "ArrowUp");
    if (state().pilot.y < 485 || state().gapWidth) throw Error("The ship passed through a closed wall");
    until(() => state().latches.every(a => a === 0), 2200, "aim real shots at both cage latches", guide);
    if (!state().gapWidth && state().pilot.y < 469) throw Error("Capture chamber crossed before opening");
    enter(2);
  } else if (mode === "core") {
    enter(2);
    arm();
    const early = state();
    tap(360, 935);
    until(() => state().charge === early.charge - 1, 100, "consume a pulse charge");
    if (state().exposed || state().armor !== early.armor) throw Error("An out-of-range pulse affected Queen armor");
    until(() => state().exposed > 0, 2700, "navigate into range and open the core using repulsion", guide);
    if (state().armor < 3) throw Error("Exposure must not itself take a core segment");
    until(() => state().exit, 3000, "finish the core with actual shots", guide);
    if (state().armor || c.over) throw Error("Breaking the core skipped the physical extraction");
    until(() => c.over && c.endWin, 2400, "fly through the open portal", guide);
  } else if (mode === "silent") {
    if (state().ready || state().revealed || state().heard) throw Error("No listening window before the fallback");
    ready();
    if (!state().revealed || state().heard || state().time < 1.54) throw Error("The muted phase did not reveal the instruction");
    arm();
  } else if (mode === "retry") {
    until(() => c.over, 14500, "allow the real beam and swarm to destroy an unattended ship");
    if (c.endWin || c.lives || !effects.includes("#ff638c")) throw Error("An idle player did not lose");
    window.oldQueen = c;
  } else if (mode === "voice" || mode === "backlog") {
    window.queenVoiceState = () => ({ calls, state: state(), phase: realm().phase });
    window.nextQueenOrder = (phase) => {
      until(() => orders.has(phase - 1), 5800, "announce the next live well", guide);
      return orders.get(phase - 1);
    };
  }
  const {g} = q.engine;
  g.setTransform(q.engine.scale * q.engine.dpr, 0, 0, q.engine.scale * q.engine.dpr, 0, 0);
  scene.draw(g); c.fx.draw(g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned, firstOrder: orders.get(0) };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=neon&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,twin,keyboard,wrong,prism,cage,core,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if ((mode === "voice" || mode === "backlog")) await page.addInitScript(() => {
            window.queenClips = [];
            window.queenHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = queenHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                queenClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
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
            await page.evaluate(() => continueQueen());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldQueen &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if ((mode === "voice" || mode === "backlog")) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return queenHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  queenClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: queenClips, scene: queenVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: queenFirstCue, heard: queenVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextQueenOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = queenHash(await (await fetch(library.url(file))).arrayBuffer());
                return queenClips.some(clip => clip.hash === hash && clip.from > first);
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
