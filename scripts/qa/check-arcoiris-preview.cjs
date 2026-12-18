// Pass the standalone arcade HTML as argument 1. SHOTS optionally names a capture directory.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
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
        window.clips = [];
        window.played = [];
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
          if (sources.has(this.buffer)) played.push(sources.get(this.buffer));
          if (this.buffer?.duration > 0.36)
            window.clips.push([
              this.buffer.duration,
              this.buffer.getChannelData(0).some((v) => Math.abs(v) > 0.02),
            ]);
          return ac.apply(this, args);
        };
      });
      await p.goto(
        pathToFileURL(path.resolve(process.argv[2] || "Palabra-Arcade.html"))
          .href + "?game=arcoiris&level=1",
      );
      await p.click("#play");
      await p.waitForFunction(
        () =>
          __quest.session()?.level === 1 && __quest.session().scene.dbg().peak,
      );

      const debug = () => p.evaluate(() => __quest.session().scene.dbg());
      const tap = async (x, y) => {
        const pt = await p.evaluate(
          ([x, y]) => {
            const r = __quest.engine.canvas.getBoundingClientRect();
            x = r.x + (x * r.width) / 720;
            y = r.y + (y * r.height) / 1000;
            return [x, y, document.elementFromPoint(x, y).tagName];
          },
          [x, y],
        );
        assert.equal(pt[2], "CANVAS");
        if (mobile) await p.touchscreen.tap(pt[0], pt[1]);
        else await p.mouse.click(pt[0], pt[1]);
        await p.waitForTimeout(56);
      };
      const n = await p.evaluate(() => clips.length);
      const snap = (id) =>
        process.env.SHOTS &&
        p.screenshot({
          path: path.join(process.env.SHOTS, "iris-" + id + "-" + w + ".png"),
        });
      await snap("start");
      await p.waitForTimeout(1650);
      await p.waitForFunction(() => __quest.session().scene.dbg().cache);
      const { cache } = await debug(),
        target = cache.target.es;
      await tap(
        cache.options[1].id === cache.target.id ? 505 : 215,
        654 * (mobile && w > h ? 1000 / 875 : 1),
      );
      await p.waitForTimeout(400);
      assert((await debug()).boosts === 1);
      assert(target, "no cargo");
      await p.waitForTimeout(2200);
      await snap("pick");
      assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
      const playedClip = async (target) =>
        p.evaluate(async (target) => {
          const lib = await window.__clipBoot;
          const file = lib.manifest.clips.narrator[target];
          return (
            !!file &&
            played.includes(
              fingerprint(await (await fetch(lib.url(file))).arrayBuffer()),
            )
          );
        }, target);
      const exact = await playedClip(target);
      assert(exact, "Missing target playback " + target);
      const audio = await p.evaluate(() => clips);
      assert.ok(audio.length >= 1 && audio.every((x) => x[1]));
      await p.selectOption("#lv", "10");
      await p.waitForFunction(
        () =>
          __quest.session().level === 10 && __quest.session().scene.dbg().peak,
      );
      await p.waitForTimeout(1650);
      await snap("level10");
      await tap(
        (await debug()).cache.options[1].id === (await debug()).cache.target.id
          ? 505
          : 215,
        654 * (mobile && w > h ? 1000 / 875 : 1),
      );
      await p.waitForTimeout(200);
      assert((await debug()).boosts === 1);
      await p.click("#again");
      await p.waitForFunction(() => __quest.session().scene.dbg().peak);
      await p.waitForTimeout(800);
      await tap(205, 410);
      await p.waitForTimeout(140);
      assert.equal((await debug()).casts, 1);
      assert.equal((await debug()).boosts, 0);
      assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
      assert.equal(await p.evaluate(() => __quest.session().lives), 3);
      assert.deepEqual(errors, []);
      console.log(
        w,
        "PASS casting and gem audio level10 retry empty cast",
        target,
        exact,
        audio.length - n,
      );
    } finally {
      await b.close();
    }
  }
})();
