const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot(mode) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x, y) {
    const box = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
        pointerId: 12, pointerType: "touch", buttons: +(type === "pointerdown"), bubbles: true,
      }));
  }
  for (let frame = 0; frame < 12500 && !c.over && !scene.realm().active; frame++) {
    if (frame % 8 === 0) {
      const p = scene.solve();
      if (p) {
        scene.down(p);
        if (p.to) scene.move(p.to);
        scene.up(p.to || p);
      }
    }
    tick();
  }
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native melody did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [], started = [], ended = [];
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, complete, valid, begin, rate, unavailable) => {
    calls.push(word);
    if (typeof complete !== "function") return say(word, complete, valid, begin, rate, unavailable);
    say(word, () => { ended.push(word); complete(); }, valid,
      () => { started.push(word); begin?.(); }, rate, unavailable);
  };
  c.fx.burst = (x, y, color, n) => { effects.push(color); burst(x, y, color, n); };
  function until(test, max, reason, drive) {
    for (let i = 0; i < max && !test() && !c.over; i++) {
      if (drive && i % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ progress: c.progress,
      lives: c.lives, calls, realm: scene.realm() }));
  }
  const realm = () => scene.realm();
  const xs = [150, 360, 570];
  function tap(note) { aim(xs[note], 751); }
  function touch(type, note, finger) {
    const r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: r.x + r.width * xs[note] / 720, clientY: r.y + r.height * .751,
      pointerId: finger, pointerType: "touch", buttons: +(type !== "pointerup"), bubbles: true,
    }));
  }
  function guide() {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  }
  function beat() { until(() => realm().organState === "beat", 700, "wait for an open echo window"); }
  function phaseTwo() {
    until(() => realm().phase === 2 && realm().organState === "beat", 8500, "reach the chord register", guide);
  }
  function failure() {
    until(() => effects.includes("#ff7952"), 180, "failed note produces a visible strike");
    if (realm().life !== 2 || realm().organState !== "recoil") throw Error("A failed note damaged the boss");
  }
  until(() => scene.encounter() && calls.length, 215, "hear the first organ note");
  const phrase = realm().organPhrase;
  if (mode === "voice") {
    window.voicePulse = (next) => {
      tick();
      if (next) return ended[0] === calls[0] && calls.length >= 2 ? calls[1] : false;
      if (realm().organState === "beat") {
        if (started.length < 2 || ended.length < 2) throw Error("The response opened before playback finished");
        return true;
      }
      return false;
    };
  } else if (mode === "wrong") {
    beat();
    tap(3 - phrase[0] - phrase[1]);
    failure();
    until(() => calls.length >= 3, 690, "repeat the first word after a false note");
    if (calls[0] !== calls[2]) throw Error("False note reset to a different phrase");
  } else if (mode === "early") {
    until(() => realm().organState === "lead", 700, "read the amber lead-in");
    tap(phrase[0]);
    failure();
  } else if (mode === "late") {
    beat();
    failure();
  } else if (mode === "forward" || mode === "rotate") {
    beat();
    tap(phrase[0]);
    if (realm().organBeat !== 1 || realm().life !== 2) throw Error("First note skipped the second beat");
    window.continueOrgan = () => {
      if (quest.session() !== c || realm().organBeat !== 1) throw Error("Rotation reset the echo phrase");
      beat();
      tap(phrase[1]);
      until(() => realm().life === 1, 130, "two notes on separate beats damage the Director");
    };
    if (mode === "forward") window.continueOrgan();
  } else if (mode === "reverse") {
    until(() => realm().phase === 1 && realm().organState === "beat", 6200, "reach the reverse register", guide);
    const sequence = realm().organPhrase;
    tap(sequence[2]);
    if (realm().organBeat !== 1) throw Error("Reverse phase did not accept the last call first");
    for (const index of [sequence[1], sequence[0]]) { beat(); tap(index); }
    until(() => realm().life === 1, 150, "finish the reversed phrase");
  } else if (mode === "chord" || mode === "pause") {
    phaseTwo();
    const score = realm().organPhrase;
    touch("pointerdown", score[0], 20);
    if (realm().organBeat !== 0 || realm().organChord !== 1 << score[0])
      throw Error("One contact counted as a chord");
    if (mode === "pause") {
      window.dispatchEvent(new Event("palabra:pause"));
      if (realm().organChord) throw Error("Pause retained a partial chord");
      touch("pointerup", score[0], 20);
      beat();
      touch("pointerdown", score[0], 20);
    }
    touch("pointerdown", score[1], 21);
    if (realm().organBeat !== 2 || realm().organChord !== (1 << score[0]) + (1 << score[1]))
      throw Error("Distinct contacts did not form the chord");
    touch("pointerup", score[0], 20);
    touch("pointerup", score[1], 21);
    beat();
    tap(score[2]);
    until(() => realm().life === 2, 150, "finish on the separate closing note");
  } else if (mode === "keyboard") {
    const keys = ["ArrowLeft", "ArrowUp", "ArrowRight"];
    for (const index of phrase) {
      beat();
      for (const type of ["keydown", "keyup"])
        window.dispatchEvent(new KeyboardEvent(type, { key: keys[index], code: keys[index], bubbles: true }));
    }
    until(() => realm().life === 1, 150, "keyboard completes the forward phrase");
  } else if (mode === "knockout") {
    until(() => c.over, 8500, "repeated missed beats end the run");
    if (c.endWin || c.lives !== 0) throw Error("Unexpected knockout result");
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=simon&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,early,late,forward,reverse,chord,pause,rotate,keyboard,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.organClips = [];
            window.organHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = organHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                organClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          const result = await page.evaluate(pilot, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueOrgan());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldOrgan = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldOrgan &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived organ note " + word);
                return organHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                organClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const cue = await page.waitForFunction(() => voicePulse(true), null, { timeout: 9000 });
            const next = await cue.jsonValue();
            assert.notEqual(next, result.calls[0]);
            assert.ok(result.learned.includes(next));
            await page.getByText(next, { exact: true }).waitFor({ timeout: 4500 });
            const second = await recording(next, first.until - .025);
            assert.ok(second.from >= first.until - .025);
            await page.waitForFunction(() => voicePulse(false), null, { timeout: 9000 });
            result.recordings = [result.calls[0], next];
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
