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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native quarry terraces did not clear");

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
  function drag(from, to) {
    post("pointerdown", from.x, from.y);
    if (to) post("pointermove", to.x, to.y);
    post("pointerup", to?.x ?? from.x, to?.y ?? from.y);
  }
  function guide() {
    const p = scene.solve();
    if (p) drag(p, p.to);
  }
  function aimDirect(which, clasp = false) {
    const r = realm(), duration = .64, at = r.slingTime + duration;
    const x = clasp ? 245 + 52 * Math.sin(at * 1.62) :
      (which ? 521 : 199) + (43 + r.phase * 10) *
      Math.sin(at * (which ? 1.53 : -1.33) + r.phase * .97 + which * .62);
    const y = clasp ? 571 : (which ? 589 : 633) - 9 * r.phase;
    const vx = (x - r.slingX - (clasp ? 59 : 0) * duration ** 2 / 2) / duration;
    const vy = (y - 826 - 525 * duration ** 2 / 2) / duration;
    return { x: r.slingX - vx / 6.9, y: 826 - vy / 6.9 };
  }
  function shoot(which, clasp = false) {
    drag({ x: realm().slingX, y: 826 }, aimDirect(which, clasp));
    if (!realm().slingBall) throw Error("Releasing the sling did not launch a stone");
  }

  until(() => scene.encounter() && calls.length, 195, "hear the named plate");
  if (mode === "pull" || mode === "rotate") {
    const r = realm(), p = aimDirect(r.slingNamed);
    post("pointerdown", r.slingX, 826);
    post("pointermove", p.x, p.y);
    if (realm().slingBall || realm().slingStock !== r.slingStock)
      throw Error("A held sling spent its stone before release");
    post("pointerup", p.x, p.y);
    if (!realm().slingBall || realm().slingStock !== r.slingStock - 1 || realm().life !== r.life)
      throw Error("Release did not start one airborne stone");
    const finish = () => until(() => realm().life === r.life - 1, 135, "moving plate takes the physical hit");
    if (mode === "rotate") {
      for (let i = 0; i < 9; i++) tick();
      const airborne = realm();
      window.continueSling = () => {
        if (quest.session() !== c || realm().slingBallX !== airborne.slingBallX ||
          realm().slingBallY !== airborne.slingBallY || !realm().slingBall)
          throw Error("Rotation disturbed the shot");
        finish();
      };
    } else finish();
  } else if (mode === "wrong") {
    const first = calls[0], life = realm().life;
    shoot(1 - realm().slingNamed);
    until(() => effects.includes("#ff8358"), 140, "the wrong plate visibly breaks the attempt");
    until(() => calls.length >= 2, 90, "repeat its Spanish order");
    if (calls[1] !== first || realm().life !== life ||
      (c.lives >= before.lives && !effects.includes("#72fcff")))
      throw Error("Wrong plate did not spend protection and repeat the same order");
  } else if (mode === "keyboard" || mode === "pause") {
    const x = realm().slingX, stock = realm().slingStock;
    if (mode === "pause") {
      post("pointerdown", x, 826);
      post("pointermove", x, 930);
      window.dispatchEvent(new Event("palabra:pause"));
      post("pointerup", x, 930);
      if (realm().slingBall || realm().slingStock !== stock) throw Error("Pause let a suspended pull fire");
    } else {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: " ", code: "Space", bubbles: true }));
      if (!realm().slingBall || realm().slingStock !== stock - 1) throw Error("Space did not fire a stone");
    }
  } else if (mode === "hinge") {
    until(() => realm().phase === 1 && realm().slingLoaded && !realm().slingBall, 3000, "open the second hinge", guide);
    if (realm().life !== 2) throw Error("Opening the hinge counted as a core hit");
    until(() => realm().life === 1, 850, "the follow-up reaches the exposed core", guide);
  } else if (mode === "bank") {
    until(() => realm().phase === 2 && realm().slingLoaded && !realm().slingBall, 4400, "charge the last named plate", guide);
    for (let i = 0; i < 23; i++) tick();
    const start = effects.length;
    shoot(0, true);
    until(() => effects.slice(start).includes("#ffcf91"), 150, "the protected clasp deflects a direct hit");
    if (realm().slingClasps || realm().slingBank) throw Error("A direct shot broke the clasp");
    until(() => realm().slingClasps === 2, 2300, "bank through both clasps", guide);
    until(() => realm().life === 0, 1500, "bank through the open crown", guide);
    if (!realm().slingBank || !realm().slingGate) throw Error("A closed crown accepted the winning shot");
  } else if (mode === "voice") {
    window.nextSlingOrder = () => {
      until(() => calls.length >= 2, 1700, "announce the next named plate", guide);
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
  url.search = "?game=honda&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "pull,wrong,rotate,keyboard,pause,hinge,bank,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.slingClips = [];
            window.slingHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = slingHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                slingClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueSling());
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived sling word " + word);
                return slingHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                slingClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextSlingOrder());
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
