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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native warehouse did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [];
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => { calls.push(word); say(word, ...args); };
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
  function tap(cell) { aim(63 + 99 * (cell % 7), 511 + 61 * Math.floor(cell / 7)); }
  function guide() {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  }
  function walk(cell) {
    tap(cell);
    until(() => realm().depotCell === cell, 140, "move to tile " + cell, () => tap(cell));
  }
  function loadRight() {
    for (const cell of [31, 32, 33, 26, 25]) walk(cell);
    if (realm().depotCrates[1] !== 24 || realm().depotPushes !== 1)
      throw Error("Only a push from behind should move the named crate");
  }
  function deliverRight() {
    loadRight();
    for (const cell of [32, 31, 24, 17]) {
      if (cell !== 17) walk(cell);
      else {
        tap(cell);
        until(() => realm().life === 1, 110, "press the named crate to physically strike the boss", () => tap(cell));
      }
    }
  }
  function wrongCrateReady() {
    for (const cell of [37, 36, 29, 22, 23, 30, 31, 24]) walk(cell);
    if (realm().depotCrates[0] !== 17) throw Error("The false freight never reached the jaws");
  }
  until(() => scene.encounter() && calls.length, 175, "hear the first freight order");
  if (realm().depotOrder !== 1) throw Error("Unexpected first freight order");
  if (mode === "wrong") {
    wrongCrateReady();
    tap(17);
    until(() => effects.includes("#ff7650"), 115, "wrong cargo erupts", () => tap(17));
    if (realm().depotCrates[0] !== 17 || realm().life !== 2)
      throw Error("The wrong crate moved through or paid damage");
    until(() => calls.length >= 2, 24, "the correct load repeats");
    if (calls[0] !== calls[1]) throw Error("The mistake replaced the freight order");
  } else if (mode === "undo") {
    loadRight();
    for (let i = 0; i < 22; i++) tick();
    aim(647, 953);
    if (realm().depotCell !== 26 || realm().depotCrates[1] !== 25 || realm().depotPushes)
      throw Error("Undo failed to restore the pusher and the crate");
    for (let i = 0; i < 22; i++) tick();
    aim(73, 952);
    if (realm().depotCell !== 38 || realm().depotCrates.join(",") !== "23,25")
      throw Error("Local reset did not restore the board");
  } else if (mode === "rotate") {
    loadRight();
    const before = realm();
    window.continueDepot = () => {
      const after = realm();
      if (quest.session() !== c || after.depotCell !== before.depotCell ||
          after.depotCrates.join(",") !== before.depotCrates.join(",") || !after.depotPushes)
        throw Error("Rotation reset the current freight push");
      for (const cell of [32, 31, 24]) walk(cell);
      tap(17);
      until(() => realm().life === 1, 120, "finish loading after rotating", () => tap(17));
    };
  } else if (mode === "keyboard") {
    const arrow = (action) => window.dispatchEvent(new KeyboardEvent(action, {
      key: "ArrowUp", code: "ArrowUp", bubbles: true,
    }));
    arrow("keydown");
    until(() => realm().depotCell === 31, 140, "arrow moves the player one tile forward");
    arrow("keyup");
    const rect = canvas.getBoundingClientRect();
    for (const [type, x] of [["pointerdown", 330], ["pointermove", 410], ["pointerup", 410]])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: rect.x + rect.width * x / 720, clientY: rect.y + rect.height * .78,
        pointerId: 20, pointerType: "touch", buttons: +(type !== "pointerup"), bubbles: true,
      }));
    until(() => realm().depotCell === 32, 140, "swipe moves the worker to the right");
  } else if (mode === "jaws") {
    walk(39);
    until(() => realm().depotTime >= 4.32 && realm().depotTime < 4.65, 730, "wait for a real press stroke");
    tap(32);
    until(() => effects.includes("#ff7650"), 20, "red piston prevents the live step");
    if (realm().depotCell !== 39 || realm().life !== 2)
      throw Error("Red piston let the worker pass or counted as a win");
    walk(32);
  } else if (mode === "belt") {
    until(() => realm().phase === 1 && scene.encounter(), 2700, "reach the freight lift", guide);
    for (const cell of [31, 24, 23, 30, 29, 36, 37]) walk(cell);
    if (!realm().depotSlide || realm().depotCrates[0] !== 39 || realm().depotGate || realm().life !== 2)
      throw Error("The freight belt did not move the crate a second tile");
  } else if (mode === "weights") {
    until(() => realm().phase === 2 && scene.encounter(), 6000, "reach the two-interlock floor", guide);
    until(() => realm().depotGate, 2800, "two parked crates hold the actual jaw gate", guide);
    if (!realm().depotCrates.includes(29) || !realm().depotCrates.includes(33) || realm().life !== 3)
      throw Error("The gate opened without two parked weights");
    until(() => realm().life === 2, 1600, "deliver the named crate through open jaws", guide);
  } else if (mode === "knockout") {
    wrongCrateReady();
    until(() => c.over, 1250, "repeated false loads run out of hearts", () => tap(17));
    if (c.endWin || c.lives !== 0) throw Error("Unexpected knockout result");
  } else if (mode === "voice") {
    window.nextFreightOrder = () => {
      deliverRight();
      until(() => calls.length >= 2, 20, "hear the next requested crate");
      return calls.at(-1);
    };
  }

  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=empuja&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,undo,rotate,keyboard,jaws,belt,weights,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.pressClips = [];
            window.pressHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = pressHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                pressClips.push({ hash: sources.get(this.buffer), from,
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
          if (mode === "undo") {
            const nextWord = await page.evaluate(() => __quest.session().scene.realm().depotWord);
            await page.getByText(nextWord, { exact: true }).waitFor({ timeout: 4500 });
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueDepot());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldDepot = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldDepot &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived freight word " + word);
                return pressHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                pressClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextFreightOrder());
            assert.notEqual(next, result.calls[0]);
            assert.ok(result.learned.includes(next));
            await page.getByText(next, { exact: true }).waitFor({ timeout: 4500 });
            await recording(next, first.until - .025);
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
