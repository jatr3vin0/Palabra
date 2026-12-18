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
          .href + "?game=laberinto&level=1",
      );
      await p.click("#play");

      await p.waitForFunction(
        () =>
          __quest.session()?.level === 1 &&
          __quest.session().scene.dbg().me === 104,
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
              "maze-" + w + "-" + name + ".png",
            ),
          });
      };

      const go = async (dir) => {
        await p.waitForFunction(() => !__quest.session().scene.dbg().cool);
        const from = (await debug()).me;
        await tap(90 + 180 * dir, 929);
        const d = await debug();
        assert.equal(d.me, from + [-1, -11, 11, 1][dir], "tap moved one tile");
      };
      const across = async (col) => {
        let x = (await debug()).me % 11;
        const dir = x < col ? 3 : 0;
        while (x !== col) {
          await go(dir);
          x += dir === 0 ? -1 : 1;
        }
      };
      const initial = await debug();
      await across(initial.choice ? 10 : 0);
      await go(1);
      assert.equal(await p.evaluate(() => __quest.session().progress), 1);
      await go(2);
      await across(initial.gates[0] % 11);
      await go(1);
      await go(1);
      await go(1);
      const entered = await debug();
      assert.equal(entered.firstDoor, initial.gates[0]);
      await snap("gate");
      const clue = "El cofre de oro",
        t = Date.now();
      while (!(await playedClip(clue)) && Date.now() - t < 3500)
        await p.waitForTimeout(40);
      assert(await playedClip(clue), "gold clue never played");
      await go(1);
      const dest = entered.gold % 11;
      await across(dest + (dest < 5 ? 1 : -1));
      const before = await debug();
      const coins = await p.evaluate(() => __quest.session().extraCoins);
      await go(dest < 5 ? 0 : 3);
      const after = await debug();
      const bonus = after.shield - before.shield + after.age - before.age;
      assert(Math.abs(bonus - 6) < 0.05, "shield " + bonus);
      assert.equal(
        await p.evaluate(() => __quest.session().extraCoins),
        coins + 2,
      );
      assert.equal(await p.evaluate(() => __quest.session().progress), 1);
      assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
      await snap("gold");
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ w, clue, bonus, credit: 1, coins: 2 }));
    } finally {
      await b.close();
    }
  }
})();
