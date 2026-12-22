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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native maze boards did not clear");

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
  function swipe(right) {
    const x = realm().nightX, y = realm().nightY;
    post("pointerdown", x, y);
    post("pointermove", x + (right ? 83 : -83), y);
    post("pointerup", x + (right ? 83 : -83), y);
  }
  function key(dir) {
    const key = "Arrow" + dir;
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code: key, bubbles: true }));
  }
  function guide() { scene.solve(); }
  until(() => scene.encounter() && calls.length, 195, "hear the called fruit");
  const right = realm().nightNamed === 1;
  if (mode === "fruit" || mode === "rotate") {
    const startingCell = realm().nightCell;
    swipe(right);
    until(() => realm().nightCell === startingCell + (right ? 1 : -1), 40, "swipe steers along the corridor");
    if (realm().nightWard) throw Error("The fruit worked before contact");
    const recover = () => {
      until(() => realm().nightWard > 0, 60, "continuous movement reaches the called fruit");
      if (realm().nightCell !== startingCell + (right ? 2 : -2) || realm().nightOpen || !realm().nightDots)
        throw Error("The named fruit did not reverse the chase or opened the boss before the dots");
    };
    if (mode === "rotate") {
      const moving = realm();
      window.continueNight = () => {
        const live = realm();
        if (quest.session() !== c || live.nightCell !== moving.nightCell || live.nightHeading !== moving.nightHeading ||
          live.nightX !== moving.nightX || live.nightTime !== moving.nightTime)
          throw Error("Rotation reset the corridor position or heading");
        recover();
      };
    } else recover();
  } else if (mode === "wrong") {
    swipe(!right);
    until(() => calls.length >= 2, 120, "a wrong fruit spends protection and replays its order");
    if (calls[0] !== calls[1] || realm().nightWard || realm().nightCell !== 82 ||
      (c.lives >= before.lives && !effects.includes("#72fcff")) || !effects.includes("#ff7459"))
      throw Error("Wrong fruit did not repeat the order or return to the start");
  } else if (mode === "turn") {
    key(right ? "Right" : "Left");
    const beforeBend = right ? 85 : 79;
    const openTurn = right ? 75 : 67;
    until(() => realm().nightCell === beforeBend, 160, "reach the wall before the corner");
    key("Up");
    if (realm().nightCell !== beforeBend) throw Error("Queued turn teleported through a wall");
    until(() => realm().nightCell === openTurn, 110, "apply the buffered turn at the first open corner");
  } else if (mode === "dots") {
    swipe(right);
    until(() => realm().nightWard > 0, 100, "activate reversal");
    if (realm().nightOpen) throw Error("The Shade opened before the embers were cleared");
    until(() => realm().nightDots < 5 && realm().phase === 0, 1200, "pick up gold embers in the maze", guide);
    until(() => realm().phase === 1, 2300, "clear the last ember and physically catch the Shade", guide);
  } else if (mode === "tunnel") {
    until(() => realm().phase === 1 && realm().nightWard > 0, 4100, "take the tunnel chamber's named fruit", guide);
    if (realm().nightOpen || realm().nightPasses) throw Error("The chasers opened before the side tunnel");
    until(() => realm().nightPasses > 0, 1500, "cross the tunnel", guide);
    if (![44, 54].includes(realm().nightCell)) throw Error("The tunnel did not move between opposite mouths");
    until(() => realm().nightCaptures === 1 && realm().phase === 1, 1700, "catch the first hunter and keep the room active", guide);
    until(() => realm().phase === 2, 1600, "catch the second hunter", guide);
  } else if (mode === "lanterns") {
    until(() => realm().phase === 2 && realm().nightWard > 0, 5100, "reverse the Night Hunger", guide);
    until(() => [1, 2].includes(realm().nightLanterns), 1200, "light the first lantern", guide);
    if (realm().nightOpen || !realm().life) throw Error("One lantern released the final hunter");
    until(() => realm().nightLanterns === 3, 1400, "light the other lantern", guide);
    until(() => realm().life === 0, 1600, "catch the open heart", guide);
    if (!realm().nightOpen || realm().nightCaptures !== 1 || realm().nightGhost !== realm().nightCell)
      throw Error("The final hit did not come from a real contact with the open hunter");
  } else if (mode === "retry") {
    until(() => c.over, 8300, "an unpowered idle player repeatedly loses to the chaser");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff7459"))
      throw Error("The chaser's lethal contact did not end the run");
    window.oldNight = c;
  } else if (mode === "voice") {
    window.nextNightOrder = (count) => {
      until(() => calls.length >= count, 2500, "announce the next maze's named fruit", guide);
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
  url.search = "?game=comecocos&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "fruit,wrong,rotate,turn,dots,tunnel,lanterns,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.nightClips = [];
            window.nightHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = nightHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                nightClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueNight());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldNight &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived maze word " + word);
                return nightHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                nightClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextNightOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chamber calls a different fruit");
              assert.ok(result.learned.includes(next));
              await page.getByText(next, { exact: true }).waitFor({ timeout: 4500 });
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
