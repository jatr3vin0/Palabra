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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native stepping stones did not clear");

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
  const heights = [[852, 711, 566], [852, 746, 609, 487], [852, 736, 616, 483]];
  function post(type, x, y = 755) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
      pointerId: 14, pointerType: "touch", bubbles: true, buttons: +(type !== "pointerup"),
    }));
  }
  function spot(phase, row, lane, time) {
    if (row === 3) return 360 + (phase === 2 ? 113 : 72) * Math.sin(time * (phase === 2 ? 1.52 : 1.03));
    return (lane ? 518 : 202) + (37 + phase * 13 + row * 9) *
      Math.sin(time * (lane ? 1.32 : -1.19) + row * 1.65 + lane);
  }
  function guide() { scene.solve(); }
  function hold(x = 360) {
    post("pointerdown", x);
    until(() => realm().toadCharge, 135, "hold actually builds jump power", () => post("pointerdown", x));
  }
  function launch(lane, adjust = 0) {
    const { phase, toadRow: row } = realm();
    hold();
    const height = heights[phase][row] - heights[phase][row + 1] + adjust;
    until(() => realm().toadPower >= height, 170, "charge reaches the measured gap");
    const r = realm();
    const x = spot(phase, row + 1, lane, r.toadTime + .69) - r.toadWind;
    post("pointermove", x);
    post("pointerup", x);
    if (!realm().toadFlight) throw Error("The player did not launch");
  }
  function landed(row) {
    until(() => !realm().toadFlight && realm().toadRow === row, 140, "actual landing on row " + row);
  }
  function short() {
    hold();
    post("pointerup", 360);
    const start = effects.length;
    until(() => effects.slice(start).includes("#74e0ff"), 120, "an underpowered jump splashes");
  }
  function reachAnchor() {
    until(() => realm().phase === 2 && realm().toadAnchor === 2, 5800,
      "reach the last room's named checkpoint", guide);
  }
  until(() => scene.encounter() && calls.length, 195, "hear the first named stone");
  if (mode === "short") {
    short();
    if (realm().life !== 2 || realm().toadAnchor) throw Error("A short jump damaged the Toad");
  } else if (mode === "wrong") {
    launch(0);
    landed(1);
    const word = calls[0];
    launch(1 - realm().toadPad);
    until(() => effects.includes("#74e0ff"), 160, "wrong named stone splashes");
    until(() => calls.length >= 2, 26, "replay the same stone name");
    if (calls[1] !== word || realm().life !== 2 || realm().toadAnchor)
      throw Error("Wrong named stone paid damage or saved the run");
  } else if (mode === "flight" || mode === "rotate") {
    const start = realm().toadX;
    launch(0);
    const takeoff = realm();
    for (let i = 0; i < 17; i++) tick();
    const gliding = realm();
    const u = gliding.toadFlight;
    const expected = start + (takeoff.toadAim - start) * u + takeoff.toadWind * u * u;
    if (u <= .11 || u >= 1 || Math.abs(gliding.toadX - expected) > 1.6)
      throw Error("Flight did not follow the advertised gust curve");
    if (mode === "rotate") {
      window.continueToad = () => {
        if (quest.session() !== c || realm().toadFlight !== gliding.toadFlight)
          throw Error("Viewport rotation dropped the in-flight player");
        landed(1);
      };
    } else landed(1);
  } else if (mode === "keyboard") {
    for (let i = 0; i < 45; i++) tick();
    function key(k, code) {
      for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true }));
    }
    for (let i = 0; i < 4; i++) key("ArrowUp", "ArrowUp");
    for (let i = 0; i < 4; i++) key("ArrowLeft", "ArrowLeft");
    key(" ", "Space");
    if (!realm().toadFlight) throw Error("Space did not launch the charged jump");
    landed(1);
  } else if (mode === "pause") {
    hold();
    until(() => realm().toadPower > 115, 90, "hold the launch while preparing to pause");
    window.dispatchEvent(new Event("palabra:pause"));
    post("pointerup", 360);
    if (realm().toadCharge || realm().toadFlight) throw Error("Release after pause launched a ghost jump");
    launch(0);
    landed(1);
  } else if (mode === "anchor") {
    reachAnchor();
    const word = realm().toadWord;
    short();
    for (let i = 0; i < 72; i++) tick();
    if (realm().toadRow !== 2 || realm().toadWord !== word || realm().toadAnchor !== 2)
      throw Error("A physical fall erased the named checkpoint");
    until(() => realm().life === 2, 760, "complete the throat jump after recovering", guide);
  } else if (mode === "mouth") {
    reachAnchor();
    const target = Math.floor(realm().toadTime / 3.5) * 3.5 + 1.69;
    const departure = target < realm().toadTime + .32 ? target + 3.5 : target;
    until(() => realm().toadTime >= departure, 570, "wait to enter while the throat is closing");
    const beforeBurst = effects.length;
    launch(0);
    until(() => effects.slice(beforeBurst).includes("#74e0ff"), 135, "the closed throat kills an aligned jump");
    if (realm().life !== 3 || realm().toadAnchor !== 2)
      throw Error("The throat opened on red or erased the checkpoint");
  } else if (mode === "knockout") {
    for (let i = 0; i < 7 && !c.over; i++) short();
    if (c.endWin || !c.over || c.lives !== 0) throw Error("A series of splashes failed to end the encounter");
  } else if (mode === "voice") {
    window.nextStoneOrder = () => {
      until(() => realm().life === 1, 1200, "reach the first named stone", guide);
      until(() => calls.length >= 2, 24, "announce the next named stone");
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
  url.search = "?game=piedras&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "short,wrong,flight,rotate,keyboard,pause,anchor,mouth,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.toadClips = [];
            window.toadHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = toadHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                toadClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueToad());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldStones = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldStones &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived stone word " + word);
                return toadHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                toadClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextStoneOrder());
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
