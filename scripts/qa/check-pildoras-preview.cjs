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
          .href + "?game=pildoras&level=10",
      );
      await p.click("#play");

      await p.waitForFunction(
        () =>
          __quest.session()?.level === 10 &&
          __quest.session().scene.dbg().mode === "ward",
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
        await p.waitForTimeout(115);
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
              "triage-" + w + "-" + name + ".png",
            ),
          });
      };
      await p.waitForFunction(
        () => __quest.session().scene.dbg().alertSpoken,
        null,
        { timeout: 36000 },
      );
      const initial = await debug(),
        j = initial.threatened;
      assert(j >= 0 && j !== initial.room);
      const alert = ["¡La garganta!", "¡El estómago!", "¡El oído!"][j];
      await p.waitForTimeout(500);
      await snap("call");
      assert(await playedClip(alert), "Missing " + alert);
      await p.waitForFunction(() => {
        const d = __quest.session().scene.dbg();
        return !d.delay && !d.dropTime && d.alertSpoken;
      });
      await tap(92 + 184 * j, 218);
      const planned = await debug();
      if (planned.queuedRoom === j) await tap(625, 870);
      await p.waitForFunction((j) => {
        const d = __quest.session().scene.dbg();
        return d.room === j && !d.delay && !d.dropTime;
      }, j);
      await snap("room");
      await tap(625, 870);
      await p.waitForFunction(
        () => __quest.session().scene.dbg().contained === 1,
      );
      await snap("contained");
      assert.equal((await debug()).infections, 0);
      assert.equal(await p.evaluate(() => __quest.session().progress), 0);
      await p.selectOption("#lv", "1");
      await p.waitForFunction(
        () =>
          __quest.session().level === 1 &&
          __quest.session().scene.dbg().mode === "clinic",
      );
      await p.waitForTimeout(550);
      const a = await debug();
      await tap(a.side ? 638 : 82, 612);
      assert.equal(await p.evaluate(() => __quest.session().progress), 1);
      await tap(84, 465);
      assert((await debug()).split);
      await tap(90, 870);
      await tap(630, 870);
      await p.waitForFunction(() => {
        const d = __quest.session().scene.dbg();
        return d.split && d.tail < 0 && !d.delay;
      });
      await tap(450, 870);
      await snap("split");
      await tap(630, 870);
      await p.waitForFunction(() => __quest.session().scene.dbg().turn === 1);
      assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
      assert.deepEqual(errors, []);
      console.log(
        JSON.stringify({
          w,
          alert,
          room: j,
          contained: true,
          split: true,
          credit: 1,
        }),
      );
    } finally {
      await b.close();
    }
  }
})();
