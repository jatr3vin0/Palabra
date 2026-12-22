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
      let seed = 713 * 31 + 10 * 427 + "adivina".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("adivina", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.vaultTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().chameleon; i++) {
        const prize = scene.solve();
        if (prize) scene.down(prize);
        vaultTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().chameleon)
        throw Error("The native mission did not reach the Chameleon");
      window.vaultSession = c;
      vaultTick(340);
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
      () => vaultSession.scene.realm().chameleon,
    );
    const neighbor = initial.start + 1;
    const walk = contact(
      1,
      72 + (neighbor % 7) * 96,
      270 + Math.floor(neighbor / 7) * 73,
    );
    const letter = contact(2, 53, 817);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [walk]);
    await send("touchStart", [walk, letter]);
    const after = await page.evaluate(() => {
      vaultTick(20);
      return vaultSession.scene.realm().chameleon;
    });
    assert.equal(
      after.x,
      neighbor,
      "first contact moves to the neighboring tile",
    );
    assert.equal(
      after.entry,
      "A",
      "second contact types a letter without consuming the move",
    );
    await send("touchEnd", [walk]);
    await send("touchEnd", []);
    await page.setViewportSize(orientation(!wide));
    assert(
      await page.evaluate(() => __quest.session() === vaultSession),
      "rotation preserves the vault",
    );
    await page.keyboard.press("Backspace");
    await page.keyboard.press("KeyS");
    await page.keyboard.press("ArrowLeft");
    const finish = await page.evaluate(() => {
      vaultTick(21);
      return vaultSession.scene.realm().chameleon;
    });
    assert.equal(
      finish.x,
      initial.start,
      "keyboard arrows still move after rotation",
    );
    assert.equal(
      finish.entry,
      "S",
      "keyboard enters exactly one letter in the current vault",
    );
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "two contacts move and type, rotation keeps the vault",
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
