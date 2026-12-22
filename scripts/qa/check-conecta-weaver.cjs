// Reach the boss through the native town. In the arena, send explicit
// canvas coordinates through the browser instead of asking the solver.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { dirname, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

function trial(mode) {
  const c = __quest.session(), s = c.scene, engine = __quest.engine;
  const canvas = engine.canvas, box = canvas.getBoundingClientRect();
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  function tick() {
    c.tick(1 / 60);
    s.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x, y) {
    const clientX = box.x + x * box.width / 720;
    const clientY = box.y + y * box.height / 1000;
    for (const event of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(event, {
        clientX, clientY, pointerId: 17, pointerType: "touch",
        buttons: +(event === "pointerdown"), bubbles: true,
      }));
  }
  for (let i = 0; i < 12000 && !c.over && !s.realm().active; i++) {
    if (i % 8 === 0) {
      const p = s.solve();
      if (p) {
        s.down(p);
        if (p.to) s.move(p.to);
        s.up(p.to || p);
      }
    }
    tick();
  }
  if (!s.realm().active || c.progress !== c.goal) throw Error("Native town did not clear");
  const progress = c.progress, wrong = c.wrong, initialCoins = c.extraCoins;
  const bursts = [];
  const burst = c.fx.burst.bind(c.fx);
  c.fx.burst = (...args) => { bursts.push(args[2]); burst(...args); };
  const cues = [];
  const say = c.say.bind(c);
  c.say = (text, ...args) => { cues.push(text); say(text, ...args); };
  function wait(test, frames, name) {
    for (let i = 0; i < frames && !test() && !c.over; i++) tick();
    if (!test()) throw Error(name + " " + JSON.stringify(s.realm()));
  }
  const courses = [
    [[145, 834], [145, 633], [313, 633]],
    [[145, 830], [268, 830], [268, 701], [497, 701]],
    [[146, 841], [146, 584], [386, 584], [386, 771], [566, 771]],
  ];
  const left = ["azul", "amarillo", "rojo"];
  const right = ["verde", "azul", "amarillo"];
  function course() {
    const r = s.realm();
    if (r.cue === left[r.phase]) return courses[r.phase];
    if (r.cue === right[r.phase]) return courses[r.phase].map(([x, y]) => [720 - x, y]);
    throw Error("Unknown source color: " + r.cue);
  }
  wait(() => s.encounter() && cues.length > 0, 200, "first spoken source");
  if (mode === "voice") {
    window.chargeFirstWire = () => {
      const life = s.realm().life, route = course();
      for (let i = 0; i < route.length - 1; i++) {
        aim(...route[i]);
        wait(() => s.realm().wire === i + 1, 130, "first voice route");
      }
      aim(...route.at(-1));
      wait(() => s.realm().life < life, 120, "first word delivered");
      const next = s.realm().cue;
      wait(() => cues.at(-1) === next, 12, "next color queued");
      return next;
    };
  } else if (mode === "recover") {
    const route = course();
    aim(720 - route[0][0], route[0][1]);
    wait(() => bursts.includes("#ff6239"), 75, "wrong source never shorted");
    if (s.realm().wire || s.realm().life !== 3) throw Error("Decoy advanced the circuit");
    const cue = s.realm().cue;
    wait(() => cues.filter((call) => call === cue).length === 2, 15, "short repeats the correct color");
    aim(...route[0]);
    wait(() => s.realm().wire === 1, 85, "correct source");
    aim(360, 761);
    wait(() => s.realm().wire === 0 && bursts.includes("#f388ff"), 80, "cut corner did not break wire");
    aim(...route[0]);
    wait(() => s.realm().wire === 1, 90, "retry after short and cut");
    aim(...route[1]);
    wait(() => s.realm().wire === 2, 90, "turn cable around first corner");
    aim(...route[2]);
    wait(() => s.realm().life < 3, 90, "first delivery failed");
  } else if (mode === "knockout") {
    aim(40, 900);
    wait(() => c.over, 12000, "unanswered attack seals never caused a loss");
    if (c.endWin || c.lives !== 0 || !bursts.includes("#ff7541"))
      throw Error("Knockout did not report the physical loss");
  } else {
    let testedGate = false, testedCoil = false;
    for (let attempt = 0; attempt < 12 && !c.over; attempt++) {
      wait(() => s.encounter(), 160, "shield transition");
      const before = s.realm(), route = course();
      if (before.phase === 2 && !testedCoil) {
        aim(...route.at(-1));
        for (let f = 0; f < 40; f++) tick();
        if (s.realm().life !== before.life || s.realm().wire)
          throw Error("Coil accepted a direct hit");
        testedCoil = true;
      }
      for (let j = 0; j < route.length - 1; j++) {
        aim(...route[j]);
        wait(() => s.realm().wire === j + 1, 165, "wire at turn " + j);
        if (before.phase === 1 && j === 1 && !testedGate) {
          wait(() => s.realm().gated, 175, "bridge never closed");
          aim(...route[2]);
          for (let f = 0; f < 24; f++) tick();
          if (s.realm().wire !== 2 || !s.realm().gated)
            throw Error("Closed bridge accepted a charge");
          testedGate = true;
        }
      }
      aim(...route.at(-1));
      wait(() => s.realm().phase > before.phase || s.realm().life < before.life ||
        c.over, 180, "closed circuit did not hit");
      if (s.realm().phase === 2 && s.realm().life === 0) break;
    }
    wait(() => c.over, 150, "win sequence");
    if (!testedGate || !testedCoil || !c.endWin || !bursts.includes("#8cffda") ||
        c.extraCoins < initialCoins + 9) throw Error("Finale missed its gate, coil, win or rewards");
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  s.draw(engine.g);
  c.fx.draw(engine.g);
  return { progress, after: c.progress, wrong, afterWrong: c.wrong, cues, phase: s.realm().phase, won: c.endWin };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]);
  const url = pathToFileURL(file);
  url.search = "?game=conecta&level=10";
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "recover,finish,knockout,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.weaverClips = [];
            window.clipHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const decoded = new WeakMap();
            const decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...options) {
              const key = clipHash(bytes), result = decode.call(this, bytes, ...options);
              result?.then((buffer) => decoded.set(buffer, key), () => {});
              return result;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...time) {
              if (decoded.has(this.buffer)) {
                const from = this.context.currentTime;
                weaverClips.push({
                  key: decoded.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value,
                  finale: Boolean(window.__quest?.session()?.scene.realm?.()?.active),
                });
              }
              return start.apply(this, time);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          const result = await page.evaluate(trial, mode);
          if (mode === "voice") {
            async function waitForRecording(word) {
              const key = await page.evaluate(async (word) => {
                const lib = await window.__clipBoot;
                const file = lib.manifest.clips.narrator[word];
                if (!file) throw Error("Missing recording for " + word);
                return clipHash(await (await fetch(lib.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction((key) =>
                weaverClips.find((clip) => clip.finale && clip.key === key), key, { timeout: 12000 });
              return handle.jsonValue();
            }
            const first = await waitForRecording(result.cues[0]);
            const word = await page.evaluate(() => chargeFirstWire());
            assert.notEqual(word, result.cues[0]);
            const second = await waitForRecording(word);
            assert.ok(second.from >= first.until - 0.025, "the two cable recordings overlapped");
            result.recordings = [result.cues[0], word];
          }
          assert.equal(result.progress, result.after);
          assert.equal(result.wrong, result.afterWrong);
          assert.deepEqual(errors, []);
          if (process.env.SHOTS)
            await page.screenshot({ path: resolve(dirname(file), engine.name() + "-" + width + "-" + mode + ".jpg") });
          if (mode === "knockout") {
            await page.evaluate(() => { window.finishedConecta = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => {
              const next = __quest.session();
              return next && next !== finishedConecta && next.level === 10 &&
                next.progress === 0 && !next.scene.realm().active;
            }, null, { timeout: 5000 });
            assert.deepEqual(errors, []);
          }
          console.log("PASS", engine.name(), width, mode, JSON.stringify(result));
          await page.context().close();
        }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
