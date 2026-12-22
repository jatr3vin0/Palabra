// Chromium trusted touch contacts against the shipped squadron controls.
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
      let seed = 713 * 31 + 10 * 427 + "escuadron".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("escuadron", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.fleetTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().accuser; i++) {
        scene.solve();
        fleetTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().accuser)
        throw Error("The native mission did not reach the Accuser");
      window.fleetSession = c;
      fleetTick(120);
      for (
        let i = 0;
        i < 1000 && scene.realm().accuser.focus < 3 && !c.over;
        i++
      ) {
        scene.solve();
        fleetTick(6);
      }
      if (scene.realm().accuser.focus < 3) throw Error("No precision charge");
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
      () => fleetSession.scene.realm().accuser,
    );
    const sign = before.x > 361 ? -1 : 1;
    const stick = contact(1, 109 + sign * 45, 911);
    const pulse = contact(2, 638, 945);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [stick]);
    await send("touchStart", [stick, pulse]);
    const after = await page.evaluate(() => {
      fleetTick(19);
      return fleetSession.scene.realm().accuser;
    });
    assert(
      (after.x - before.x) * sign > 30,
      "the analog stick keeps flying while another finger pulses",
    );
    assert(
      after.pulses > before.pulses &&
        after.touchFly >= 0 &&
        after.touchPulse >= 0,
    );
    await send("touchEnd", []);
    const released = await page.evaluate(
      () => fleetSession.scene.realm().accuser,
    );
    assert(
      released.touchFly < 0 && released.touchPulse < 0,
      "both contacts release",
    );
    await page.setViewportSize(orientation(!wide));
    const same = await page.evaluate(() => __quest.session() === fleetSession);
    assert(same, "rotation retains the current fight");
    await page.keyboard.down("ArrowUp");
    const moved = await page.evaluate(() => {
      fleetTick(12);
      return fleetSession.scene.realm().accuser;
    });
    await page.keyboard.up("ArrowUp");
    assert(
      moved.y < released.y - 13,
      "keyboard continues to steer after rotation",
    );
    await page.keyboard.press("Space");
    const fired = await page.evaluate(() => {
      fleetTick(2);
      return fleetSession.scene.realm().accuser;
    });
    assert(fired.shots > moved.shots, "Space fires after rotation");
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "two fingers steer and pulse, rotation retains the fight",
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
