// Check the separate road renderer as well as the general arcade loop.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
async function roads(engine) {
  const browser = await engine.launch();
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: "block" });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => {
      __quest.fresh(40);
      __quest.save().basics = 1;
      __quest.closeAll();
      window.roadClock = () => {
        const d = __path.run.debug();
        return [d.s.t, d.s.n, d.s.lives, d.s.awarded, d.playTime()];
      };
    });
    for (let k = 0; k < Number(process.argv[2] || 40); k++) {
      await p.evaluate((k) => {
        window.was = window.__path;
        __quest.path(k);
      }, k);
      await p.waitForFunction(() => window.__path && __path !== window.was && !!__path.run.debug().s);
      const action = ["blur", "pagehide", "hide"][k % 3];
      const start = await p.evaluate((action) => {
        window.roadEvent = (what) => {
          if (what === "blur" || what === "focus") window.dispatchEvent(new Event(what));
          else if (what.startsWith("page")) window.dispatchEvent(new PageTransitionEvent(what, { persisted: true }));
          else {
            const hidden = what === "hide";
            Object.defineProperties(document, {
              hidden: { value: hidden, configurable: true },
              visibilityState: { value: hidden ? "hidden" : "visible", configurable: true },
            });
            document.dispatchEvent(new Event("visibilitychange"));
          }
        };
        roadEvent(action);
        return roadClock();
      }, action);
      await p.waitForTimeout(300);
      await p.evaluate(
        (action) => roadEvent(action === "blur" ? "focus" : action === "pagehide" ? "pageshow" : "show"),
        action,
      );
      await p.setViewportSize(k % 2 ? { width: 375, height: 548 } : { width: 667, height: 320 });
      await p.waitForTimeout(120);
      const stop = await p.evaluate(() => roadClock()),
        b = p.locator('[data-path] button[aria-label="Seguir"]');
      assert(
        await b.isVisible(),
        engine.name() + " " + (k + 1) + " " + action + " missing resume " + JSON.stringify({ start, stop }),
      );
      assert.deepEqual(stop, start);
      await b.tap();
      await b.waitFor({ state: "hidden" });
      await p.waitForFunction(
        (st) => {
          const a = roadClock();
          return a[0] !== st[0] || a[4] !== st[4] || __path.run.state().cards || __path.run.state().busy;
        },
        start,
        { timeout: 4000 },
      );
      console.log("ok", engine.name(), k + 1, action);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) await roads(engine);
  console.log("roads returned");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
