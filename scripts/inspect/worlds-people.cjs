const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.QUEST_URL || "http://127.0.0.1:8227/";
(async () => {
  const browser = await (process.env.WK ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 647 }, hasTouch: true, serviceWorkers: "block" });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(11000);
    await p.goto(base + "?mundos=all");
    await p.locator("[data-name]").fill("Luz");
    await p.tap("[data-name-done]");
    await p.tap('[data-animal="gato"]');
    await p.waitForSelector("[data-pilgrim],.wGallery");
    assert.equal(await p.locator("[data-pilgrim]").count(), 2, "No pilgrim chosen before first campaign");
    await p.tap('[data-pilgrim="girl"]');
    await p.tap(".pal-start .pal-next");
    await p.waitForSelector("[data-world]");
    assert.equal(await p.locator("[data-world]").count(), 18);
    for (const [w, h] of [
      [375, 647],
      [667, 320],
      [1024, 1366],
      [1366, 1024],
      [1280, 720],
      [430, 932],
    ]) {
      await p.setViewportSize({ width: w, height: h });
      await p.tap('[data-world="aviones"]');
      assert.equal(await p.locator("[data-level]").count(), 15);
      await p.tap('[data-level="12"]');
      await p.waitForTimeout(260);
      const crop = await p.evaluate(() =>
        [...document.querySelectorAll(".w3 button")]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.left < 0 ||
              r.top < 0 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              r.width < 28 ||
              r.height < 28
            );
          })
          .map((e) => e.textContent),
      );
      assert.deepEqual(crop, []);
      await p.tap(".wSkyhead button");
      console.log("ok", w, h);
    }
    await p.waitForTimeout(650);
    await p.reload();
    await p.waitForSelector('[data-player="1"]');
    await p.tap('[data-player="1"]');
    await p.waitForSelector('[data-world="aviones"]');
    assert.deepEqual(errors, []);
    console.log("ok player reload");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
