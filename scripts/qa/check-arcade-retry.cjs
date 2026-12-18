// Point PREVIEW at the standalone arcade menu. Keep the real animation clock
// running and include the first accepted input in the time after a defeat.
const preview = process.env.PREVIEW || "http://127.0.0.1:8137/";
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  for (const [lib, w, h] of [
    [chromium, 1280, 840],
    [webkit, 390, 844],
    [webkit, 844, 390],
  ]) {
    const b = await lib.launch();
    try {
      const mobile = lib === webkit,
        p = await b.newPage({
          viewport: { width: w, height: h },
          hasTouch: mobile,
          isMobile: mobile,
        });
      p.setDefaultTimeout(5500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      for (const game of ["gemas", "conecta"]) {
        const link = new URL(preview);
        link.searchParams.set("game", game);
        link.searchParams.set("level", "6");
        await p.goto(link.href, { timeout: 20000 });
        await p.waitForFunction(
          () => window.__quest && !document.querySelector("#play").disabled,
        );
        const press = async (selector) =>
          mobile ? p.tap(selector) : p.click(selector);
        await press("#play");
        await p.waitForFunction(() => window.__quest.session()?.level === 6);
        for (let k = 0; k < 5; k++) {
          await p.evaluate(() => {
            const c = (window.old = __quest.session());
            window.startLoss = performance.now();
            for (let i = 0; i < 14 && !c.over; i++) c.hurt(300, 430);
            if (!c.over) throw Error("loss");
          });
          const btn = p.locator("[data-quick-retry]");
          await btn.waitFor({ state: "visible" });
          const gap = await btn.innerText();
          await press("[data-quick-retry]");
          await p.waitForFunction(
            () =>
              __quest.session() &&
              __quest.session() !== old &&
              __quest.session().level === 6,
          );
          const pt = await p.evaluate((game) => {
            const rect = __quest.engine.canvas.getBoundingClientRect(),
              t = performance.now() - startLoss;
            const [x, y] = game === "gemas" ? [89, 872] : [122, 207];
            const px = rect.x + (rect.width * x) / 720,
              py = rect.y + (rect.height * y) / 1000;
            return {
              px,
              py,
              t,
              canvas:
                document.elementFromPoint(px, py) === __quest.engine.canvas,
            };
          }, game);
          assert.ok(pt.canvas, JSON.stringify(pt));
          if (mobile) await p.touchscreen.tap(pt.px, pt.py);
          else await p.mouse.click(pt.px, pt.py);
          const result = await p.evaluate((game) => {
            const d = __quest.session().scene.dbg();
            return {
              elapsed: performance.now() - startLoss,
              accepted: game === "gemas" ? d.x < 2 : d.duel,
            };
          }, game);
          console.log(
            JSON.stringify({
              browser: lib.name(),
              w,
              game,
              k,
              gap,
              ready: pt.t,
              ...result,
            }),
          );
          assert.ok(gap.length > 15);
          assert.ok(result.accepted);
          assert.ok(result.elapsed < 1000, "retry exceeded a second");
        }
      }
      assert.deepEqual(errors, []);
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
