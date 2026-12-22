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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native air-and-ground mission did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [];
  const gearOrders = new Map();
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => {
    calls.push(word);
    const realm = scene.realm();
    if (realm.observatory?.word === word && !gearOrders.has(realm.phase)) {
      gearOrders.set(realm.phase, word);
      if (realm.phase === 0) window.observatoryFirstCue = performance.now();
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
  const state = () => realm().observatory;
  function post(type, x, y) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
      pointerId: 14, pointerType: pointer, bubbles: true, buttons: +(type !== "pointerup"),
    }));
  }
  let steering = false;
  function steer(x, y) {
    post(steering ? "pointermove" : "pointerdown", x, y);
    steering = true;
  }
  function lift() {
    if (steering) post("pointerup", state().x, state().y);
    steering = false;
  }
  function key(key, code) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  function press(element, point, id, type) {
    element.setPointerCapture = () => {};
    element.dispatchEvent(new PointerEvent(type, {
      clientX: point.x, clientY: point.y, pointerId: id,
      pointerType: "touch", buttons: +(type === "pointerdown"), bubbles: true, cancelable: true,
    }));
  }
  function bomb() {
    if (pointer === "mouse") { key(" ", "Space"); return; }
    const element = document.querySelector("#pal-thumbs button");
    const r = element.getBoundingClientRect();
    const point = { x: r.x + r.width * .5, y: r.y + r.height * .5 };
    if (r.width < 45 || document.elementFromPoint(point.x, point.y) !== element)
      throw Error("The real bomb control is hidden or obstructed");
    press(element, point, 23, "pointerdown");
    press(element, point, 23, "pointerup");
  }
  const guide = () => scene.solve();
  function enterPhase(phase) {
    lift();
    until(() => realm().phase === phase && state().time > .08, 2800, "reach the next encounter", guide);
  }
  function receiver(wrong = false) {
    const result = () => wrong ? state().faults : state().armed;
    until(result, 440, "put a physical bomb over the named ground installation", () => {
      const r = state();
      const x = wrong ? r.decoyX : r.targetX;
      steer(x - r.drift, r.targetY + 185);
      if (r.orderReady && Math.hypot(x - r.sightX, r.targetY - r.sightY) < 26) bomb();
    });
  }

  until(() => scene.encounter() && firstOrderReady(), 195, "hear the first target order");
  function firstOrderReady() { return gearOrders.has(0); }
  if (mode === "rotate" || mode === "flight") {
    steer(496, 851);
    steer(572, 921);
    until(() => state().x > 549 && state().y > 911, 125, "move through the rear of the playfield");
    const saved = state();
    steering = false;
    if (mode === "rotate") window.continueObservatory = () => {
      if (quest.session() !== c || state().x !== saved.x || state().y !== saved.y || state().time !== saved.time)
        throw Error("Rotation reset the airborne pilot");
      steer(450, 761);
      until(() => state().x < 469 && state().y < 791, 125, "steer after rotating");
    };
  } else if (mode === "twoFingers") {
    const stick = document.querySelector("#pal-stick"), r = stick.getBoundingClientRect();
    if (r.width < 60) throw Error("The real joystick must be visible");
    const at = { x: r.x + .93 * r.width, y: r.y + .5 * r.height };
    press(stick, at, 1, "pointerdown");
    until(() => state().x > 401, 110, "steer using the first finger");
    const start = state();
    bomb();
    until(() => state().x > start.x + 45 && state().drops > start.drops, 125, "bomb using a second finger while the plane still moves");
    press(stick, at, 1, "pointerup");
    for (let i = 0; i < 19; i++) tick();
    const x = state().x;
    for (let i = 0; i < 16; i++) tick();
    if (Math.abs(x - state().x) > 2) throw Error("Steering stuck when the first finger released");
  } else if (mode === "wrong") {
    receiver(true);
    until(() => calls.length >= 2, 110, "repeat the missed Spanish order");
    if (calls[0] !== calls[1] || state().faults !== 1 || state().armed || !effects.includes("#ff795d") ||
      c.lives !== before.lives - 1) throw Error("The wrong ground hit did not cost one life and repeat the call");
    receiver();
  } else if (mode === "mirrors") {
    until(() => state().blocked > 0, 280, "actual air shots must bounce off the first mirror before the ground order", () => {
      steer(state().mirrorLeftX, 653);
    });
    if (state().mirrorLeft !== 5 || state().mirrorRight !== 5) throw Error("Gunfire bypassed the named bombing order");
    receiver();
    until(() => state().mirrorLeft === 0, 780, "take out the left aircraft with forward shots",
      () => steer(state().mirrorLeftX, 615));
    until(() => realm().phase === 1, 950, "shoot down the other aerial mirror", () => steer(state().mirrorRightX, 615));
  } else if (mode === "channel" || mode === "wall") {
    enterPhase(1);
    receiver();
    until(() => state().crossing > .07, 115, "the named installation must open a moving channel");
    if (Math.abs(state().drift) < 4 && Math.abs(state().gap - 360) < 5)
      throw Error("The floodgate had no current or offset opening");
    if (mode === "wall") {
      const lives = c.lives, tests = state().wallTests;
      steer(42, 805);
      until(() => state().wallTests > tests, 310, "fly outside the channel and collide with its wall");
      if (realm().phase !== 1 || !state().armed || !effects.includes("#ff795d") ||
        (c.lives === lives && !effects.includes("#72fcff"))) throw Error("The missed gap did not charge a flight penalty");
    }
    until(() => realm().phase === 2, 670, "fly the same plane through the moving channel",
      () => steer(state().gap, 779));
  } else if (mode === "iris") {
    enterPhase(2);
    receiver();
    const prevented = state().blocked;
    until(() => state().blocked > prevented, 380, "air fire finds the shielded eye", () => steer(state().irisX, 750));
    if (state().heart !== 13) throw Error("Air fire hurt the eye before the ground locks broke");
    const locks = (left) => () => {
      const r = state();
      const x = left ? r.lockLeftX : r.lockRightX, y = left ? r.lockLeftY : r.lockRightY;
      steer(x - r.drift, y + 185);
      const time = (r.time + (left ? 0 : 1.18) + .26) % 3.24;
      if (time < 1.9 && Math.hypot(r.sightX - x, r.sightY - y) < 28) bomb();
    };
    until(() => !state().lockLeft, 815, "physically bomb the left cover", locks(true));
    until(() => !state().lockRight, 870, "physically bomb the right cover", locks(false));
    if (state().groundHits !== 4) throw Error("The eye opened without four ground hits");
    until(() => state().heart < 13, 810, "shoot the exposed eye only with actual air projectiles",
      () => steer(state().irisX, 637));
    lift();
    until(() => c.over && c.endWin, 2200, "finish the aerial iris", guide);
  } else if (mode === "silent") {
    if (state().heard || state().orderReady) throw Error("The cue has no listen window");
    until(() => state().orderReady, 355, "a missing audio clip leaves the visible receiver playable");
    if (state().heard || state().time < 1.4) throw Error("The visible fallback started too early");
    receiver();
  } else if (mode === "retry") {
    steer(162, 783);
    until(() => c.over, 7250, "repeated incoming fire defeats an idle pilot");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff795d")) throw Error("Incoming fire failed to end a losing run");
    window.oldObservatory = c;
  } else if ((mode === "voice" || mode === "backlog")) {
    window.observatoryVoiceState = () => ({ calls, state: state(), phase: realm().phase,
      win: c.endWin, over: c.over, same: quest.session() === c });
    window.nextObservatoryOrder = (count) => {
      until(() => gearOrders.has(count - 1), 3200, "announce the next gear", guide);
      return gearOrders.get(count - 1);
    };
    window.nextObservatoryWarning = () => {
      until(() => calls.includes("Entre"), 1200, "warn with the archived gate cue before the wall arrives", guide);
      if (state().crossing >= 1.18) throw Error("The warning began after the wall arrived");
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  if (mode === "flight") {
    const x = Math.round(state().x * canvas.width / 720);
    const y = Math.round((state().y - 10) * canvas.height / 1000);
    const pixels = engine.g.getImageData(x - 5, y - 5, 11, 11).data;
    if (!pixels.some((r, i) => i % 4 === 0 && r > 188 && pixels[i + 1] > 223 && pixels[i + 2] > 206))
      throw Error("The rear cockpit is hidden behind a canvas overlay");
  }
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned, firstOrder: gearOrders.get(0) };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=zona&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,flight,twoFingers,wrong,mirrors,channel,wall,iris,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if ((mode === "voice" || mode === "backlog")) await page.addInitScript(() => {
            window.observatoryClips = [];
            window.observatoryHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = observatoryHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                observatoryClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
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
          assert.ok(result.calls.every((word) => word === "Entre" || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueObservatory());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldObservatory &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if ((mode === "voice" || mode === "backlog")) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return observatoryHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  observatoryClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: observatoryClips, scene: observatoryVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: observatoryFirstCue, heard: observatoryVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextObservatoryOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
              if (count === 2) {
                await page.evaluate(() => nextObservatoryWarning());
                last = await recording("Entre", last.until - .025);
                result.warningRecording = "Entre";
              }
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = observatoryHash(await (await fetch(library.url(file))).arrayBuffer());
                return observatoryClips.some(clip => clip.hash === hash && clip.from > first);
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
