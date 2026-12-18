// Measure the real Deletrea word bus before the OS mixes down to the device.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
async function track(page, side) {
  await page.evaluate((side) => {
    const q = window.__quest;
    q.closeAll();
    cancelAnimationFrame(q.engine.raf);
    Object.assign(q.save(), { gender: "boy", stage: 2, muted: false });
    for (let i = 0; i < 60; i++) {
      q.play("deletrea", undefined, undefined, 5);
      if (q.session().scene.dbg().echo === side) break;
      q.closeAll();
    }
    const c = q.session(),
      s = c.scene;
    if (s.dbg().echo !== side) throw Error("wrong corridor");
    window.levels = [0, 0];
    window.pan = [];
    window.seen = [];
    const original = c.say.bind(c);
    c.say = (t, d) => {
      window.seen.push([t, d]);
      original(t, d);
    };
    for (let i = 0; i < 130; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }, side);
  await page.waitForFunction(() => Math.max(...window.levels) > 0.002, null, {
    timeout: 10000,
  });
  await page.waitForTimeout(350);
  const result = await page.evaluate(() => {
    const c = __quest.session(),
      s = c.scene;
    return {
      word: s.dbg().word,
      levels: window.levels,
      pan: window.pan,
      seen: window.seen,
    };
  });
  assert(
    result.seen.some(([text, d]) => text && d === (side ? 1 : -1)),
    JSON.stringify(result),
  );
  assert(result.pan.every((p) => Math.abs(p - (side ? 0.82 : -0.82)) < 0.001));
  assert(
    result.levels[side] > result.levels[1 - side] * 2,
    JSON.stringify(result),
  );
  return result;
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => {
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (...args) {
          if (this instanceof StereoPannerNode && window.pan) {
            window.pan.push(this.pan.value);
            const split = this.context.createChannelSplitter(2),
              levels = window.levels;
            connect.call(this, split);
            for (let i = 0; i < 2; i++) {
              const a = this.context.createAnalyser();
              split.connect(a, i);
              a.fftSize = 1024;
              const buffer = new Float32Array(a.fftSize);
              const timer = setInterval(() => {
                a.getFloatTimeDomainData(buffer);
                let energy = 0;
                for (let v of buffer) energy += v * v;
                levels[i] = Math.max(
                  levels[i],
                  Math.sqrt(energy / buffer.length),
                );
              }, 10);
              setTimeout(() => clearInterval(timer), 9000);
            }
          }
          return connect.apply(this, args);
        };
      });
      await page.goto("http://127.0.0.1:8123/");
      await page.waitForFunction(() => window.__quest);
      await page.mouse.click(15, 15);
      for (const side of [0, 1])
        console.log(lib.name(), side, JSON.stringify(await track(page, side)));
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
