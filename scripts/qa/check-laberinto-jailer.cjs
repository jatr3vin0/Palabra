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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native maze did not clear");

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
  function tap(cell) { aim(60 + 60 * (cell % 11), 501 + 46 * Math.floor(cell / 11)); }
  function guide() {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  }
  function walk(cell) {
    tap(cell);
    until(() => realm().jailCell === cell, 135, "reach maze cell " + cell, () => tap(cell));
  }
  function approachLeftChest() {
    for (const cell of [81, 70, 69, 68, 67, 56, 45, 34, 35, 36, 25, 14, 13]) walk(cell);
  }
  function chooseWrong() {
    approachLeftChest();
    const n = effects.length;
    until(() => effects.slice(n).includes("#ff906c"), 105, "wrong chest has a real cost", () => tap(12));
    if (realm().jailKeys || realm().jailCell !== 83 || realm().life !== 2)
      throw Error("Wrong chest opened a lock");
  }
  until(() => scene.encounter() && calls.length, 185, "hear the first chest order");
  if (realm().jailChest !== 75) throw Error("Unexpected first chest location");

  if (mode === "wrong") {
    chooseWrong();
    until(() => calls.length >= 2, 22, "repeat the same chest word");
    if (calls[0] !== calls[1]) throw Error("Wrong chest replaced the original order");
  } else if (mode === "walls") {
    // The westward stone forces a turn into the higher branch.
    walk(81);
    for (let i = 0; i < 4; i++) {
      tap(80);
      for (let frame = 0; frame < 15; frame++) tick();
    }
    if (realm().jailCell !== 81) throw Error("The player crossed a solid maze wall");
    walk(70);
  } else if (mode === "rotate") {
    walk(81);
    const before = realm();
    window.continueMaze = () => {
      if (quest.session() !== c || realm().jailCell !== before.jailCell || realm().jailTime !== before.jailTime)
        throw Error("Rotation reset the maze or its patrol");
      walk(70);
    };
  } else if (mode === "keyboard") {
    const arrow = (kind) => window.dispatchEvent(new KeyboardEvent(kind, {
      key: "ArrowLeft", code: "ArrowLeft", bubbles: true,
    }));
    arrow("keydown");
    until(() => realm().jailCell === 81, 130, "arrow steps into the left corridor");
    arrow("keyup");
    const rect = canvas.getBoundingClientRect();
    for (const [type, y] of [["pointerdown", 809], ["pointermove", 733], ["pointerup", 733]])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: rect.x + rect.width * .45, clientY: rect.y + rect.height * y / 1000,
        pointerId: 20, pointerType: "touch", buttons: +(type !== "pointerup"), bubbles: true,
      }));
    until(() => realm().jailCell === 70, 140, "swipe turns at the real junction");
  } else if (mode === "guard") {
    for (const cell of [84, 85, 86]) walk(cell);
    until(() => effects.includes("#ff906c"), 420, "the moving guard catches a stationary player");
    if (!realm().jailWarning || realm().jailKeys) throw Error("A physical collision changed the key state");
  } else if (mode === "lever") {
    until(() => realm().phase === 1 && realm().jailKeys === 1, 4300, "collect the second hall's key", guide);
    if (realm().jailLever || realm().life !== 2) throw Error("The key skipped the lever");
    until(() => realm().jailLever, 2100, "reach and pull the lantern lever", guide);
    if (realm().jailCell !== realm().jailLeverCell || realm().life !== 2)
      throw Error("The portcullis opened away from the lever");
    until(() => realm().life === 1, 2800, "time the upper corridor and exit", guide);
  } else if (mode === "escort") {
    until(() => realm().phase === 2 && realm().jailKeys === 1, 6800, "find the first cell key", guide);
    if (realm().jailPrisoner >= 0 || realm().life !== 3) throw Error("The cage opened with just one key");
    until(() => realm().jailKeys === 2 && realm().jailPrisoner >= 0, 3600, "release the actual prisoner", guide);
    if (realm().jailCell !== realm().jailCage || realm().jailPrisoner !== realm().jailCage)
      throw Error("Prisoner released without reaching their cell");
    let moves = 0, previous = realm().jailCell;
    until(() => realm().life === 2, 3200, "escort the prisoner all the way to the exit", () => {
      const r = realm();
      if (previous !== r.jailCell) {
        const ahead = Math.abs(previous % 11 - r.jailCell % 11) +
          Math.abs(Math.floor(previous / 11) - Math.floor(r.jailCell / 11));
        if (ahead !== 1 || r.jailPrisoner !== previous) throw Error("Prisoner did not follow the previous tile");
        previous = r.jailCell;
        moves++;
      }
      guide();
    });
    if (moves < 10) throw Error("The escort was skipped or teleported");
  } else if (mode === "beam") {
    until(() => realm().phase === 2 && scene.encounter(), 6100, "reach the jailer's eye", guide);
    for (const cell of [81, 80, 69, 58, 59]) walk(cell);
    until(() => effects.includes("#ff906c"), 2000, "the amber corridor becomes a physical beam");
    if (!realm().jailWarning || realm().jailCell !== 82 || realm().life !== 3)
      throw Error("A beam hit did not preserve the starting order");
  } else if (mode === "knockout") {
    for (let i = 0; i < 9 && !c.over; i++) chooseWrong();
    if (!c.over || c.endWin || c.lives !== 0) throw Error("Repeated mistakes did not trigger Retry");
  } else if (mode === "voice") {
    window.nextKeyOrder = () => {
      until(() => realm().life === 1, 2800, "use the first key and reach the arch", guide);
      until(() => calls.length >= 2, 25, "play the next key order");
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
  url.search = "?game=laberinto&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,walls,rotate,keyboard,guard,lever,escort,beam,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.jailClips = [];
            window.jailHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = jailHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                jailClips.push({ hash: sources.get(this.buffer), from,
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
          if (mode === "walls") {
            const nextWord = await page.evaluate(() => __quest.session().scene.realm().jailWord);
            await page.getByText(nextWord, { exact: true }).waitFor({ timeout: 4500 });
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueMaze());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldMaze = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldMaze &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived key word " + word);
                return jailHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                jailClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextKeyOrder());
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
