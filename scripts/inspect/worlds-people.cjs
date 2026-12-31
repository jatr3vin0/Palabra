const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.QUEST_URL || "http://127.0.0.1:8227/";
(async () => {
  const browser = await (process.env.WK ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 647 },
      hasTouch: true,
      serviceWorkers: "block",
    });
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
      assert.equal(await p.locator("[data-level]:enabled").count(), 1, "New pilot must start at mission one");
      const locked = p.locator('[data-level="12"]');
      assert(await locked.isDisabled());
      const pos = await locked.boundingBox();
      await p.touchscreen.tap(pos.x + pos.width / 2, pos.y + pos.height / 2);
      assert.equal(await p.locator('[data-level="1"]').getAttribute("aria-pressed"), "true");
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
    await station(browser, base);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

async function station(browser, url) {
  const q = await browser.newPage({
    viewport: { width: 667, height: 320 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  const errors = [];
  q.on("pageerror", e => errors.push(e.message));
  q.setDefaultTimeout(12000);
  await q.addInitScript(() => {
    window.__palDirect = 1;
  });
  await q.goto(url + "?inspect=1");
  await q.waitForFunction(() => window.__quest);
  await q.evaluate(() => {
    const g = window.__quest;
    g.fresh(12);
    g.closeAll();
    g.hub();
    g.openStation(12);
  });
  const enter = q.locator("button").filter({ hasText: /^3D/ }).first();
  await enter.waitFor();
  for (const [width, height] of [
    [667, 320],
    [375, 548],
    [741, 323],
    [393, 750],
  ]) {
    await q.setViewportSize({ width, height });
    await q.waitForTimeout(440);
    const b = await enter.boundingBox();
    const accessible = await enter.evaluate((e) => {
      const b = e.getBoundingClientRect();
      return [0.15, 0.5, 0.85].every((f) =>
        e.contains(document.elementFromPoint(b.x + b.width * 0.5, b.y + b.height * f)),
      );
    });

    assert(
      b.width >= 40 && b.height >= 38 && accessible,
      "Station 12, campaign clipped on " + width + "x" + height + " " + JSON.stringify(b),
    );
  }
  await q.evaluate(() => {
    const g = __quest,
      c = (g.save().cleared ??= {});
    for (let i = 1; i <= 10; i++) c[g.stations[12].id + "|aventura|" + i] = 3;
    g.closeAll();
  });
  await q.waitForTimeout(180);
  await q.evaluate(() => __quest.openStation(12));
  await enter.waitFor();
  assert.match(await enter.textContent(), /\b1\s*\/\s*15/, "Classic wins must not skip the 3D campaign");
  await enter.tap();
  await q.waitForSelector("#wStart");
  assert.equal(await q.locator('[data-level="1"]').getAttribute("aria-pressed"), "true");
  assert.equal(await q.locator(".wLevels button:enabled").count(), 1);
  await q.tap(".wSkyhead button:first-child");
  await q.waitForSelector('[data-game="aventura"],[data-world]');
  assert.equal(
    await q.locator("[data-world]").count(),
    0,
    "A station cannot take a child into unrestricted practice",
  );
  await q.evaluate(() => {
    const g = window.__quest,
      c = g.save().cleared;
    for (let i = 1; i <= 11; i++) c["worlds|aventura|" + i] = 2;
    g.closeAll();
  });
  await q.waitForTimeout(180);
  await q.evaluate(() => __quest.openStation(12));
  await enter.waitFor();
  assert.match(await enter.textContent(), /12\s*\/\s*15/);
  await q.evaluate(() => {
    window.samePlayerSession = 1;
  });
  await enter.tap();
  await q.waitForSelector("#wStart");
  assert.equal(
    await q.evaluate(() => window.samePlayerSession),
    1,
    "Station should not restart the app and ask who is playing again",
  );
  assert.equal(await q.locator('[data-level="12"]').getAttribute("aria-pressed"), "true");
  assert.equal(await q.locator(".wLevels button:enabled").count(), 12);
  await q.tap('.wLevels [data-level="2"]');
  assert.equal(await q.locator('.wLevels [data-level="2"]').getAttribute("aria-pressed"), "true");
  assert(await q.locator('.wLevels [data-level="13"]').isDisabled());
  await q.setViewportSize({ width: 375, height: 548 });
  await q.tap(".w3 [aria-label=Salir]");
  await q.waitForSelector('[data-game="aventura"]');
  // The ordinary stop button must enter the same renderer with its own pack.
  await q.tap('[data-game="aventura"]');
  await q.waitForFunction(() => {
    const m = document.querySelector("[data-meet]");
    if (m) {
      if (m.dataset.meet === "see") m.querySelector("[data-word]")?.click();
      if (m.dataset.meet === "find" || m.dataset.meet === "recap")
        Array.from(m.querySelectorAll("[data-find],[data-match]")).find(
          x => (x.dataset.find ?? x.dataset.match) === m.dataset.now
        )?.click();
      if (m.dataset.meet === "how") m.querySelector("[data-skip]")?.click();
    }
    return !!document.querySelector('[data-world-round="aventura"] #wAction') && __quest.session()?.def.id === 'aventura' && window.worldCheck?.().t > 0.25;
  }, null, { polling: 150, timeout: 35000 });
  assert.equal(await q.locator("#arcade-controls").count(), 0);
  await q.tap('[aria-label="Pausa"]');
  await q.getByRole("button", { name: "×", exact: true }).tap();
  await q.getByRole("button", { name: "✓", exact: true }).tap();
  await q.waitForSelector("[data-world-round]", { state: "detached" });
  await q.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  assert.deepEqual(errors, [], "No render after the station releases its WebGL context");
  await q.goto(url + "?mundos=aviones&level=15&inspect=1");
  await q.waitForSelector("#wStart");
  assert.equal(await q.locator(".wLevels [aria-pressed=true]").getAttribute("data-level"), "1");
  assert.equal(await q.locator(".wLevels button:enabled").count(), 1);
  await q.close();
  console.log("ok station entry, resume beyond level ten and return");
}
