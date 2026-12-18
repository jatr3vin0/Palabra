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
          .href + "?game=escalada&level=1",
      );
      await p.click("#play");

      await p.waitForFunction(
        () =>
          __quest.session()?.level === 1 && __quest.session().scene.dbg().ready,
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
        await p.waitForTimeout(58);
      };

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

      const snap = async (name) => {
        if (process.env.SHOTS)
          await p.screenshot({
            path: path.join(
              process.env.SHOTS,
              "peak-" + w + "-" + name + ".png",
            ),
          });
      };

      const start = Date.now();
      let flight = false;
      for (; Date.now() - start < 50000;) {
        const a = await debug();
        if (a.halos) break;
        assert(!a.death && a.top < 16, "missed route at " + a.top);
        if (a.haloLive) {
          await tap(a.haloX, 720);
          if (!flight) {
            flight = true;
            await snap("lift");
          }
          continue;
        }
        const high = a.h + Math.max(0, a.v) ** 2 / 3480;
        let n = a.next || 5;
        while (n > 0 && a.rows[n][0].h > high) n--;
        if (n === 14) n--;
        const pad = a.rows[n][n === a.next && a.word ? a.choice : 0];
        await tap(pad.x + pad.amp * Math.sin(a.drift + n), 720);
      }
      const after = await debug();
      assert.equal(after.halos, 1);
      assert(after.armor);
      await snap("catch");
      const stats = await p.evaluate(() => {
        const c = __quest.session();
        return [c.progress, c.wrong, c.lives];
      });
      assert.deepEqual(stats, [1, 0, 3]);
      for (const line of ["¡Aléjate!", "Cien", "sombrero"])
        assert(await playedClip(line), "missing " + line);
      assert.deepEqual(errors, []);
      console.log(
        JSON.stringify({
          w,
          flight: after.flightRow,
          halo: after.halos,
          credit: stats[0],
          clips: 3,
        }),
      );
    } finally {
      await b.close();
    }
  }
})();
