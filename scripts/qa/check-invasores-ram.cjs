const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot(mode) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  const learned = new Set();
  const answer = c.answer.bind(c);
  c.answer = (ok, x, y, word, soft) => {
    if (ok && word) learned.add(word.es);
    answer(ok, x, y, word, soft);
  };
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x) {
    const box = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: box.x + x * box.width / 720, clientY: box.y + 801 * box.height / 1000,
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native sector did not clear");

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
  function repair() {
    aim(360);
    until(() => scene.realm().shells === 3, 180, "the called bunker must arm the battery");
  }
  function lineUp() {
    const lead = () => {
      const time = scene.realm().siegeTime + .41;
      aim(468 + 49 * Math.sin(time * 1.37 + 1));
    };
    until(() => scene.realm().firing, 180, "the parked ship must launch a visible shell", lead);
  }
  until(() => scene.encounter() && calls.length, 175, "arena order");
  if (mode === "repair") {
    aim(129);
    until(() => effects.includes("#ff7952"), 180, "wrong bunker must spark");
    if (scene.realm().shells || scene.realm().life !== 3) throw Error("Wrong repair armed the ship");
    until(() => calls.length >= 2, 20, "the same order repeats after the error");
    if (calls[0] !== calls[1]) throw Error("The wrong repair replaced the order");
    repair();
    for (let step = 0; step < 45; step++) tick();
    if (scene.realm().shells !== 3 || scene.realm().firing) throw Error("The ship fired inside the bunker");
  } else if (mode === "bolt") {
    repair();
    aim(55);
    until(() => scene.realm().firing, 180, "a parking shot can be launched off target");
    until(() => !scene.realm().firing, 45, "the off-target shell passes the barrel");
    if (scene.realm().life !== 3 || !effects.includes("#687db8"))
      throw Error("The off-target shot damaged the ram");
    lineUp();
    if (scene.realm().life !== 3) throw Error("The shot paid damage before impact");
    until(() => scene.realm().life < 3, 100, "a shell traveled into the barrel");
  } else if (mode === "rotate") {
    repair();
    lineUp();
    window.continueShell = () => {
      if (quest.session() !== c || !scene.realm().firing) throw Error("Rotation dropped the shell");
      until(() => scene.realm().life < 3, 100, "shell reached the barrel after rotation");
      if (c.progress !== before.progress) throw Error("Rotation changed Spanish credit");
    };
  } else if (mode === "knockout") {
    aim(653);
    until(() => c.over, 12500, "untended batteries can lose");
    if (c.endWin || c.lives !== 0) throw Error("Wrong knockout result");
  } else if (mode === "voice") {
    window.nextRamOrder = () => {
      repair();
      lineUp();
      until(() => scene.realm().life < 3, 100, "first shell hit so the next order can start");
      until(() => calls.length >= 2, 20, "next recorded order queued");
      return calls.at(-1);
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned: [...learned] };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=invasores&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "repair,bolt,rotate,knockout,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.ramClips = [];
            window.ramHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = ramHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                ramClips.push({ hash: sources.get(this.buffer), from,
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
          assert.ok(result.calls.every((word) => result.learned.includes(word)));
          if (mode === "bolt") {
            const nextWord = await page.evaluate(() => __quest.session().scene.realm().orderWord);
            await page.getByText(nextWord, { exact: true }).waitFor({ timeout: 4500 });
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueShell());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldSector = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldSector &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived bunker word " + word);
                return ramHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                ramClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextRamOrder());
            assert.notEqual(next, result.calls[0]);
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
