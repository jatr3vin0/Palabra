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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native wing course did not clear");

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
  function tap() {
    post("pointerdown", 538, 764);
    post("pointerup", 538, 764);
  }
  function key() {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key: " ", code: "Space", bubbles: true }));
  }
  function guide() { scene.solve(); }
  function flyTo(limit, speed, height) {
    const r = realm();
    const until = (limit - r.glideDistance) / speed;
    const aim = height(r.glideTime + until);
    const accel = 895 + 320 * r.glideWind * (r.phase === 1 && r.glideFeather ? .24 : 1);
    if (until > .64) {
      if (r.glideVY > -151 && r.glideY + r.glideVY * .16 + accel * .0128 > aim + 34) tap();
      return;
    }
    const interval = .132, count = Math.ceil(until / interval);
    let best = Infinity, now = false;
    for (let mask = 0; mask < (1 << count); mask++) {
      let y = r.glideY, v = r.glideVY, risk = 0;
      for (let i = 0; i < count; i++) {
        if (mask & (1 << i)) v = r.phase === 2 ? -375 : -343;
        const span = Math.min(interval, until - i * interval);
        y += (v + accel * span * .5) * span;
        v = Math.max(-455, Math.min(572, v + accel * span));
        risk += Math.max(0, 450 - y, y - 881) * 12;
      }
      const cost = Math.abs(y - aim) + risk + .038 * Math.abs(v);
      if (cost < best) { best = cost; now = (mask & 1) !== 0; }
    }
    if (now) tap();
  }
  until(() => scene.encounter() && calls.length, 195, "hear the named feather");
  if (mode === "tap" || mode === "rotate" || mode === "keyboard") {
    const start = realm();
    if (mode === "keyboard") key();
    else tap();
    if (realm().glideFlaps !== start.glideFlaps + 1 || realm().glideVY >= 0)
      throw Error("Input did not apply a real upward impulse");
    until(() => realm().glideY < start.glideY - 28 && realm().glideDistance > 0, 50, "climb and travel forward");
    const flight = realm();
    const resume = () => {
      for (let i = 0; i < 42; i++) tick();
      if (realm().glideVY <= flight.glideVY || realm().glideDistance <= flight.glideDistance)
        throw Error("Gravity or auto-scroll stopped after the stroke");
    };
    if (mode === "rotate") {
      window.continueGavilan = () => {
        if (quest.session() !== c || realm().glideY !== flight.glideY || realm().glideVY !== flight.glideVY ||
          realm().glideDistance !== flight.glideDistance)
          throw Error("Rotation disturbed live flight");
        resume();
      };
    } else resume();
  } else if (mode === "wrong") {
    until(() => realm().glideIndex === 1, 430, "cross the first wall", guide);
    const opposite = realm().glideNamed ? 558 : 672;
    until(() => calls.length >= 2, 450, "hit the other pictured feather",
      () => flyTo(555, 203, () => opposite));
    if (calls[0] !== calls[1] || realm().glideFeather || realm().glideDistance > 20 ||
      (c.lives >= before.lives && !effects.includes("#72fcff")) || !effects.includes("#ff705a"))
      throw Error("The wrong feather did not spend protection, rewind and repeat the order");
  } else if (mode === "shield") {
    until(() => realm().glideFeather && realm().glideShield, 620, "fly through the named feather", guide);
    const health = c.lives;
    until(() => !realm().glideShield && effects.includes("#ff905e"), 220, "the feather takes a physical impact");
    if (c.lives !== health || !realm().glideFeather || realm().glideIndex !== 2 || realm().glideDistance < 555)
      throw Error("The shield failed to protect health or keep the acquired feather");
  } else if (mode === "wind") {
    function acceleration(factor) {
      const start = realm();
      tick();
      const next = realm();
      const accel = (next.glideVY - start.glideVY) / (next.glideTime - start.glideTime);
      if (Math.abs(accel - (895 + 320 * next.glideWind * factor)) > 1)
        throw Error("The wind did not exert the expected force on the bird");
    }
    until(() => realm().phase === 1 && realm().glideWind < -.35, 2100, "enter the first unprotected wind column", guide);
    acceleration(1);
    until(() => realm().phase === 1 && realm().glideFeather && realm().glideWind > .35,
      1200, "use the named feather in the opposing gust", guide);
    acceleration(.24);
  } else if (mode === "eye" || mode === "closed") {
    until(() => realm().phase === 2 && realm().glideSeals === 1, 2400, "fly through the first storm seal", guide);
    if (realm().life !== 1) throw Error("One seal ended the finale");
    until(() => realm().glideSeals === 2, 850, "fly through the second storm seal", guide);
    if (mode === "closed") {
      const old = effects.length;
      until(() => effects.slice(old).some(c => ["#ff905e", "#ff705a"].includes(c)), 620,
        "a flight through the closed side takes an impact",
        () => flyTo(1795, 235, time => 617 + (time % 5.4 < 2.7 ? 95 : -95)));
      if (realm().life !== 1 || realm().glideSeals !== 2 || realm().glideIndex !== 5 || realm().glideDistance > 1470)
        throw Error("The closed side accepted the flight or reset the two seals");
    }
    until(() => realm().life === 0, 700, "cross the open eye after both seals", guide);
    if (realm().glideSeals !== 2 || Math.abs(realm().glideCrossing - (617 + 95 * realm().glideEye)) > 75)
      throw Error("The last gate was credited outside the open eye");
  } else if (mode === "retry") {
    until(() => c.over, 3300, "repeated physical crashes lose all hearts");
    if (c.endWin || c.lives > 0 || !effects.includes("#ff705a")) throw Error("Crashing did not lose");
    window.oldGavilan = c;
  } else if (mode === "voice") {
    window.nextGavilanOrder = (count) => {
      until(() => calls.length >= count, 2100, "announce the next wind chapter", guide);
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
  url.search = "?game=vuelo&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "tap,keyboard,rotate,wrong,shield,wind,eye,closed,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.gavilanClips = [];
            window.gavilanHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = gavilanHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                gavilanClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueGavilan());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldGavilan &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived flight word " + word);
                return gavilanHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                gavilanClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextGavilanOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different feather");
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
