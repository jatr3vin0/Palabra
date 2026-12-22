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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native city defense did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [];
  const gearOrders = new Map();
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => {
    calls.push(word);
    const realm = scene.realm();
    if (realm.brimstone?.word === word && !gearOrders.has(realm.phase)) {
      gearOrders.set(realm.phase, word);
      if (realm.phase === 0) window.brimstoneFirstCue = performance.now();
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
  const state = () => realm().brimstone;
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
  function key(key, code) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  const guide = () => scene.solve();
  const select = slot => tap(120 + slot * 240, 923);
  function enterPhase(phase) {
    until(() => realm().phase === phase && state().time > .08, 3400, "reach the next defense phase", guide);
  }
  function arm() {
    until(() => state().orderReady, 295, "deliver the order or the visible fallback");
    select(state().named);
    tap(360, 601);
    until(() => state().armed, 145, "fire the called battery");
  }
  function intercept(comet, from) {
    let lead = Math.hypot(from - comet.x, 873 - comet.y) / 622;
    for (let i = 0; i < 4; i++)
      lead = Math.hypot(from - comet.x - lead * comet.vx, 873 - comet.y - lead * comet.vy) / 622;
    tap(comet.x + comet.vx * (lead + .13), Math.min(783, comet.y + comet.vy * (lead + .13)));
  }
  function atRisk() {
    return state().comets.find(s => s.target === 3) || state().comets.at(0);
  }

  until(() => scene.encounter() && gearOrders.has(0), 190, "hear the first order");
  if (mode === "rotate" || mode === "lead") {
    arm();
    const shot = state().flights.at(-1);
    const before = state();
    if (!shot || shot.x !== 120 + state().named * 240 || shot.y !== 873 ||
      Math.abs(shot.tx - 360) > 2 || Math.abs(shot.ty - 601) > 2)
      throw Error("The round did not leave the selected silo on the correct trajectory " + JSON.stringify({ shot, named: before.named }));
    function finishShot() {
      until(() => state().charges.some(f => Math.abs(f.y - 601) < 3 && Math.abs(f.x - 360) < 8 && f.radius > 55), 140,
        "wait for the actual timed interceptor to produce an expanding cloud");
    }
    if (mode === "rotate") window.continueBrimstone = () => {
      const after = state();
      if (quest.session() !== c || after.time !== before.time || after.ammo.join() !== before.ammo.join() ||
        after.flights.at(-1)?.y !== shot.y) throw Error("Rotation reset ammunition or the flying interceptor");
      finishShot();
    };
    else finishShot();
  } else if (mode === "keyboard") {
    until(() => state().orderReady, 295, "the launch order is ready");
    const silo = state().named + 1;
    key(String(silo), "Digit" + silo);
    key("ArrowRight", "ArrowRight");
    key(" ", "Space");
    until(() => state().armed && state().launched === 1, 120, "keyboard select, aim, and fire");
    if (state().flights.at(-1)?.tx <= 370) throw Error("The keyboard did not move the crosshair");
  } else if (mode === "wrong") {
    until(() => state().orderReady, 255, "let the called silo open");
    select((state().named + 1) % 3);
    const inventory = state().ammo.join();
    tap(287, 556);
    until(() => calls.length >= 2, 200, "repeat the same Spanish target on a wrong firing choice");
    if (state().faults !== 1 || state().launched || state().armed || calls[0] !== calls[1] ||
      state().ammo.join() !== inventory || !effects.includes("#ff7b61") || c.lives !== before.lives - 1)
      throw Error("The wrong firing choice consumed ammunition, missed the life cost, or changed the word");
    arm();
  } else if (mode === "fork") {
    arm();
    until(() => state().splits >= 1, 760, "allow the red comet to split along the marked trajectory");
    if (!calls.includes("Rojo")) throw Error("No archived red warning announced the split");
    const saved = state().stopped;
    const threat = state().comets.find(s => s.y < 670);
    if (!threat) throw Error("Expected fragments still crossing the field");
    select(state().named);
    intercept(threat, 120 + state().named * 240);
    until(() => state().stopped > saved, 195, "use an actual secondary burst to stop the cluster");
    until(() => realm().phase === 1, 1600, "clear the first district defense", guide);
  } else if (mode === "convoy") {
    enterPhase(1);
    arm();
    const start = state().truckX;
    until(() => state().reloads > 0 && state().truckX > start + 60, 450, "a moving convoy physically reaches a silo and reloads it");
    until(atRisk, 180, "wait for a comet threatening the truck");
    const beforeHit = state().stopped;
    const threat = atRisk(), silo = state().named;
    select(silo);
    intercept(threat, 120 + silo * 240);
    until(() => state().stopped > beforeHit, 230, "lead a real intercept along the truck's path");
    until(() => realm().phase === 2, 2350, "escort the convoy to the end of the road", guide);
  } else if (mode === "vents") {
    enterPhase(2);
    arm();
    function fireVent(battery, i) {
      const launches = state().launched;
      select(battery);
      until(() => state().launched > launches, 150, "launch after the battery cycles", () => {
        tap(state().ventsX[i], i ? 453 : 439);
      });
    }
    const beforeBlocked = state().blocked;
    fireVent(2, 0);
    until(() => state().blocked > beforeBlocked, 190, "a round from C cannot break the left vent");
    if (state().vents[0] !== 2 || state().body !== 3) throw Error("The wrong battery broke a vent or reached the protected furnace");
    function hitVent(i) {
      const power = state().vents[i];
      fireVent(i * 2, i);
      until(() => state().vents[i] < power, 195, "a correctly sourced primary cloud must break the vent");
    }
    while (state().vents[0] > 0) hitVent(0);
    while (state().vents[1] > 0) hitVent(1);
    if (state().body !== 3) throw Error("The inner furnace lost armor before both vents were broken");
    until(() => state().body < 3, 1230, "time an actual cloud to reach the open furnace", guide);
    until(() => c.over && c.endWin, 2200, "protect the district through the final storm", guide);
  } else if (mode === "silent") {
    if (state().heard || state().orderReady) throw Error("The new word is missing a listen window");
    arm();
    if (state().heard || state().time < 1.42) throw Error("The order did not stay playable when speech was silent");
  } else if (mode === "retry") {
    until(() => c.over, 7800, "let the reinforcements eventually destroy the city");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff7b61")) throw Error("The unattended siege did not lose lives");
    window.oldBrimstone = c;
  } else if ((mode === "voice" || mode === "backlog")) {
    window.brimstoneVoiceState = () => ({ calls, state: state(), phase: realm().phase,
      win: c.endWin, over: c.over, same: quest.session() === c });
    window.nextBrimstoneOrder = (count) => {
      until(() => gearOrders.has(count - 1), 3200, "announce the next gear", guide);
      return gearOrders.get(count - 1);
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
  url.search = "?game=misiles&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,lead,keyboard,wrong,fork,convoy,vents,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if ((mode === "voice" || mode === "backlog")) await page.addInitScript(() => {
            window.brimstoneClips = [];
            window.brimstoneHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = brimstoneHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                brimstoneClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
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
          assert.ok(result.calls.every((word) => word === "Rojo" || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueBrimstone());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldBrimstone &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if ((mode === "voice" || mode === "backlog")) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return brimstoneHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  brimstoneClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: brimstoneClips, scene: brimstoneVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: brimstoneFirstCue, heard: brimstoneVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextBrimstoneOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next));
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = brimstoneHash(await (await fetch(library.url(file))).arrayBuffer());
                return brimstoneClips.some(clip => clip.hash === hash && clip.from > first);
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
