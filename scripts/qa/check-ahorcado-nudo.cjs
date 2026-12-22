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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native spelling bridges did not clear");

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
  function post(type, x, y) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
      pointerId: 14, pointerType: "touch", bubbles: true, buttons: +(type !== "pointerup"),
    }));
  }
  function tap(x) {
    post("pointerdown", x, 742);
    post("pointerup", x, 742);
  }
  function key(key) {
    const code = key === " " ? "Space" : key;
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  function guide() { scene.solve(); }
  function wind(r) {
    return [17, -39, 54][r.phase] * Math.sin(r.knotTime * (1.42 + r.phase * .18));
  }
  function aim(right = false) {
    const r = realm();
    return (right ? r.knotRightX : r.knotLeftX) - wind(r);
  }
  function next(reason) {
    const i = realm().knotIndex, phase = realm().phase;
    until(() => realm().knotIndex !== i || realm().phase !== phase, 135, reason);
  }
  until(() => scene.encounter() && calls.length, 195, "hear the missing-letter word");
  if (mode === "drag" || mode === "rotate" || mode === "wind") {
    if (mode === "wind") until(() => realm().knotTime > .48, 100, "wait for visible crosswind");
    const start = realm(), landing = aim();
    post("pointerdown", 64, 743);
    if (!realm().knotInAir) throw Error("Touch did not start a jump");
    for (let i = 0; i < 14; i++) tick();
    const flying = realm();
    if (flying.knotY >= start.knotY || flying.knotIndex) throw Error("Tap resolved the crossing without its arc");
    const finish = () => {
      post("pointermove", landing, 744);
      post("pointerup", landing, 744);
      for (let i = 0; i < 8; i++) tick();
      const now = realm(), ratio = (now.knotTime - start.knotTime) / now.knotDuration;
      const expected = start.knotX + (now.knotAim + now.knotWind - start.knotX) * ratio;
      if (Math.abs(now.knotWind - wind(start)) > .15 || Math.abs(now.knotX - expected) > .5)
        throw Error("The real jump did not follow the signaled wind and drag");
      next("the corrected air path reaches the moving deck");
    };
    if (mode === "rotate") {
      window.continueKnot = () => {
        const active = realm();
        if (quest.session() !== c || active.knotX !== flying.knotX || active.knotY !== flying.knotY ||
          active.knotTime !== flying.knotTime || !active.knotInAir)
          throw Error("Rotation reset the active jump");
        finish();
      };
    } else finish();
  } else if (mode === "water" || mode === "retry") {
    for (let i = 0; i < (mode === "retry" ? 7 : 1) && !c.over; i++) {
      tap(43);
      until(() => effects.includes("#70defe"), 140, "a short crossing splashes");
      for (let k = 0; k < 165 && !c.over; k++) tick();
    }
    if (mode === "retry") {
      if (!c.over || c.endWin || c.lives > 0) throw Error("Repeated misses did not end the encounter");
      window.oldKnot = c;
    } else if (realm().knotIndex || realm().knotLetters || realm().knotX !== 86 ||
      (c.lives >= before.lives && !effects.includes("#72fcff")))
      throw Error("A fall did not spend protection or recover on the bank");
  } else if (mode === "letters" || mode === "keyboard") {
    until(() => realm().knotIndex === 1, 190, "reach the first letter pair", guide);
    const r = realm();
    if (mode === "letters") {
      tap(aim(!r.knotRight));
      until(() => calls.length >= 2, 130, "the wrong letter repeats the identical word");
      if (calls[0] !== calls[1] || realm().knotIndex !== 1 || realm().knotLetters ||
        realm().knotCorrection !== r.knotMissing || !effects.includes("#ff795f"))
        throw Error("The wrong letter moved the checkpoint or failed to expose the correct character");
      for (let i = 0; i < 111; i++) tick();
      tap(aim(r.knotRight));
    } else {
      key(r.knotRight ? "ArrowRight" : "ArrowLeft");
      key(" ");
      if (!realm().knotInAir) throw Error("Space did not launch the keyboard-aimed jump");
    }
    next("landing on the correct letter fills its slot");
    if (realm().knotLetters !== 1) throw Error("The correct deck did not fill the missing character");
  } else if (mode === "weight" || mode === "jaws") {
    const phase = mode === "weight" ? 1 : 2, index = mode === "weight" ? 1 : 4;
    until(() => realm().phase === phase && realm().knotIndex === index, 2100,
      "reach the timed lock after its required letters", guide);
    const r = realm();
    until(() => !realm().knotOpen, 480, "wait until the advertised arrival window is closed");
    const before = effects.length;
    tap(aim());
    until(() => effects.slice(before).includes("#ff795f"), 125, "an aligned jump hits the closed lock");
    if (realm().knotLetters !== r.knotLetters || realm().knotLocks !== r.knotLocks ||
      realm().knotIndex !== index || realm().life !== 1)
      throw Error("The closed landing accepted the jump or lost the prior spelling");
    until(() => mode === "weight" ? realm().knotLocks === 1 : realm().life === 0, 730, "take the clear opening", guide);
    if (mode === "jaws" && (realm().knotLocks !== 2 || realm().knotLetters !== 3))
      throw Error("The final bank ignored the second lock or the three letters");
  } else if (mode === "voice") {
    window.nextKnotOrder = (count) => {
      until(() => calls.length >= count, 2100, "announce the next span's word", guide);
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
  url.search = "?game=ahorcado&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "drag,rotate,wind,water,letters,keyboard,weight,jaws,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.knotClips = [];
            window.knotHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = knotHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                knotClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) {
            assert.ok(["practice", "gentle"].includes(process.env.PACE));
            await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          }
          const result = await page.evaluate(pilot, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueKnot());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldKnot &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived bridge word " + word);
                return knotHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                knotClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextKnotOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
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
