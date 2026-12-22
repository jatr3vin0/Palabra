// Chromium trusted touch contacts against the shipped clock controls.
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
      let seed = 713 * 31 + 10 * 427 + "flipper".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("flipper", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.clockTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().watchmaker; i++) {
        const prize = scene.solve();
        if (prize) scene.down(prize);
        clockTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().watchmaker)
        throw Error("The native mission did not reach the Clockmaker");
      window.clockSession = c;
      clockTick(340);
      return e.canvas.getBoundingClientRect().toJSON();
    });
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + (bounds.width * x) / 720),
      y: Math.round(bounds.top + (bounds.height * y) / 1000),
      radiusX: 4,
      radiusY: 4,
    });
    const initial = await page.evaluate(
      () => clockSession.scene.realm().watchmaker,
    );
    const lane = contact(3, 203 + initial.target * 157, 204);
    const plunger = contact(3, 360, 916);
    const left = contact(1, 126, 924),
      right = contact(2, 590, 924);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    for (const control of [lane, plunger]) {
      await send("touchStart", [control]);
      await send("touchEnd", []);
    }
    await page.evaluate(() => clockTick(53));
    assert(
      (await page.evaluate(() => clockSession.scene.realm().watchmaker)).live >
        0,
    );
    await send("touchStart", [left]);
    await send("touchStart", [left, right]);
    const both = await page.evaluate(() => {
      clockTick(9);
      return clockSession.scene.realm().watchmaker;
    });
    assert(
      both.bats.every((bat) => bat.id >= 0 && bat.a < 0.2),
      "two real contacts activate both flippers",
    );
    // End the explicit left contact while the other remains on the glass.
    await send("touchEnd", [left]);
    const kept = await page.evaluate(() => {
      clockTick(16);
      return clockSession.scene.realm().watchmaker.bats;
    });
    assert(
      kept[0].id < 0 && kept[1].id >= 0 && kept[0].a > kept[1].a,
      "releasing the left contact keeps the right flipper up " +
        JSON.stringify(kept),
    );
    await send("touchEnd", []);
    assert(
      await page.evaluate(() =>
        clockSession.scene.realm().watchmaker.bats.every((bat) => bat.id < 0),
      ),
    );
    await page.setViewportSize(orientation(!wide));
    assert(
      await page.evaluate(() => __quest.session() === clockSession),
      "orientation keeps the current game",
    );
    await page.keyboard.down("ArrowLeft");
    const key = await page.evaluate(() => {
      clockTick(11);
      return clockSession.scene.realm().watchmaker.bats[0];
    });
    await page.keyboard.up("ArrowLeft");
    assert(key.a < 0.1, "left keyboard flipper responds after rotation");
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "left release retains the right flipper, rotation keeps the table",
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
