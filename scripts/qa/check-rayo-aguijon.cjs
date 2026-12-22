const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native citadel mission did not clear");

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
  const state = () => realm().aguijon;
  function post(type, x, y) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
      pointerId: 14, pointerType: pointer, bubbles: true, buttons: +(type !== "pointerup"),
    }));
  }
  function tap(x, y) {
    post("pointerdown", x, y);
    post("pointerup", x, y);
  }
  function steer(x, y) { tap(x, Math.min(879, y)); }
  function key(key, code) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  const guide = () => scene.solve();
  const stock = () => state().charge;
  const acquire = () => until(() => state().armed, 420, "catch the called module",
    () => steer(state().cargoX, state().cargoY));
  const second = () => until(() => realm().phase === 1, 2130, "destroy both relays", guide);

  until(() => scene.encounter() && calls.length, 195, "hear the first module order");
  if (mode === "rotate") {
    post("pointerdown", 462, 736);
    post("pointermove", 539, 731);
    post("pointerup", 539, 731);
    until(() => state().x > 485 && state().y < 775, 100, "steer the plane toward the touch");
    const inFlight = state();
    window.continueAguijon = () => {
      if (quest.session() !== c || state().x !== inFlight.x || state().y !== inFlight.y ||
        state().time !== inFlight.time) throw Error("Rotation reset the flying plane");
      steer(580, 872);
      until(() => state().x > 560 && state().y > 856, 100, "reach the rear after rotation");
    };
  } else if (mode === "keyboard") {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    until(() => state().x < 145, 120, "holding the arrow moves the aircraft");
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", bubbles: true }));
    key(" ", "Space");
    if (!state().beam) throw Error("Space failed to switch guns");
    const prior = stock();
    key("x", "KeyX");
    if (stock() !== prior - 1) throw Error("X did not spend one plasma charge");
  } else if (mode === "parry") {
    steer(40, 817);
    until(() => state().bolts.some(b => Math.hypot(b.x - state().x, b.y - state().y) < 95), 600, "wait for a close attack");
    const oldStock = stock(), coins = c.extraCoins;
    tap(647, 929);
    if (stock() !== oldStock - 1 || state().bolts.length || state().parries < 1)
      throw Error("The right pad did not spend plasma, clear bolts and parry close fire");
    until(() => c.extraCoins > coins && effects.includes("#91ffff"), 125, "a close parry pays out and creates a blast");
    if (c.lives !== before.lives) throw Error("Plasma failed to protect the pilot");
  } else if (mode === "wrong") {
    until(() => calls.length >= 2, 305, "a wrong module repeats the same call",
      () => steer(state().decoyX, state().cargoY));
    if (calls[0] !== calls[1] || state().armed || stock() !== 1 ||
      !effects.includes("#ff775b") || (c.lives >= before.lives && !effects.includes("#72fcff")))
      throw Error("A wrong module did not deny the upgrade or show loss");
    acquire();
    if (stock() < 3 || state().beam) throw Error("The called module failed to arm wide shots and plasma");
  } else if (mode === "relays") {
    acquire();
    steer(120, 593);
    until(() => state().shots.some(s => !s.focused && s.y < 660), 140, "wait for a spread volley");
    tap(82, 930);
    if (!state().beam || state().shots.every(s => s.focused)) throw Error("A switch rewrote a flying spread projectile");
    steer(660, 590);
    until(() => state().shots.some(s => s.focused), 90, "confirm actual focused fire");
    const beforeHP = state().left + state().right;
    function aimRelay() {
      const t = state().time + .19;
      steer(227 + 86 * Math.sin(t * 1.02), 587);
    }
    until(() => state().blocked > 0, 340, "the relay deflects an actual beam", aimRelay);
    if (state().left + state().right !== beforeHP) throw Error("Beam depleted a wide relay");
    tap(82, 930);
    until(() => state().left + state().right < beforeHP, 560, "spread physically breaks the live relay", aimRelay);
    second();
  } else if (mode === "prism") {
    second();
    until(() => state().time > .10, 175, "let the prism phase open");
    acquire();
    if (!state().beam || state().heart !== 8) throw Error("The new module did not issue the beam");
    const beforeHP = state().heart;
    tap(82, 930);
    function aimPrism() {
      const t = state().time + .31;
      steer(360 + 131 * Math.sin(t * 1.27), 624);
    }
    until(() => state().blocked > 0, 380, "actual spread is reflected from the prism", aimPrism);
    if (state().heart !== beforeHP) throw Error("Spread damaged the beam slit");
    tap(82, 930);
    until(() => state().heart < beforeHP, 490, "the focused shot must find the moving open slit", aimPrism);
    until(() => realm().phase === 2, 1350, "destroy the prism", guide);
  } else if (mode === "heart") {
    until(() => realm().phase === 2 && state().time > .10, 3300, "reach the final phase", guide);
    until(() => state().armed && !state().left && !state().right, 2200, "strip both final plates with real spread fire", guide);
    if (state().beam || state().heart !== 12) throw Error("The spread loadout preempted the heart phase");
    function aimHeart() {
      const t = state().time + .39;
      steer(360 + 86 * Math.sin(t * 1.02), 780);
      if (state().bolts.some(b => Math.hypot(b.x - state().x, b.y - state().y) < 90)) tap(645, 925);
    }
    const rejected = state().blocked;
    until(() => state().blocked > rejected, 280, "spread hits, but cannot hurt, the exposed heart", aimHeart);
    if (state().heart !== 12) throw Error("An incorrect gun took health from the heart");
    key(" ", "Space");
    until(() => state().heart < 12, 480, "the player switches to beam and strikes the heart", aimHeart);
    until(() => c.over && c.endWin, 3100, "clear the open heart with sustained real projectiles", guide);
  } else if (mode === "retry") {
    until(() => c.over, 5100, "an idle ship loses to repeated hazards");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff775b")) throw Error("The barrage failed to send a losing result");
    window.oldAguijon = c;
  } else if (mode === "voice") {
    window.nextAguijonOrder = (count) => {
      until(() => calls.length >= count, 3100, "announce the next module", guide);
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
  url.search = "?game=rayo&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,keyboard,parry,wrong,relays,prism,heart,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.aguijonClips = [];
            window.aguijonHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = aguijonHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                aguijonClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          if (desktop) await page.click("#play");
          else await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) {
            assert.ok(["practice", "gentle"].includes(process.env.PACE));
            await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          }
          const result = await page.evaluate(pilot, { mode, pointer: desktop ? "mouse" : "touch" });
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueAguijon());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldAguijon &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return aguijonHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                aguijonClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextAguijonOrder(count), count);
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
