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
        window.notes = [];
        const tone = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...args) {
          notes.push(this.frequency.value);
          return tone.apply(this, args);
        };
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
          .href + "?game=carrera&level=2",
      );
      await p.click("#play");

      await p.waitForFunction(
        () =>
          __quest.session()?.level === 2 &&
          __quest.session().scene.dbg().countdown > 0,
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
              "rally-" + w + "-" + name + ".png",
            ),
          });
      };

      await p.waitForFunction(() =>
        __quest
          .session()
          .scene.dbg()
          .traffic.some((t) => t.signal === 1),
      );
      const alert = "Derecha";
      const seen = Date.now();
      while (!(await playedClip(alert)) && Date.now() - seen < 4000)
        await p.waitForTimeout(30);
      assert(await playedClip(alert), "missing direction");
      const state = await debug(),
        car = state.traffic.find((t) => t.kind === 2);
      assert.equal(car.x, car.start, "direction played after merge began");
      assert.equal(car.signal, 1);
      const notes = await p.evaluate(() => window.notes);
      assert(notes.includes(395) && notes.includes(493), "horn missing");
      await tap(572, 727);
      await snap("call");
      await p.waitForFunction(() =>
        __quest
          .session()
          .scene.dbg()
          .traffic.some((t) => t.kind === 2 && t.x > t.start),
      );
      const before = await debug();
      await snap("merge");
      await p.waitForFunction(
        () => __quest.session().scene.dbg().cleanPasses === 1,
      );
      const after = await debug();
      const bonus = after.clock - before.clock + after.time - before.time;
      assert(Math.abs(bonus - 2) < 0.01, "clock bonus " + bonus);
      assert.equal(await p.evaluate(() => __quest.session().progress), 0);
      await snap("pass");
      await p.waitForFunction(() => __quest.session().scene.dbg().target);
      const d = await debug();
      const target = d.target;
      await tap(154 + 206 * d.words.indexOf(target), 727);
      await p.waitForFunction(() => __quest.session().progress === 1);
      assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
      assert.deepEqual(errors, []);
      console.log(
        JSON.stringify({ w, alert, target, horn: true, bonus, credit: 1 }),
      );
    } finally {
      await b.close();
    }
  }
})();
