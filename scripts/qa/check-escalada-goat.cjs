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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native hill did not clear");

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
  const altitudes = [[0,109,221,335,458], [0,113,227,344,529], [0,119,243,361,548]];
  function steer(x) { aim(x, 738); }
  function guide() {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  }
  function track(row, lane) {
    const r = realm(), gravity = 1680;
    const under = Math.max(0, r.goatSpeed ** 2 + 2 * gravity * (r.goatAltitude - altitudes[r.phase][row]));
    const time = r.goatTime + Math.max(0, (r.goatSpeed + Math.sqrt(under)) / gravity);
    steer((lane ? 516 : 204) + (row === 2 ? 36 + r.phase * 8 : 43 + row * 4 + r.phase * 6) *
      Math.sin(time * (lane ? -1.25 : 1.35) + row * 1.71 + lane));
  }
  function ledge(row, lane) {
    until(() => realm().goatRow === row, 140, "steer to the next ledge", () => track(row, lane));
  }
  function fall() {
    const before = effects.length;
    until(() => effects.slice(before).includes("#ff8758"), 340,
      "missing the cliff edge takes a life", () => steer(688));
  }
  until(() => scene.encounter() && calls.length, 190, "hear the first tool");
  if (mode === "bounce" || mode === "rotate") {
    until(() => realm().goatAltitude > 115, 105, "rise through the ledge on takeoff", () => track(1, 0));
    const inAir = realm();
    if (inAir.goatSpeed <= 0 || inAir.goatRow !== 0) throw Error("The ledge collided during upward motion");
    window.continueClimb = () => {
      if (quest.session() !== c || realm().goatAltitude !== inAir.goatAltitude || realm().goatTime !== inAir.goatTime)
        throw Error("Rotation reset the live jump");
      ledge(1, 0);
      if (realm().goatSpeed !== 733) throw Error("Descending contact did not start the next bounce");
    };
    if (mode === "bounce") window.continueClimb();
  } else if (mode === "wrong") {
    const wrong = 1 - realm().goatPad;
    ledge(1, wrong);
    until(() => effects.includes("#ff8758"), 140, "wrong named tool bursts", () => track(2, wrong));
    until(() => calls.length === 2, 24, "repeat the same Spanish tool");
    if (calls[0] !== calls[1] || realm().goatAnchor || realm().life !== 2)
      throw Error("Wrong ledge saved progress or replaced the word");
  } else if (mode === "keyboard") {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    until(() => realm().goatX < 267, 105, "left arrow steers in the air");
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    if (!realm().goatRunning || realm().goatAltitude <= 0) throw Error("Arrow did not start the climb");
    ledge(1, 0);
  } else if (mode === "spring") {
    until(() => realm().phase === 1 && realm().goatSpring > 0, 3100, "land on the real spring", guide);
    if (realm().goatSpeed < 920 || realm().goatRow !== 3 || realm().goatAnchor !== 2)
      throw Error("The spring did not apply its taller bounce after the tool checkpoint");
    until(() => realm().life === 1, 380, "use the taller jump to reach the high platform", guide);
  } else if (mode === "anchor") {
    until(() => realm().phase === 2 && realm().goatAnchor === 2, 5900, "save the last mountain anchor", guide);
    const word = realm().goatWord;
    fall();
    until(() => !realm().goatRunning && realm().goatAltitude === 243, 120, "respawn at the named high ledge");
    if (realm().goatRow !== 2 || realm().goatWord !== word) throw Error("A fall erased the high checkpoint");
  } else if (mode === "crest") {
    until(() => realm().phase === 2 && realm().goatSpring >= 2, 6200, "bounce again while the crest is sealed", guide);
    if (realm().life !== 3) throw Error("The closed crest paid damage before an open landing");
    until(() => realm().life === 2, 800, "land when the crest reopens", guide);
  } else if (mode === "rockfall") {
    until(() => realm().phase === 2 && realm().goatAnchor === 2, 5900,
      "reach the checkpoint beneath the falling rocks", guide);
    const seen = effects.length;
    until(() => effects.slice(seen).includes("#ff8758"), 245, "the rock actually hits the player",
      () => steer(197));
    if (realm().goatTime % 3.65 < 1.75 || realm().goatTime % 3.65 >= 3.05 ||
        realm().goatAnchor !== 2 || realm().life !== 3)
      throw Error("The collision missed the timed shaft or erased the checkpoint");
  } else if (mode === "voice") {
    window.nextToolOrder = () => {
      until(() => realm().life === 1, 760, "finish the first ascent to the Goat", guide);
      until(() => calls.length >= 2, 20, "announce the next tool");
      return calls.at(-1);
    };
  } else if (mode === "knockout") {
    for (let i = 0; i < 8 && !c.over; i++) fall();
    if (!c.over || c.endWin || c.lives !== 0) throw Error("Repeated lost footing failed to trigger Retry");
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=escalada&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "bounce,wrong,rotate,keyboard,spring,anchor,crest,rockfall,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.goatClips = [];
            window.goatHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = goatHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                goatClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueClimb());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldClimb = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldClimb &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived tool word " + word);
                return goatHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                goatClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextToolOrder());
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
