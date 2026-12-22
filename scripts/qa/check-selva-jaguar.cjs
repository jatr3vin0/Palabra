const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  canvas.setPointerCapture = () => {};
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = (won) => {
      if (won && !scene.realm().active)
        for (let i = 0; i < 12; i++) c.say("mil", () => {});
      finish(won);
    };
  }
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native canopy mission did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [];
  const gearOrders = new Map();
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => {
    calls.push(word);
    const realm = scene.realm();
    if (realm.jaguar?.word === word && !gearOrders.has(realm.phase)) {
      gearOrders.set(realm.phase, word);
      if (realm.phase === 0) window.jaguarFirstCue = performance.now();
    }
    if (mode !== "silent") say(word, ...args);
  };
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
  const state = () => realm().jaguar;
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
  function steer(x) { tap(x, 786); }
  function key(key, code, type) {
    window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  function press(element, point, id, type) {
    element.setPointerCapture = () => {};
    element.dispatchEvent(new PointerEvent(type, {
      clientX: point.x, clientY: point.y, pointerId: id,
      pointerType: "touch", buttons: +(type === "pointerdown"), bubbles: true, cancelable: true,
    }));
  }
  const button = name => [...document.querySelectorAll("#pal-thumbs button")].find(e => e.textContent === name);
  const clickPad = (name, state, id = 23) => {
    const element = button(name), r = element.getBoundingClientRect();
    press(element, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, id, state);
  };
  function jump() {
    if (pointer === "touch") {
      clickPad("Jump", "pointerdown");
      clickPad("Jump", "pointerup");
    } else {
      key("ArrowUp", "ArrowUp", "keydown");
      key("ArrowUp", "ArrowUp", "keyup");
    }
  }
  function duck(down) {
    const action = down ? "pointerdown" : "pointerup";
    if (pointer === "touch") clickPad("Duck", action);
    else key("ArrowDown", "ArrowDown", down ? "keydown" : "keyup");
  }
  const guide = () => scene.solve();
  const collect = () => {
    const target = state().supplyX;
    steer(target);
    if (state().supplyY < 735) {
      until(() => Math.abs(state().x - target) < 13, 125, "run to the raised pack");
      until(() => state().orderReady, 315, "supply opens if the recording is unavailable");
      jump();
    }
    until(() => state().geared, 470, "collect the requested supply through contact");
  };
  const enterPhase = phase => {
    until(() => realm().phase === phase && state().time > .08, 2700, "reach the next actual phase", guide);
  };
  const walk = x => {
    steer(x);
    until(() => Math.abs(state().x - x) < 10, 150, "walk to " + x);
  };

  until(() => scene.encounter() && calls.length, 195, "hear the first harness order");
  if (mode === "rotate" || mode === "multitouch") {
    if (pointer === "touch") {
      const stick = document.querySelector("#pal-stick"), r = stick.getBoundingClientRect();
      if (r.width < 60) throw Error("The joystick is hidden or too small");
      const point = { x: r.x + .94 * r.width, y: r.y + .5 * r.height };
      press(stick, point, 1, "pointerdown");
      until(() => state().x > 196, 90, "the joystick must run right");
      jump();
      until(() => state().x > 220 && state().y < 788, 110, "a different finger jumps while still moving");
      press(stick, point, 1, "pointerup");
      const saved = state();
      if (mode === "rotate") window.continueJaguar = () => {
        if (quest.session() !== c || state().x !== saved.x || state().y !== saved.y || state().time !== saved.time)
          throw Error("Rotation reset the runner");
        const after = document.querySelector("#pal-stick").getBoundingClientRect();
        if (after.width < 60) throw Error("The other orientation lost the joystick");
      };
    }
  } else if (mode === "silent") {
    if (state().heard || state().orderReady) throw Error("The new spoken order should start with a brief listen window");
    until(() => state().orderReady, 350, "the missing recording must leave a playable visual order");
    if (state().heard || state().time < 1.5) throw Error("The visual fallback did not wait for the listen window");
    collect();
    if (!state().geared || c.lives !== before.lives) throw Error("A missing recording prevented an ordinary pickup");
  } else if (mode === "wrong") {
    const target = state().decoyX;
    steer(target);
    if (state().decoyY < 735) {
      until(() => Math.abs(state().x - target) < 13, 140, "reach the wrong raised pack");
      until(() => state().orderReady, 315, "allow the word to start");
      jump();
    }
    until(() => calls.length >= 2, 380, "the wrong pack repeats the same call");
    if (calls[0] !== calls[1] || state().faults !== 1 || state().geared || !effects.includes("#ff755b") ||
      c.lives !== before.lives - 1) throw Error("Wrong cargo granted gear or escaped damage");
    collect();
  } else if (mode === "ravine") {
    collect();
    until(() => state().grounded && state().x < 266, 200, "land at the launch bank");
    walk(235);
    steer(512);
    jump();
    until(() => state().crossed, 235, "jump in flight and land across the real ravine");
    if (state().jumps < 1 || state().fallCount) throw Error("Crossing did not use the harness jump");
    until(() => realm().phase === 1, 640, "shoot the far trap after landing");
  } else if (mode === "fall") {
    collect();
    steer(346);
    until(() => state().fallCount > 0, 420, "walking into the ravine drops the runner");
    if (!state().geared || state().crossed || !effects.includes("#ff755b") || state().x > 255)
      throw Error("The fall did not preserve the gear and recover on the bank");
  } else if (mode === "cloak") {
    enterPhase(1);
    collect();
    walk(360);
    const life = c.lives;
    duck(true);
    until(() => state().cloaked && state().ducking, 625, "duck at the center during the red scanner sweep");
    until(() => state().window > 3.63, 130, "hold duck until the scanner has actually passed");
    duck(false);
    if (c.lives !== life || !calls.includes("¡Agáchate!")) throw Error("The scanner failed to warn or hurt a crouched player");
    walk(238);
    until(() => state().left === 0, 350, "break the left station with a real bullet");
    steer(499);
    until(() => realm().phase === 2, 455, "break the right station with a real bullet");
  } else if (mode === "heart") {
    enterPhase(2);
    collect();
    walk(194);
    until(() => state().left === 0, 410, "break the first lock with horizontal shots");
    walk(520);
    until(() => state().right === 0, 410, "break the second lock with horizontal shots");
    const armor = state().heart;
    walk(358);
    for (let i = 0; i < 30; i++) tick();
    if (state().heart !== armor) throw Error("Shots from the floor damage the elevated heart");
    // Face the heart after the approach from the right, then use a real jump to reach the ledge.
    steer(405);
    jump();
    until(() => state().grounded && state().y < 690, 205, "climb onto the final shooting ledge");
    until(() => state().heart < armor, 500, "hit the open heart with elevated fire");
    until(() => c.over && c.endWin, 1550, "clear the final boss by continuing the physical fight", guide);
  } else if (mode === "retry") {
    until(() => c.over, 8800, "idle under the incoming attacks to lose the encounter");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff755b")) throw Error("The encounter failed to send a losing result");
    window.oldJaguar = c;
  } else if ((mode === "voice" || mode === "backlog")) {
    window.jaguarVoiceState = () => ({ calls, state: state(), phase: realm().phase,
      win: c.endWin, over: c.over, same: quest.session() === c });
    window.nextJaguarOrder = (count) => {
      until(() => gearOrders.has(count - 1), 3200, "announce the next gear", guide);
      return gearOrders.get(count - 1);
    };
    window.nextJaguarWarning = () => {
      until(() => calls.includes("¡Agáchate!"), 1200, "warn with the archived crouch cue before the sweep", guide);
      if (state().window >= 3.08) throw Error("The warning began after the scanner fired");
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned, firstOrder: gearOrders.get(0) };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=selva&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,multitouch,wrong,ravine,fall,cloak,heart,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if ((mode === "voice" || mode === "backlog")) await page.addInitScript(() => {
            window.jaguarClips = [];
            window.jaguarHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = jaguarHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                const samples = this.buffer.getChannelData(0);
                let peak = 0, energy = 0;
                for (const sample of samples) {
                  peak = Math.max(peak, Math.abs(sample));
                  energy += sample * sample;
                }
                jaguarClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
                  until: from + this.buffer.duration / this.playbackRate.value,
                  peak, rms: Math.sqrt(energy / samples.length) });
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
          assert.ok(result.calls.every((word) => word === "¡Agáchate!" || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueJaguar());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldJaguar &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if ((mode === "voice" || mode === "backlog")) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return jaguarHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  jaguarClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: jaguarClips, scene: jaguarVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: jaguarFirstCue, heard: jaguarVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextJaguarOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
              if (count === 2) {
                await page.evaluate(() => nextJaguarWarning());
                last = await recording("¡Agáchate!", last.until - .025);
                assert.ok(last.rms >= 0.04 && last.peak < 0.95,
                  "The duck warning should be audible without clipping: " + JSON.stringify(last));
                result.warningRecording = "¡Agáchate!";
                result.warningRms = Number(last.rms.toFixed(3));
              }
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = jaguarHash(await (await fetch(library.url(file))).arrayBuffer());
                return jaguarClips.some(clip => clip.hash === hash && clip.from > first);
              }, first.from);
              assert.equal(scoreAfterStart, false, "a native score clip leaked after the guardian's first order");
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
