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
      const level = w === 1280 ? 1 : w === 390 ? 6 : 10;
      await p.goto(
        pathToFileURL(path.resolve(process.argv[2] || "Palabra-Arcade.html"))
          .href +
          "?game=piramide&level=" +
          level,
      );
      await p.click("#play");

      await p.waitForFunction(
        (level) =>
          __quest.session()?.level === level &&
          __quest.session().scene.dbg().board === 1,
        level,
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
        await p.waitForTimeout(55);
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
              "jade-" + w + "-" + name + ".png",
            ),
          });
      };

      await p.waitForFunction(() => __quest.session().scene.dbg().preview);
      const a = await debug(),
        target = a.chosen ? "Sucio" : "Limpio",
        side = a.chosen ^ a.swap;
      const coins = await p.evaluate(() => __quest.session().extraCoins);
      const go = async (index) => {
        const tile = a.tiles[index];
        await tap(tile.x, tile.y);
        await p.waitForFunction(
          (i) => {
            const d = __quest.session().scene.dbg();
            return d.at === i && !d.jump;
          },
          index,
          { timeout: 3000 },
        );
      };
      await go(1 + side);
      await snap("signal");
      assert(await playedClip(target), "missing " + target);
      assert(
        await playedClip(a.chosen ? "¡Derecha!" : "¡Izquierda!"),
        "missing disc",
      );
      await p.waitForFunction(
        () => __quest.session().scene.dbg().thaw > 0,
        null,
        { timeout: 3500 },
      );
      await snap("ice");
      await go(4);
      await go(2 - side);
      const after = await debug();
      assert(after.shield && after.doubleCatch === 1);
      const totals = await p.evaluate(() => {
        const c = __quest.session();
        return [c.progress, c.wrong, c.lives, c.extraCoins];
      });
      assert.deepEqual(totals, [0, 0, 3, coins + 5]);
      await snap("catch");
      assert.deepEqual(errors, []);
      console.log(
        JSON.stringify({
          w,
          level,
          target,
          side,
          coins: 5,
          clips: 2,
          credit: 0,
        }),
      );
    } finally {
      await b.close();
    }
  }
})();
