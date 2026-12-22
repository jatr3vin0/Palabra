const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const realm = () => scene.realm(), state = () => realm().bellOwl;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture = () => {};
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function guide() {
    const p = scene.solve();
    if (!p) return;
    scene.down(p);
    if (p.to) scene.move(p.to);
    scene.up(p.to || p);
  }
  const calls = [], effects = [], orders = new Map();
  function until(test, max, reason, drive) {
    for (let f = 0; f < max && !test() && !c.over; f++) {
      if (drive && f % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ lives: c.lives, calls, state: state() }));
  }
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = (won) => {
      if (won && !realm().active) for (let i = 0; i < 12; i++) c.say("mil", () => {});
      finish(won);
    };
  }
  until(() => realm().active, 14700, "complete the native belfry campaign", guide);
  if (c.progress !== c.goal) throw Error("The finale opened below full native Spanish credit");
  const learned = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...rest) => {
    calls.push(word);
    if (state()?.word === word && !orders.has(realm().phase)) {
      orders.set(realm().phase, word);
      if (realm().phase === 0) window.owlFirstCue = performance.now();
    }
    if (mode !== "silent") say(word, ...rest);
  };
  c.fx.burst = (x, y, ink, n) => { effects.push(ink); burst(x, y, ink, n); };
  function post(type, x, y, pointerId = 11) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x / 720 * box.width, clientY: box.y + y / 1000 * box.height,
      pointerType: pointer, pointerId, bubbles: true, buttons: +(type === "pointerdown" || type === "pointermove"),
    }));
  }
  function tap(x, y) { post("pointerdown", x, y); post("pointerup", x, y); }
  function key(type, key, code) { window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true })); }
  function enter(phase) {
    until(() => realm().phase === phase && state().time > .1, 6400, "reach Owl phase " + phase, guide);
  }
  function ready() { until(() => state().orderReady, 410, "wait for the audible or written flight order"); }
  until(() => scene.encounter() && orders.has(0), 300, "start the first belfry order");

  if (mode === "colorVoice") {
    tap(82, 936);
    until(() => calls.includes("Azul") || calls.includes("Rosa"), 240, "queue the called pilot after the Spanish word");
    window.owlVoiceState = () => ({ calls, state: state(), phase: realm().phase });
  } else if (mode === "rotate" || mode === "two" || mode === "keyboard") {
    const start = state();
    if (mode === "keyboard") {
      key("keydown", "ArrowDown", "ArrowDown");
      until(() => state().pilots[0].y > 840, 180, "fly to the rear with the keyboard");
      key("keyup", "ArrowDown", "ArrowDown");
    } else if (mode === "two") {
      tap(80, 935);
      post("pointerdown", 101, 600, 31);
      post("pointerdown", 625, 700, 32);
      until(() => state().pilots[0].x < 140 && state().pilots[1].x > 590, 145, "steer both pilots");
      post("pointermove", 534, 824, 31);
      post("pointermove", 182, 552, 32);
      post("pointerup", 534, 824, 31);
      until(() => state().pilots[0].x > 500 && state().pilots[1].x < 218, 220, "both touch contacts keep their positions after crossing");
      const pink = state().pilots[1];
      if (pink.ty > 582 || state().pilots[0].ty < 795) throw Error("Crossed touches swapped pilot ownership");
      post("pointercancel", 182, 552, 32);
    } else {
      post("pointerdown", 537, 850);
      until(() => state().pilots[0].x > 501 && state().pilots[0].y > 831, 195, "drag to the far back of the board");
      const saved = state();
      window.continueOwl = () => {
        const moved = state();
        if (q.session() !== c || moved.pilots[0].x !== saved.pilots[0].x || moved.time !== saved.time ||
            moved.shield !== saved.shield) throw Error("Rotation reset the live flying session");
        post("pointermove", 148, 745);
        until(() => state().pilots[0].x < 220, 195, "resume the same drag in landscape");
        post("pointerup", 148, 745);
      };
    }
    if (state().launched < start.launched) throw Error("Steering reset the fire cadence");
  } else if (mode === "juggle") {
    until(() => state().bellLive, 370, "fly beneath the cloud and reveal a physical falling bell", guide);
    ready();
    until(() => state().flips > 0 && state().vy < 0 && state().matching, 350, "reverse the bell and rotate to the named picture", guide);
    if (state().caught || !state().launched) throw Error("Juggling scored before somebody flew into the bell");
    until(() => state().caught > 0, 680, "catch the named bell while it physically falls", guide);
    if (!effects.includes("#ffe3a8") || state().shield < 1) throw Error("No visual reward or shield on the catch");
    enter(1);
  } else if (mode === "decoy") {
    until(() => state().cloud && state().decoyX > 0, 180, "allow the Owl to seed a false cloud");
    tap(state().decoyX, 700);
    until(() => state().sprung > 0, 240, "shoot the false cloud and release its physical sparks");
    if (state().caught || !state().cloud || state().threats.length < 3)
      throw Error("A false cloud granted a bell instead of counterattacking");
    until(() => state().caught > 0, 1040, "recover the live named bell", guide);
  } else if (mode === "wrong") {
    tap(82, 936);
    until(() => state().bellLive, 400, "reveal a paired bell", guide);
    ready();
    const beginning = state(), receiver = beginning.owner, miss = 1 - receiver;
    post("pointerdown", receiver ? 575 : 142, 809, 32);
    post("pointerdown", miss ? 575 : 142, 794, 33);
    until(() => c.lives < before.lives, 490, "fly the wrong pilot into the actual falling bell", () => {
      const { bell } = state(), clear = bell.x < 360 ? 634 : 94;
      post("pointermove", clear, 818, 32);
      post("pointermove", bell.x, Math.max(451, bell.y + 39), 33);
    });
    post("pointerup", 346, 812, 32);
    post("pointerup", 379, 806, 33);
    if (state().word !== beginning.word || state().caught || c.lives !== before.lives - 1 ||
        !effects.includes("#ff8f92")) throw Error("Wrong receiver changed the word or the recorded physical penalty");
    until(() => state().caught > 0, 1300, "return the same bell to the called pilot", guide);
    if (calls.filter(word => word === beginning.word).length < 2) throw Error("The same word was not called again");
  } else if (mode === "relay" || mode === "pinkVoice") {
    tap(80, 935);
    until(() => state().bellLive, 370, "reveal the bell in a paired flight", guide);
    ready();
    const old = state();
    const who = 1 - old.owner;
    const x = Math.max(362, old.bell.x + (who ? 0 : -72));
    post("pointerdown", who ? 563 : 164, 804, 32);
    post("pointermove", x, 804, 32);
    until(() => Math.abs(state().pilots[who].x - state().bell.x) < 92, 180, "line up the receiving pilot", () => {
      post("pointermove", state().bell.x, 804, 32);
    });
    post("pointerup", x, 804, 32);
    until(() => state().relayed > 0, 250, "pass a live bell and announce the receiving pilot", () => tap(who ? 617 : 247, 936));
    if (state().owner !== who || state().ownerReady || state().caught) throw Error("Relay skipped the called receiver's protected window");
    const color = who ? "Rosa" : "Azul";
    until(() => calls.includes(color) && state().ownerReady, 350, "give the called pilot time to catch");
    if (mode === "pinkVoice") window.owlVoiceState = () => ({ calls, state: state(), phase: realm().phase });
    else {
      until(() => state().caught > 0, 870, "complete a caught relay", guide);
      if (state().landings !== 1) throw Error("The named receiver should collect the relay once");
    }
  } else if (mode === "bomb") {
    enter(1);
    until(() => state().charge === 2, 840, "catch a bell to arm the two ground bombs", guide);
    const initial = state();
    let target = initial.baffles[0];
    post("pointerdown", target.x, target.y + 232);
    until(() => {
      const s = state(), p = s.pilots[0], a = s.baffles[0];
      return Math.hypot(p.x - a.x, p.y - a.y - 232) < 44;
    }, 200, "line up the actual bomb sight", () => {
      target = state().baffles[0];
      post("pointermove", target.x, target.y + 232);
    });
    post("pointerup", target.x, target.y + 232);
    tap(454, 936);
    if (state().floor[0] !== 1 || state().charge !== 1 || state().timer <= 0) throw Error("The baffle exploded before the bomb arrived");
    until(() => state().floor[0] === 0, 130, "wait for the actual downward bomb impact");
    if (state().floor[1] !== 1 || state().dropped !== 1) throw Error("One bomb cleared both widely separated baffles");
    enter(2);
  } else if (mode === "stun") {
    enter(2);
    const initial = state();
    until(() => state().stun > 0, 850, "catch the named wing bell to stun the owl", guide);
    if (state().wing[0] !== initial.wing[0] || state().wing[1] !== initial.wing[1])
      throw Error("A catch directly reduced wing strength instead of opening an air-fire window");
    until(() => state().ringing, 4200, "hit each moving wing before the extraction bell drops", guide);
    if (c.over || state().wing.some(Boolean)) throw Error("Destroying the wings skipped the final physical catch");
    until(() => c.over && c.endWin, 1500, "catch the extraction bell", guide);
  } else if (mode === "silent") {
    if (state().orderReady || state().heard || state().shown) throw Error("No listening window before the fallback");
    ready();
    if (!state().shown || state().heard || state().time < 1.45) throw Error("Missing recording did not show a written flight order");
    until(() => state().caught > 0, 980, "catch the correct bell even without audio", guide);
  } else if (mode === "retry") {
    until(() => c.over, 14500, "allow the owl to win against a stationary pilot");
    if (c.endWin || c.lives || !effects.includes("#ff8f92")) throw Error("Failure feedback or live retry unavailable");
    window.oldOwl = c;
  } else if (mode === "voice" || mode === "backlog") {
    window.owlVoiceState = () => ({ calls, state: state(), phase: realm().phase });
    window.nextOwlOrder = (phase) => {
      until(() => orders.has(phase - 1), 6400, "announce the next air order", guide);
      return orders.get(phase - 1);
    };
  }
  const {g} = q.engine;
  g.setTransform(q.engine.scale * q.engine.dpr, 0, 0, q.engine.scale * q.engine.dpr, 0, 0);
  scene.draw(g); c.fx.draw(g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned, firstOrder: orders.get(0) };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=campanas&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,two,keyboard,juggle,decoy,wrong,relay,bomb,stun,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          const verifyVoice = ["voice", "backlog", "colorVoice", "pinkVoice"].includes(mode);
          if (verifyVoice) await page.addInitScript(() => {
            window.owlClips = [];
            window.owlHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = owlHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                owlClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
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
          assert.ok(result.calls.every((word) => ["Rojo", "Rosa", "Azul"].includes(word) || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueOwl());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldOwl &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (verifyVoice) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return owlHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  owlClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: owlClips, scene: owlVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: owlFirstCue, heard: owlVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            if (mode === "colorVoice" || mode === "pinkVoice") {
              const color = mode === "pinkVoice" ? "Rosa" : "Azul";
              assert.ok(result.calls.includes(color), "the co-op flight must announce the expected color");
              await recording(color, last.until - .025);
              result.recordings.push(color);
            } else for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextOwlOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = owlHash(await (await fetch(library.url(file))).arrayBuffer());
                return owlClips.some(clip => clip.hash === hash && clip.from > first);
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
