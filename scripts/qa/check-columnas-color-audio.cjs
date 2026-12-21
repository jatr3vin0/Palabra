// Seed one fast mixed-color cascade, then make another drop while its calls
// are still playing. Check recorded clips through their actual media end.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const expected = ["rojo", "morado", "verde", "azul", "amarillo", "rojo"];

async function play(browserType, level) {
  const browser = await browserType.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest?.hasClip("amarillo"));
    if (process.env.PLAY_URL) await page.tap("#play");
    else await page.tap("canvas", { force: true });
    await page.evaluate(async (colors) => {
      function fingerprint(buffer) {
        const samples = new Uint32Array(buffer.getChannelData(0).buffer);
        let hash = samples.length;
        for (let i = 0; i < samples.length; i += 17)
          hash = Math.imul(hash ^ samples[i], 16777619);
        return hash;
      }
      const context = new AudioContext();
      const catalog = await (window.__clipBoot ??
        fetch("/voice-clips/manifest.json").then(async (response) => ({
          manifest: await response.json(),
          url: (file) => "/voice-clips/" + file,
        })));
      const signatures = new Map();
      for (const name of new Set(colors)) {
        const file = catalog.manifest.clips.narrator[name];
        const bytes = await (await fetch(catalog.url(file))).arrayBuffer();
        signatures.set(fingerprint(await context.decodeAudioData(bytes)), name);
      }
      await context.close();
      window.colorAudio = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer) {
          const call = {
            text: signatures.get(fingerprint(this.buffer)),
            rate: this.playbackRate.value,
            start: performance.now(),
            end: null,
          };
          window.colorAudio.push(call);
          this.addEventListener(
            "ended",
            () => {
              call.end = performance.now();
            },
            { once: true },
          );
        }
        return start.apply(this, args);
      };
    }, expected);
    const drops = await page.evaluate((level) => {
      const q = __quest;
      q.closeAll();
      cancelAnimationFrame(q.engine.raf);
      Object.assign(q.save(), {
        gender: "boy",
        stage: 2,
        muted: false,
        slow: level === 5,
      });
      q.play("columnas", undefined, undefined, level);
      const c = q.session(),
        s = c.scene,
        d = () => s.dbg();
      s.down({ x: 450, y: 949 });
      s.up?.({ x: 450, y: 949 });
      const seed = (lane, keys) =>
        d().board[lane].push(...keys.map((k) => ({ k })));
      const setup = (stack) => {
        for (const lane of d().board) lane.length = 0;
        seed(0, [3]);
        d().piece.splice(0, d().piece.length, ...stack.map((k) => ({ k })));
      };
      const drop = () => {
        s.down({ x: 648, y: 837 });
        s.up?.({ x: 648, y: 837 });
      };
      const step = () => s.update(1 / 60);
      setup([0, 1, 2, 3]);
      seed(2, [3, 3, 2, 2, 1, 1, 0, 0]);
      seed(5, [4, 4, 4]);
      drop();
      for (let i = 0; i < 120 && d().phase === "flight"; i++) step();
      const engine = q.engine;
      engine.g.setTransform(
        engine.scale * engine.dpr,
        0,
        0,
        engine.scale * engine.dpr,
        0,
        0,
      );
      s.draw(engine.g);
      const image = engine.canvas.toDataURL("image/jpeg").split(",")[1];
      let chain = d().chain;
      for (let i = 0; i < 240 && d().phase !== "place"; i++) {
        step();
        chain = Math.max(chain, d().chain);
      }
      setup([0, 1, 2]);
      seed(2, [0, 0]);
      drop();
      for (let i = 0; i < 120 && d().phase !== "place"; i++) step();
      setInterval(() => s.update(0.002), 16);
      return {
        chain,
        turns: d().turn,
        progress: c.progress,
        wrong: c.wrong,
        image,
      };
    }, level);
    assert.equal(drops.chain, 4);
    assert.equal(drops.turns, 2);
    assert.equal(drops.progress, 0);
    assert.equal(drops.wrong, 0);
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      fs.writeFileSync(
        process.env.SHOTS + "/" + browserType.name() + "-" + level + ".jpg",
        Buffer.from(drops.image, "base64"),
      );
    }
    const completed = () =>
      page.evaluate(() =>
        window.colorAudio.filter((call) => call.text && call.end !== null),
      );
    const deadline = Date.now() + 12000;
    let calls = [];
    while (Date.now() < deadline) {
      calls = await completed();
      if (calls.length >= expected.length) break;
      await page.waitForTimeout(100);
    }
    if (calls.length !== expected.length) {
      const trace = await page.evaluate(() => window.colorAudio);
      console.error(
        JSON.stringify({ browser: browserType.name(), level, trace }),
      );
    }
    assert.deepEqual(
      calls.map((c) => c.text),
      expected,
      JSON.stringify(calls),
    );
    for (let i = 0; i < calls.length; i++) {
      assert(calls[i].end - calls[i].start > 200, JSON.stringify(calls[i]));
      assert(Math.abs(calls[i].rate - (level === 5 ? 0.8 : 1)) < 0.001);
      if (i) assert(calls[i].start >= calls[i - 1].end - 1);
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ browser: browserType.name(), level, calls }));
  } finally {
    await browser.close();
  }
}

(async () => {
  const levels = (process.env.LEVELS || "1,5,10").split(",").map(Number);
  for (const level of levels) {
    const results = await Promise.allSettled([
      play(chromium, level),
      play(webkit, level),
    ]);
    for (const result of results)
      if (result.status === "rejected") throw result.reason;
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
