// Dispatch trusted touch input through Chromium's mobile device emulation.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [
      [390, 844],
      [844, 390],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("http://127.0.0.1:8123/");
      await page.waitForFunction(() => window.__quest);
      await page.evaluate(() => {
        const q = window.__quest;
        q.closeAll();
        Object.assign(q.save(), { gender: "boy", stage: 2 });
        q.play("conecta", undefined, undefined, 8);
      });
      await page.waitForFunction(() => {
        const canvas = __quest.engine.canvas,
          box = canvas.getBoundingClientRect();
        return (
          document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          ) === canvas
        );
      });
      const session = await page.context().newCDPSession(page);
      const send = (type, points) =>
        session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
      const { route, n, box } = await page.evaluate(() => {
        const { route, n } = __quest.session().scene.dbg();
        return {
          route,
          n,
          box: __quest.engine.canvas.getBoundingClientRect().toJSON(),
        };
      });
      const point = (cell, id) => ({
        x: Math.round(
          box.x + ((40 + ((cell % n) + 0.5) * (640 / n)) * box.width) / 720,
        ),
        y: Math.round(
          box.y +
            ((260 + (Math.floor(cell / n) + 0.5) * (640 / n)) * box.height) /
              1000,
        ),
        id,
        radiusX: 5,
        radiusY: 5,
      });
      const [a, b] = route;
      await send("touchStart", [point(a[0], 1)]);
      await send("touchStart", [point(b[0], 2)]);
      await page.waitForFunction(
        () => __quest.session().scene.dbg().held === 2,
      );
      for (let i = 1; i < Math.max(a.length, b.length); i++) {
        await send("touchMove", [
          point(a[Math.min(i, a.length - 1)], 1),
          point(b[Math.min(i, b.length - 1)], 2),
        ]);
        await page.waitForTimeout(75);
      }
      await page.waitForFunction(
        () => __quest.session().scene.dbg().twin === 1,
      );
      assert.equal(await page.evaluate(() => __quest.session().progress), 2);
      await send("touchEnd", []);
      await page.waitForFunction(() => !__quest.session().scene.dbg().held);
      assert.deepEqual(errors, []);
      console.log(
        "PASS Conecta two simultaneous trusted touches",
        width,
        height,
      );
      await page.context().close();
    }
  } finally {
    await browser.close();
  }
})();
