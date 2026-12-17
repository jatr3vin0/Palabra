// Run on the static build at port 8123. Browser hit testing matters here.
const { chromium, webkit } = require("playwright");
(async () => {
  for (const [width, height] of [
    [1280, 840],
    [390, 844],
    [375, 667],
    [844, 390],
  ]) {
    const mobile = width !== 1280,
      b = await (mobile ? webkit : chromium).launch();
    try {
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch: mobile,
        isMobile: mobile,
      });
      p.on("pageerror", (e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      for (const [x, y] of [
        [88, 920],
        [30, 870],
        [145, 970],
        [125, 907],
      ]) {
        const a = await p.evaluate(
          async ([x, y]) => {
            const q = __quest;
            q.closeAll();
            Object.assign(q.save(), { stage: 2, gender: "boy" });
            q.play("campanas", undefined, undefined, 1);
            await new Promise((r) => setTimeout(r, 240));
            const rect = q.engine.canvas.getBoundingClientRect(),
              u = rect.x + (rect.width * x) / 720,
              v = rect.y + (rect.height * y) / 1000;
            const el = document.elementFromPoint(u, v);
            return {
              u,
              v,
              el:
                el?.closest("button")?.getAttribute("aria-label") ||
                el?.tagName,
            };
          },
          [x, y],
        );

        if (mobile) await p.touchscreen.tap(a.u, a.v);
        else await p.mouse.click(a.u, a.v);
        await p.waitForFunction(() => __quest.session().scene.dbg().duo, null, {
          timeout: 2000,
        });
        if (a.el !== "CANVAS" || (await p.locator("#pal-power").isDisabled()))
          throw Error("2P blocked at " + [width, height, x, y]);
        console.log("PASS", width, height, x, y);
      }
    } finally {
      await b.close();
    }
  }
})();
