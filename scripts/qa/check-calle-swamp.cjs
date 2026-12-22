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
  const round = c.round.bind(c);
  let pending;
  c.round = (...args) => {
    const deal = round(...args);
    pending = deal.target;
    return deal;
  };
  const answer = c.answer.bind(c);
  c.answer = (ok, x, y, word, soft) => {
    if (ok && (word || pending)) learned.add((word || pending).es);
    answer(ok, x, y, word, soft);
  };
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native crossing did not clear");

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
  const rows = [858, 772, 686, 600, 514];
  const realm = () => scene.realm();
  const guide = () => {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  };
  const raft = (row, slot, ahead = .25) =>
    132 + 228 * slot + (row === 2 ? 34 : 46) *
      Math.sin((realm().swampTime + ahead) * (row === 2 ? 1.16 : .81) + slot * 1.42 + row * 1.83);

  function hop(x, y) {
    aim(x, y);
    until(() => realm().jumping, 110, "input starts an airborne hop", () => aim(x, y));
    until(() => !realm().jumping, 55, "hop eventually lands or splashes");
  }

  function middle() {
    hop(raft(1, 1), rows[1]);
    if (realm().swampRow !== 1 || realm().raft !== 1) throw Error("The moving raft did not catch the rider");
  }

  function wrongDock() {
    for (let row = 1; row <= 3; row++) hop(raft(row, 0), rows[row]);
    if (realm().swampRow !== 3) throw Error("Failed to reach the incorrect landing approach");
    hop(132, rows[4]);
    until(() => effects.includes("#52d9ed"), 75, "wrong dock splashes");
    if (realm().life !== 2 || realm().swampRow !== 0) throw Error("Wrong dock counted as a strike");
    until(() => calls.length >= 2, 20, "wrong dock repeats the old order");
    if (calls[0] !== calls[1]) throw Error("Wrong dock replaced the passenger");
  }

  until(() => scene.encounter() && calls.length, 190, "play the initial landing order");
  if (mode === "wrong") wrongDock();
  else if (mode === "drift") {
    middle();
    const before = realm().swampX;
    for (let frame = 0; frame < 45; frame++) tick();
    if (realm().swampRow !== 1 || Math.abs(realm().swampX - before) < 8)
      throw Error("An idle rider was not carried by the raft");
  } else if (mode === "rotate") {
    aim(raft(1, 1), rows[1]);
    until(() => realm().jumping, 110, "get airborne before rotating", () => aim(raft(1, 1), rows[1]));
    const position = realm();
    window.continueCrossing = () => {
      if (quest.session() !== c || !realm().jumping ||
          realm().swampX !== position.swampX || realm().swampY !== position.swampY)
        throw Error("Rotation reset the current leap");
      until(() => realm().swampRow === 1 && !realm().jumping, 65, "complete the hop after rotating");
    };
  } else if (mode === "capstan") {
    until(() => realm().phase === 1 && scene.encounter(), 2200, "reach the capstan", guide);
    hop(360, rows[1]);
    if (realm().capstan) throw Error("Capstan opened without waiting");
    hop(360, rows[2]);
    if (realm().swampRow !== 0 || realm().capstan) throw Error("Player bypassed the closed capstan");
    until(() => realm().capstan, 450, "hold the blue capstan", guide);
    until(() => realm().life === 1, 420, "cross the moving prow once the lock opens", guide);
  } else if (mode === "boat") {
    until(() => realm().phase === 2 && realm().swampRow === 3 && !realm().jumping, 4000,
      "board the moving ferry", guide);
    if (realm().aboard) throw Error("A hop across the ferry counted as a ride");
    until(() => realm().aboard, 140, "wait for an actual ferry ride");
    until(() => realm().life === 2, 570, "jump from the ferry to the named open lock", guide);
  } else if (mode === "sink") {
    middle();
    hop(raft(2, 1), rows[2]);
    if (realm().swampRow !== 2 || realm().raft !== 1) throw Error("The rider did not board the diving raft");
    until(() => effects.includes("#52d9ed"), 360, "waiting on the diving raft causes a splash");
    if (realm().swampRow !== 0 || realm().life !== 2 || realm().dockWord !== calls[0])
      throw Error("A sinking platform changed the order or paid boss damage");
  } else if (mode === "keyboard") {
    const arrow = (action) => window.dispatchEvent(new KeyboardEvent(action, {
      key: "ArrowUp", code: "ArrowUp", bubbles: true,
    }));
    arrow("keydown");
    until(() => realm().jumping, 100, "up arrow starts the hop");
    arrow("keyup");
    until(() => realm().swampRow === 1 && !realm().jumping, 100, "keyboard reaches the first raft");
  } else if (mode === "knockout") {
    until(() => c.over, 9200, "waiting through repeated tides empties the hearts");
    if (!c.over || c.endWin || c.lives !== 0) throw Error("Repeated falls failed to knock the player out");
  } else if (mode === "voice") {
    window.nextDockOrder = () => {
      until(() => realm().life === 1, 680, "deliver the first passenger", guide);
      until(() => calls.length >= 2, 20, "play the next landing order");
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
  url.search = "?game=calle&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,drift,rotate,sink,keyboard,capstan,boat,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.swampClips = [];
            window.swampHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = swampHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                swampClips.push({ hash: sources.get(this.buffer), from,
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
          if (mode === "drift") {
            const nextWord = await page.evaluate(() => __quest.session().scene.realm().dockWord);
            await page.getByText(nextWord, { exact: true }).waitFor({ timeout: 4500 });
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueCrossing());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldShore = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldShore &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived landing word " + word);
                return swampHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                swampClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextDockOrder());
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
