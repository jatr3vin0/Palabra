// Real time and production assets. No game hooks or generated player state.
const { webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await webkit.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 548 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const shot = async (tag) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + "/six-" + tag + ".png", scale: "css" });
    };
    await p.addInitScript(() => {
      delete CanvasRenderingContext2D.prototype.roundRect;
    });
    await p.goto(process.env.QUEST_URL + "?prueba=6");
    const save = () =>
      p.evaluate(() =>
        Object.entries(localStorage).filter(([key]) => /quest|mastery|keep|player|engage|chest/i.test(key)),
      );
    await p.waitForSelector("[data-begin]");
    const before = await save();
    // A separate, unopened history must survive a hide even before Start.
    const intact = await p.evaluate(() => {
      const key = "palabra.quest.events.v1";
      const earlier = JSON.stringify([{ k: "session-end", t: Date.now(), b: 32 }]);
      const previous = localStorage.getItem(key);
      localStorage.setItem(key, earlier);
      window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      const kept = localStorage.getItem(key) === earlier;
      if (previous === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous);
      return kept;
    });
    assert(intact, "Closing an unopened game erased the previous event log");
    // Visibility and pagehide are separate on iOS. A player present on
    // the device but never opened here must not get a partial backup.
    const copied = await p.evaluate(async () => {
      const key = "palabra.quest.save.v1";
      const previous = localStorage.getItem(key);
      const marker = localStorage.getItem("familia.best1");
      localStorage.setItem(key, JSON.stringify({ v: 1, gender: "girl", coins: 51, route: 4 }));
      try {
        Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
        await new Promise((resolve) => setTimeout(resolve, 500));
        return localStorage.getItem("familia.best1") !== marker;
      } finally {
        delete document.visibilityState;
        document.dispatchEvent(new Event("visibilitychange"));
        if (previous === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous);
      }
    });
    assert(!copied, "Created a backup for a player the phone test never opened");
    await shot("start");
    const start = Date.now();
    await p.tap("[data-begin]");
    for (const [i, label] of ["Flight", "Pinball", "Race", "Jungle", "Maze", "Boss"].entries()) {
      await p.waitForFunction(
        (name) => document.querySelector(".testBar b")?.textContent.startsWith(name),
        label,
        { timeout: 88000 },
      );
      await p.waitForTimeout(1800);
      await shot(i);
      if (!i) {
        await p.evaluate(() =>
          window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })),
        );
        const time = await p.locator(".testBar strong").innerText();
        await p.waitForTimeout(1500);
        assert.deepEqual(await save(), before, "save changed on page hide");
        assert.equal(await p.locator(".testBar strong").innerText(), time);
        await p.evaluate(() =>
          window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
        );
      }
      await p.waitForSelector(".wRadio .wChoices button", { timeout: 14000 });
      await shot(i + "-radio");
      console.log("ok", label, Math.round((Date.now() - start) / 1000));
    }
    await p.waitForSelector("[data-report]", { timeout: 82000 });
    await shot("end");
    const elapsed = Date.now() - start;
    assert(elapsed >= 360000 && elapsed < 440000, "Unexpected duration " + elapsed);
    const report = p.locator("[data-report]");
    const table = await report.innerText();
    console.log(table);
    assert.equal(await report.locator("tbody tr").count(), 6);
    assert.equal(
      await report.locator(".warn").evaluateAll((nodes) => nodes.filter((n) => !Number(n.innerText)).length),
      0,
    );
    assert.match(table, /42 questions/);
    assert.match(table, /Auto turns 3\/3/);
    assert.match(table, /Pauses 1/);
    assert.match(table, /Missing art 0/);
    assert.deepEqual(await save(), before, "campaign writes");
    for (const [width, height] of [
      [375, 548],
      [320, 460],
      [667, 320],
      [568, 276],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      assert(
        await report.evaluate(
          (el) =>
            el.scrollHeight <= el.clientHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1 &&
            el.getBoundingClientRect().bottom <= innerHeight + 1,
        ),
        "report cropped at " + width,
      );
    }
    await p.reload();
    await p.waitForSelector("[data-report]");
    assert.match(await report.innerText(), /42 questions/);
    assert.deepEqual(errors, []);
    console.log("complete", elapsed);
  } finally {
    await b.close();
  }
})();
