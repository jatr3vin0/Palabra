// Keep one finger down across an announcement. The child steers only by dragging.
const { webkit } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await require("./browser.cjs").launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 393, height: 668 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await page.waitForFunction(() => window.__quest);
    await page.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      q.save().gender = "boy";
      q.learn(0);
      q.play("aviones");
      cancelAnimationFrame(q.engine.raf);
    });
    let failed = 0;
    for (const wide of [false, true]) {
      await page.setViewportSize(wide ? { width: 741, height: 323 } : { width: 393, height: 668 });
      for (let level = 1; level <= 10; level++) {
        await page.evaluate((level) => window.__quest.play("aviones", undefined, undefined, level), level);
        await page.waitForTimeout(180);
        const v = await page.evaluate(() => {
          const e = window.__quest.engine,
            c = e.session,
            s = c.scene,
            g = e.g;
          e.gate = null;
          const draw = () => {
            g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
            s.draw(g);
          };
          const send = (type, x, y) => {
            const b = e.canvas.getBoundingClientRect();
            e.canvas.dispatchEvent(
              new PointerEvent("pointer" + type, {
                bubbles: true,
                pointerType: "touch",
                pointerId: 8,
                buttons: type === "up" ? 0 : 1,
                clientX: b.left + b.width * x,
                clientY: b.top + b.height * y,
              }),
            );
          };
          const step = (n) => {
            for (let i = 0; i < n; i++) {
              c.tick(1 / 60);
              s.update(1 / 60);
              c.fx.update(1 / 60);
              if (i % 6 === 0) draw();
            }
            draw();
          };
          draw();
          s.act?.();
          step(30);
          send("down", 0.46, 0.72);
          for (let i = 0; i < 100 && !s.dbg().drop; i++) {
            send("move", 0.36, 0.73);
            step(6);
          }
          const a = s.dbg();
          send("move", 0.8, 0.76);
          step(28);
          const b = s.dbg();
          send("move", 0.19, 0.7);
          step(32);
          const d = s.dbg();
          const waiting = s.listening?.();
          send("cancel", 0.2, 0.7);
          step(2);
          return {
            drop: a.drop,
            x: [a.x, b.x, d.x].map(Math.round),
            t: [a.t, b.t, d.t].map((x) => +x.toFixed(3)),
            waiting,
            held: c.ptr.down,
          };
        });
        if (process.env.SHOTS && level === 1)
          await page.screenshot({ path: process.env.SHOTS + "/" + (wide ? "l" : "p") + "-drag.jpg" });
        const ok =
          v.drop &&
          v.x[1] > v.x[0] + 65 &&
          v.x[2] < v.x[1] - 65 &&
          v.t[2] > v.t[0] + 0.25 &&
          !v.held &&
          !v.waiting;
        if (!ok) failed++;
        console.log(JSON.stringify({ wide, level, ok, ...v }));
      }
    }
    assert.deepEqual(errors, []);
    assert.equal(failed, 0);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
