const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");
const text = "¡Agáchate!";
const narrator = JSON.parse(fs.readFileSync("dist-quest/voice-clips/manifest.json")).clips.narrator;
let expectedHash = 2166136261;
for (const byte of fs.readFileSync("dist-quest/voice-clips/" + narrator[text])) {
  expectedHash = Math.imul(expectedHash ^ byte, 16777619);
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const mobile = engine === webkit;
      const page = await browser.newPage(mobile
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1280, height: 820 } });
      const faults = [];
      page.on("pageerror", (fault) => faults.push(fault.message));
      await page.addInitScript((expected) => {
        const known = new WeakSet();
        const decode = AudioContext.prototype.decodeAudioData;
        AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
          let hash = 2166136261;
          for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
          const result = decode.call(this, bytes, ...args);
          if (hash === expected) result.then(buffer => known.add(buffer), () => {});
          return result;
        };
        const start = AudioBufferSourceNode.prototype.start;
        window.duckAudio = [];
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (known.has(this.buffer)) {
            const now = this.context.currentTime;
            const row = { rate: this.playbackRate.value, duration: this.buffer.duration, elapsed: 0 };
            window.duckAudio.push(row);
            this.addEventListener("ended", () => {
              row.elapsed = this.context.currentTime - now;
              const chase = __quest.session()?.scene.dbg()?.chase;
              row.index = chase?.index;
              row.misses = chase?.misses;
              row.fraction = chase?.t / chase?.interval;
            }, { once: true });
          }
          return start.apply(this, args);
        };
      }, expectedHash);
      const url = pathToFileURL(process.argv[2]);
      url.search = "?game=aventura&level=12";
      await page.goto(url.href);
      await page.locator("#play").click();
      await page.waitForFunction(() => !!window.__quest?.session());
      const slow = process.env.SLOW === "1";
      const state = await page.evaluate(slow => {
        const q = window.__quest;
        q.closeAll();
        cancelAnimationFrame(q.engine.raf);
        Object.assign(q.save(), { stage: 2, gender: "boy", muted: false, slow });
        q.pickLevel(2, 3);
        const c = q.session();
        const s = c.scene;
        for (let i = 0; i < 14000 && !c.over; i++) {
          if (i % 8 === 0) {
            const point = s.solve();
            if (point) {
              s.down?.(point);
              if (point.to) s.move?.(point.to);
              s.up?.(point.to ?? point);
            }
          }
          c.tick(1/60);
          s.update(1/60);
          c.fx.update(1/60);
          const d = s.dbg();
          if (d.chasing && d.chase.index === 0 && (slow || d.chase.t > 0)) {
            if (!slow) {
              q.engine.raf = 0;
              q.engine.start();
            }
            return { cue: d.chase.cue, action: d.chase.action, progress: c.progress, lives: c.lives, misses: d.chase.misses };

          }
        }
        throw Error("The first river-chase obstacle did not open");
      }, slow);
      assert.equal(state.cue, text);
      assert.equal(state.action, "↓");
      if (slow) {
        // Let the guide's earlier narration finish before probing the slow first warning.
        await page.waitForTimeout(3500);
        await page.evaluate(() => {
          const e = __quest.engine;
          e.raf = 0;
          e.start();
        });
      }
      const played = await page.waitForFunction(() => window.duckAudio.find(row => row.elapsed >= row.duration / row.rate - 0.09),
        null, { timeout: 14000 });
      const sound = await played.jsonValue();
      console.log(JSON.stringify({ browser: engine.name(), ...state, sound }));
      assert.ok(Math.abs(sound.rate - (slow ? 0.8 : 1)) < 0.01);
      assert.equal(sound.index, 0);
      assert.equal(sound.misses, state.misses);
      assert.ok(sound.fraction < 0.9);
      assert.deepEqual(faults, []);
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
