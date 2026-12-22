const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot(mode) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  const garage = () => JSON.parse(localStorage.getItem("pal.carrera.garage.1") || '{"wins":0,"credit":0}');
  const startingGarage = garage();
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native race did not clear");
  if (garage().wins !== startingGarage.wins || garage().credit !== startingGarage.credit)
    throw Error("The native race paid the garage before the finale");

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
  function tap(x, y) {
    post("pointerdown", x, y);
    post("pointerup", x, y);
  }
  function steer(lane) { tap(360 + lane * 267, 720); }
  function key(key) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key, code: key === " " ? "Space" : key, bubbles: true }));
  }
  function guide() { scene.solve(); }
  until(() => scene.encounter() && calls.length, 195, "hear the named fuel");
  if (mode === "drag" || mode === "rotate") {
    const initial = realm();
    post("pointerdown", 383, 714);
    post("pointermove", 523, 727);
    post("pointerup", 523, 727);
    until(() => realm().aurigaZ > 47 && realm().aurigaX > .25, 105, "drag the running car to the outside");
    const moving = realm();
    const resume = () => {
      for (let i = 0; i < 21; i++) tick();
      if (realm().aurigaZ <= moving.aurigaZ || realm().aurigaRival <= moving.aurigaRival ||
        realm().aurigaZ === initial.aurigaZ)
        throw Error("One of the two cars stopped progressing");
    };
    if (mode === "rotate") {
      window.continueAuriga = () => {
        const r = realm();
        if (quest.session() !== c || r.aurigaX !== moving.aurigaX || r.aurigaZ !== moving.aurigaZ ||
          r.aurigaRival !== moving.aurigaRival) throw Error("Rotation reset the race");
        resume();
      };
    } else resume();
  } else if (mode === "brake") {
    steer(.72);
    until(() => realm().aurigaZ > 143, 155, "bring the car up to cornering speed");
    const speed = realm().aurigaSpeed, lane = realm().aurigaX;
    tap(118, 871);
    if (!realm().aurigaBrake) throw Error("The Brake pedal did not activate");
    steer(.88);
    until(() => realm().aurigaSpeed < speed - 43 && realm().aurigaX > lane + .05, 70,
      "brake and steer together without snapping the car");
  } else if (mode === "wrong") {
    until(() => realm().aurigaZ > 300, 450, "pass the freight before choosing fuel", guide);
    const wrong = realm().aurigaNamed ? -.62 : .62;
    until(() => calls.length >= 2, 380, "drive through the nonmatching fuel", () => steer(wrong));
    if (calls[0] !== calls[1] || realm().aurigaFuel || !realm().aurigaFailure.includes("Wrong fuel") ||
      !effects.includes("#ff704a") || (c.lives >= before.lives && !effects.includes("#72fcff")))
      throw Error("The wrong fuel did not replay its Spanish word and debit protection");
  } else if (mode === "boost" || mode === "keyboard") {
    until(() => realm().aurigaFuel && realm().aurigaCharge, 500, "collect the named fuel", guide);
    const speed = realm().aurigaSpeed;
    if (mode === "keyboard") key(" ");
    else tap(604, 871);
    if (!realm().aurigaBoost || realm().aurigaCharge || realm().aurigaBoosts !== 1)
      throw Error("Nitro did not consume the earned charge");
    until(() => realm().aurigaSpeed > speed + 39, 60, "nitro accelerates the actual car");
  } else if (mode === "second") {
    steer(.68);
    function conservative() {
      const r = realm();
      steer(r.aurigaZ < 363 ? .70 : r.aurigaZ < 566 ? (r.aurigaNamed ? .62 : -.62) : .78);
      if (r.aurigaFuel && r.aurigaZ > 1000) tap(118, 873);
    }
    until(() => String(realm().aurigaFailure).includes("Second place"), 1350, "finish behind the independently moving racer", conservative);
    if (realm().life !== 1 || !realm().aurigaFuel || realm().aurigaIndex !== 2 || !effects.includes("#ff9870"))
      throw Error("Second place paid a win or removed the fuel checkpoint");
  } else if (mode === "ramp" || mode === "wins") {
    if (mode === "wins") {
      until(() => realm().aurigaZ > 178, 250, "settle at the selected chassis speed", guide);
      const expected = 222 * [1, 1.045, .96, 1.14][startingGarage.model ?? 0] + (startingGarage.parts & 1 ? 10 : 0);
      if (Math.abs(realm().aurigaSpeed - expected) > 1.1) throw Error("The finale discarded the selected chassis or motor");
    }
    until(() => realm().phase === 2 && realm().aurigaFuel, 2300, "win two sectors and collect the storm nitro", guide);
    if (mode === "ramp") {
      const count = effects.length;
      until(() => effects.slice(count).includes("#ff704a") && realm().aurigaFailure.includes("Missed the ramp"),
        1200, "center the drawbridge but fail below takeoff speed",
        () => { steer(0); if (realm().aurigaZ > 864) tap(118, 871); });
      if (realm().aurigaAir || realm().aurigaLanded || !realm().aurigaFuel || realm().aurigaIndex !== 2)
        throw Error("The slow car jumped or lost its earlier fuel checkpoint");
    }
    until(() => realm().aurigaAir > 0, 1400, "jump the centered ramp at nitro speed", guide);
    if (realm().aurigaSpeed < 252 || Math.abs(realm().aurigaX) > .3)
      throw Error("Airborne result ignored the drawbridge requirements");
    until(() => realm().aurigaLanded && !realm().aurigaAir, 320, "land on the drawbridge centerline", guide);
    until(() => realm().life === 0, 1100, "cross the final stripe in first", guide);
    if (realm().aurigaZ < 1740 || realm().aurigaRival >= realm().aurigaZ || realm().aurigaFinish > 0)
      throw Error("The end ignored the independent race positions");
    until(() => c.over, 140, "finish the winning celebration");
    if (!c.endWin || garage().wins !== startingGarage.wins + 1 || garage().credit <= startingGarage.credit)
      throw Error("Winning the full race did not pay exactly one garage win");
  } else if (mode === "retry") {
    until(() => c.over, 2100, "repeated direct collisions lose the race", () => steer(-.68));
    if (c.endWin || c.lives > 0 || garage().wins !== startingGarage.wins ||
      garage().credit !== startingGarage.credit) throw Error("A finale loss paid the garage");
    window.oldAuriga = c;
  } else if (mode === "voice") {
    window.nextAurigaOrder = (count) => {
      until(() => calls.length >= count, 2200, "announce the next race order", guide);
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
  url.search = "?game=carrera&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "drag,rotate,brake,wrong,boost,keyboard,second,ramp,wins,retry,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.aurigaClips = [];
            window.aurigaHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = aurigaHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                aurigaClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          if (process.env.CHASSIS) {
            const model = Number(process.env.CHASSIS);
            assert.ok(Number.isInteger(model) && model >= 0 && model <= 3);
            await page.evaluate(model => {
              localStorage.setItem("pal.carrera.garage.1", JSON.stringify({ wins: 3, credit: 0, model, parts: 7 }));
            }, model);
          }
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
            await page.evaluate(() => continueAuriga());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldAuriga &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived race word " + word);
                return aurigaHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                aurigaClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            result.recordings = [result.calls[0]];
            let last = await recording(result.calls[0]);
            for (let count = 2; count <= 3; count++) {
              const next = await page.evaluate(count => nextAurigaOrder(count), count);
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
