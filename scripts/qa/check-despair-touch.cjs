// Chromium trusted touch contacts against the shipped scaffold controls.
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
      let seed = 713 * 31 + 10 * 427 + "barriles".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("barriles", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.scaffoldTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().despair; i++) {
        const prize = scene.solve();
        if (prize) scene.down(prize);
        scaffoldTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().despair)
        throw Error("The native mission did not reach Giant Despair");
      window.scaffoldSession = c;
      scaffoldTick(120);
      return e.canvas.getBoundingClientRect().toJSON();
    });
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + (bounds.width * x) / 720),
      y: Math.round(bounds.top + (bounds.height * y) / 1000),
      radiusX: 4,
      radiusY: 4,
    });
    const before = await page.evaluate(
      () => scaffoldSession.scene.realm().despair,
    );
    const right = contact(1, 189, 927);
    const jump = contact(2, 627, 931);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [right]);
    await send("touchStart", [right, jump]);
    const after = await page.evaluate(() => {
      scaffoldTick(19);
      return scaffoldSession.scene.realm().despair;
    });
    assert(
      after.x > before.x + 39 && after.h > 55,
      "jump while steering with two separate contacts",
    );
    assert(after.stick >= 0 && after.button >= 0);
    await send("touchEnd", []);
    assert(
      await page.evaluate(() => {
        const next = scaffoldSession.scene.realm().despair;
        return next.stick < 0 && next.button < 0;
      }),
      "all contacts release",
    );
    await page.setViewportSize(orientation(!wide));
    assert(
      await page.evaluate(() => __quest.session() === scaffoldSession),
      "rotation keeps the live scaffold",
    );
    await page.keyboard.down("ArrowRight");
    const moved = await page.evaluate(() => {
      scaffoldTick(12);
      return scaffoldSession.scene.realm().despair.x;
    });
    await page.keyboard.up("ArrowRight");
    assert(moved > after.x + 22, "keyboard continues to move after rotation");
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "two fingers run and jump, rotation retains the scaffold",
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
