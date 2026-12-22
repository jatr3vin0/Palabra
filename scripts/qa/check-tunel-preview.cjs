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
          if (sources.has(this.buffer)) {
            const from = this.context.currentTime;
            played.push({hash:sources.get(this.buffer),from,
              until:from+this.buffer.duration/this.playbackRate.value,
              audible:this.buffer.getChannelData(0).some(v=>Math.abs(v)>.02)});
          }
          return ac.apply(this, args);
        };
      });
      await p.goto(
        pathToFileURL(path.resolve(process.argv[2] || "Palabra-Arcade.html"))
          .href + "?game=tunel&level=1",
      );
      await p.click("#play");

      await p.waitForFunction(
        () =>
          __quest.session()?.level === 1 &&
          __quest.session().scene.dbg().task === "vent",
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

      const wells = [
        "El círculo",
        "La uve",
        "El cuadrado",
        "El triángulo",
        "El lazo",
        "La estrella",
        "El puente",
        "Escudo",
        "¡El corazón!",
        "El sol",
      ];
      const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number);
      for (const level of levels) {
        if (level !== 1) {
          await p.evaluate(() => {
            played.length = 0;
          });
          await p.selectOption("#lv", String(level));
          await p.waitForFunction(
            (l) =>
              __quest.session()?.level === l &&
              __quest.session().scene.dbg().task === "vent",
            level,
          );
        }
        await p.waitForTimeout(600);
        const { word: target, markers, correct, well } = await debug();
        assert.equal(well, wells[level - 1]);
        await tap(markers[correct].x, markers[correct].y);
        await p.waitForFunction(() => __quest.session().scene.dbg().split > 12);
        assert.equal(await p.evaluate(() => __quest.session().progress), 1);
        assert.equal(await p.evaluate(() => __quest.session().wrong), 0);
        if (process.env.SHOTS)
          await p.screenshot({
            path: path.join(
              process.env.SHOTS,
              "orbit-" + w + "-" + level + ".png",
            ),
          });
        async function sample(text, after) {
          const hash = await p.evaluate(async (word) => {
            const lib = await window.__clipBoot;
            const file = lib.manifest.clips.narrator[word];
            if (!file) throw Error("Missing archived line " + word);
            return fingerprint(await (await fetch(lib.url(file))).arrayBuffer());
          }, text);
          const record = await p.waitForFunction(({hash,after}) =>
            played.find(clip=>clip.hash===hash&&clip.from>=after),{hash,after});
          return record.jsonValue();
        }
        const shapeClip=await sample(well,0);
        const targetClip=await sample(target,shapeClip.until-.025);
        assert.ok(shapeClip.audible, "Quiet well playback " + well);
        assert.ok(targetClip.audible, "Quiet target playback " + target);
        console.log(JSON.stringify({w,level,well,target,gap:Math.round((targetClip.from-shapeClip.until)*1000)}));
      }
      await p.click("#again");
      await p.waitForFunction(
        () => __quest.session().scene.dbg().task === "vent",
      );
      assert.deepEqual(errors, []);
    } finally {
      await b.close();
    }
  }
})();
