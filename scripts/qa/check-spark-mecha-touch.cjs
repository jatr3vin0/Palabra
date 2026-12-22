// Chromium trusted touch contacts against the shipped finale controls.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function trial(browser, wide) {
  const orientation = (landscape) =>
    landscape ? { width: 844, height: 390 } : { width: 390, height: 844 };
  const page = await browser.newPage({
    viewport: orientation(wide),
    isMobile: true,
    hasTouch: true,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const bounds = await page.evaluate(() => {
      const q = __quest;
      q.closeAll();
      const e = q.engine;
      cancelAnimationFrame(e.raf);
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      const originalRandom = Math.random;
      let seed = 713 * 31 + 10 * 427 + "bombas".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("bombas", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.sparkTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().mecha; i++) {
        scene.solve();
        sparkTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().mecha)
        throw Error("The native mission did not reach Mecha");
      window.sparkSession = c;
      sparkTick(120);
      return e.canvas.getBoundingClientRect().toJSON();
    });
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + (bounds.width * x) / 720),
      y: Math.round(bounds.top + (bounds.height * y) / 1000),
      radiusX: 4,
      radiusY: 4,
    });
    const right = contact(1, 380, 920);
    const spark = contact(2, 640, 920);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [right]);
    await send("touchStart", [right, spark]);
    const fired = await page.evaluate(() => {
      sparkTick(20);
      const room = sparkSession.scene.realm().mecha;
      return {
        pos: room.pos,
        planted: room.sparks.some((seed) => seed.cell === 76),
      };
    });
    assert.deepEqual(fired, { pos: 77, planted: true });
    await send("touchEnd", []);
    await page.setViewportSize(orientation(!wide));
    // Let resize handlers release the old controls before pressing new input.
    await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const same = await page.evaluate(() => __quest.session() === sparkSession);
    assert(same, "rotation should retain the current arena");
    await page.keyboard.down("ArrowUp");
    const moved = await page.evaluate(() => {
      sparkTick(12);
      return sparkSession.scene.realm().mecha.pos;
    });
    await page.keyboard.up("ArrowUp");
    assert(moved < 77 && moved % 9 === 77 % 9,
      "the keyboard moves up the same column after rotation, reached tile " + moved);
    await page.evaluate(() => sparkTick(14));
    await page.keyboard.press("Space");
    const placed = await page.evaluate((tile) =>
      sparkSession.scene.realm().mecha.sparks.some((seed) => seed.cell === tile),
    moved);
    assert(placed, "Space plants a spark on the current tile");
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "two fingers steer and plant, rotation retains the arena",
    );
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await trial(browser, false);
    await trial(browser, true);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
