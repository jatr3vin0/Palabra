// Usage: node scripts/qa/check-tuberias-recovery-audio.cjs /path/to/Palabra-Arcade.html
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
assert(process.argv[2], "Pass the path to the standalone arcade preview");
(async () => {
  for (const [lib, w, h] of [
    [chromium, 1280, 840],
    [webkit, 390, 844],
    [webkit, 844, 390],
  ]) {
    const b = await lib.launch();
    try {
      const mobile = lib === webkit,
        p = await b.newPage({
          viewport: { width: w, height: h },
          hasTouch: mobile,
          isMobile: mobile,
        });
      p.setDefaultTimeout(18000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => {
        window.played = [];
        window.voiceTimes = [];
        const sources = new WeakMap(),
          decode = AudioContext.prototype.decodeAudioData;
        // Match encoded bytes to the source that actually started, independent of the scene's text events.
        window.fingerprint = (bytes) => {
          let h = 2166136261;
          for (const v of new Uint8Array(bytes)) h = Math.imul(h ^ v, 16777619);
          return h;
        };
        AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
          const h = fingerprint(bytes),
            r = decode.call(this, bytes, ...args);
          r?.then(
            (buffer) => sources.set(buffer, h),
            () => {},
          );
          return r;
        };
        const ac = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (sources.has(this.buffer)) {
            const hash = sources.get(this.buffer);
            played.push(hash);
            const start = this.context.currentTime;
            const current = window.__quest?.session()?.scene.dbg?.();
            voiceTimes.push({
              hash,
              start,
              end: start + this.buffer.duration / this.playbackRate.value,
              ordinary: current?.en?.filter(
                (enemy) => !enemy.dead && enemy.marked && enemy.w !== current.target,
              ).map((enemy) => enemy.stun) ?? [],
            });
          }
          return ac.apply(this, args);
        };
      });
      const url = pathToFileURL(path.resolve(process.argv[2]));
      url.searchParams.set("game", "tuberias");
      await p.goto(url.href);
      await p.click("#play");
      await p.waitForFunction(
        () =>
          __quest
            .session()
            ?.scene.dbg()
            .en.every((e) => e.delay <= 0),
        null,
        { timeout: 11000 },
      );
      const hashes = await p.evaluate(async () => {
        const lib = await window.__clipBoot;
        return Promise.all(
          ["Tres", "Dos", "¡Se levanta!"].map(async (text) => {
            const file = lib.manifest.clips.narrator[text];
            return fingerprint(
              await (await fetch(lib.url(file))).arrayBuffer(),
            );
          }),
        );
      });
      const pt = await p.evaluate(() => {
        const b = __quest.engine.canvas.getBoundingClientRect();
        return [b.x + (b.width * 475) / 720, b.y + (b.height * 306) / 1000];
      });
      await p.evaluate(() => {
        played.length = 0;
        voiceTimes.length = 0;
      });
      if (mobile) await p.touchscreen.tap(...pt);
      else await p.mouse.click(...pt);
      await p.waitForFunction(
        () => __quest.session().scene.dbg().charges === 0,
      );
      await p.waitForFunction(
        (hashes) => hashes.every((h) => played.includes(h)),
        hashes,
        { timeout: 10500 },
      );
      const times = await p.evaluate(
        (hashes) => voiceTimes.filter((x) => hashes.includes(x.hash)),
        hashes,
      );
      assert.deepEqual(
        times.map((t) => t.hash),
        hashes,
      );
      assert(
        times.every((t, i) => !i || t.start >= times[i - 1].end - 0.03),
        JSON.stringify(times),
      );
      const warning = times.at(-1);
      assert(
        warning.ordinary.length > 0 &&
          warning.ordinary.every((left) => left > 0 && left <= 0.63),
        "the decoded stand-up warning must begin before ordinary foes can attack " +
          JSON.stringify(warning),
      );
      assert.deepEqual(errors, []);
      console.log(
        w,
        "quake recovery",
        times.map((t) => (t.start - times[0].start).toFixed(2)),
      );
    } finally {
      await b.close();
    }
  }
})();
