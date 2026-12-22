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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native carrier mission did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [], prompts = [];
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx), prompt = c.setPrompt.bind(c);
  c.setPrompt = p => { prompts.push(p.en); prompt(p); };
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
  function tap(x, y) {
    post("pointerdown", x, y);
    post("pointerup", x, y);
  }
  function steer(x, y) { tap(x, Math.min(864, y + 30)); }
  function key(key, code) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  }
  function guide() { scene.solve(); }
  function secondStage() {
    until(() => realm().phase === 1, 1700, "clear both engines before the rescue", guide);
    until(() => realm().albatrosTime > .09, 210, "wait for the second sortie to open");
  }
  function approach() {
    until(() => realm().phase === 2 && realm().albatrosApproach, 3600, "prepare the final carrier by disabling both cannons", guide);
  }

  until(() => scene.encounter() && calls.length, 195, "hear the named sortie order");
  if (mode === "drag" || mode === "rotate") {
    post("pointerdown", 462, 736);
    post("pointermove", 539, 731);
    post("pointerup", 539, 731);
    until(() => realm().albatrosX > 485 && realm().albatrosY < 775, 85, "steer continuously toward the touch");
    const inFlight = realm();
    function resume() {
      steer(440, 702);
      until(() => realm().albatrosX < 453, 85, "steer the same plane after resizing");
    }
    if (mode === "rotate") {
      window.continueAlbatros = () => {
        if (quest.session() !== c || realm().albatrosX !== inFlight.albatrosX || realm().albatrosY !== inFlight.albatrosY ||
          realm().albatrosTime !== inFlight.albatrosTime) throw Error("Rotation reset the flying plane");
        resume();
      };
    } else resume();
  } else if (mode === "loop") {
    steer(92, 801);
    until(() => realm().albatrosTime > 2.56, 240, "wait for the attacking sweep warning");
    const loops = realm().albatrosLoops;
    key(" ", "Space");
    if (realm().albatrosLoops !== loops - 1 || !realm().albatrosRoll) throw Error("Space did not spend one evasive loop");
    until(() => realm().albatrosBlocks >= 1 && effects.includes("#8bffea"), 155,
      "the barrel roll physically clears the sweeping band");
    if (c.lives !== before.lives) throw Error("The sweep took a life during the loop");
  } else if (mode === "wrong") {
    until(() => calls.length >= 2, 270, "a wrong supply replays the same order",
      () => { const r = realm(); steer(r.albatrosOtherX, r.albatrosParcelY); });
    if (calls[0] !== calls[1] || realm().albatrosSupply || !realm().albatrosFault.includes("Wrong signal") ||
      !effects.includes("#ff775b") || (c.lives >= before.lives && !effects.includes("#72fcff")))
      throw Error("The wrong supply did not show damage, repeat the word and deny the upgrade");
  } else if (mode === "engines") {
    until(() => realm().albatrosSupply, 370, "collect the named twin gun kit", guide);
    tap(119, 888);
    if (realm().albatrosFiring) throw Error("Hold fire did not toggle the wing guns");
    const stay = realm().albatrosHP, volleys = realm().albatrosVolleys;
    function aimLeft() {
      steer(360 + 77 * Math.sin((realm().albatrosTime + .365) * 1.29) - 68, 686);
    }
    for (let i = 0; i < 39; i++) { if (!(i % 5)) aimLeft(); tick(); }
    if (realm().albatrosHP !== stay || realm().albatrosVolleys !== volleys)
      throw Error("The engine lost armor while the player held fire");
    tap(119, 888);
    until(() => realm().albatrosLeft < 3, 490, "a real bullet strikes the wing engine", aimLeft);
    if (realm().albatrosVolleys <= volleys) throw Error("The engine fell without a fired volley");
    until(() => realm().phase === 1, 550, "physically disable the second engine", guide);
  } else if (mode === "pilot") {
    secondStage();
    until(() => realm().albatrosFault.includes("Parachute hit"), 500, "shoot down the parachute without touching it",
      () => steer(realm().albatrosParcelX, 815));
    if (realm().albatrosRescued || realm().albatrosY < 784 || !effects.includes("#ff775b"))
      throw Error("A shot rescued the pilot or no projectile hit was shown");
    until(() => realm().phase === 2, 1100, "recover using hold fire and escort delivery", guide);
  } else if (mode === "rescue") {
    secondStage();
    key("f", "KeyF");
    if (realm().albatrosFiring) throw Error("F did not suspend projectiles during the rescue");
    until(() => realm().albatrosRescued, 480, "the called parachute boards with fire off", guide);
    if (realm().phase !== 1 || realm().albatrosFiring || realm().albatrosDelivered)
      throw Error("The pickup counted as the finished escort run");
    until(() => realm().phase === 2, 870, "hold the moving escort until the pilot is delivered", guide);
  } else if (mode === "deck" || mode === "wrongDeck") {
    approach();
    if (realm().albatrosHP || realm().albatrosLinedUp) throw Error("The carrier opened before the cannons fell or bypassed approach");
    until(() => realm().albatrosLinedUp, 460, "hold the actual carrier approach ring", guide);
    if (realm().albatrosDelivered || realm().albatrosFiring)
      throw Error("Approach counted as a landing or accepted active guns");
    if (mode === "wrongDeck") {
      until(() => realm().albatrosFault.includes("Wrong deck"), 525, "stay on the nonmatching runway",
        () => steer(realm().albatrosDock, realm().albatrosWrong));
      if (!realm().albatrosLinedUp || realm().albatrosHP || realm().albatrosDelivered || realm().life !== 1 ||
        prompts.at(-1) !== "Stay aligned with the named landing deck")
        throw Error("The wrong runway accepted the landing or erased the approach");
    }
    until(() => realm().life === 0, 700, "sustain alignment on the correct moving runway", guide);
    if (!realm().albatrosDelivered || realm().albatrosAlign < 1.12 || realm().albatrosFiring)
      throw Error("Victory bypassed the sustained guns-off landing");
  } else if (mode === "retry") {
    until(() => c.over, 8100, "an idle unprotected plane loses to repeated attacks");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff775b")) throw Error("The storm failed to send a losing result");
    window.oldAlbatros = c;
  } else if (mode === "voice") {
    window.nextAlbatrosOrder = (count) => {
      until(() => calls.length >= count, 2100, "announce the next air assignment", guide);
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
  url.search = "?game=aviones&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "drag,rotate,loop,wrong,engines,pilot,rescue,deck,wrongDeck,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.albatrosClips = [];
            window.albatrosHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = albatrosHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                albatrosClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) {
            assert.ok(["practice", "gentle"].includes(process.env.PACE));
            await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          }
          const result = await page.evaluate(pilot, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueAlbatros());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldAlbatros &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived sortie word " + word);
                return albatrosHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                albatrosClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextAlbatrosOrder(count), count);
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
