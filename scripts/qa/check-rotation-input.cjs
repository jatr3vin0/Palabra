const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const portrait = { width: 390, height: 844 };
const landscape = { width: 844, height: 390 };
const waitForLayout = (page) => page.evaluate(() => new Promise((resolve) =>
  requestAnimationFrame(() => requestAnimationFrame(resolve))));
const pointEvent = (page, events) => page.evaluate((events) => {
  const canvas = __quest.engine.canvas;
  const rect = canvas.getBoundingClientRect();
  for (const { type, pointerId, x, y } of events) canvas.dispatchEvent(new PointerEvent(type, {
    pointerId, pointerType: "touch", bubbles: true, buttons: type === "pointerup" ? 0 : 1,
    clientX: rect.x + rect.width * x / 720, clientY: rect.y + rect.height * y / 1000,
  }));
}, events);

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: portrait, isMobile: true, hasTouch: true });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const file = process.env.QUEST_FILE;
      const url = file ? pathToFileURL(file) : new URL(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      if (file) url.search = "?game=aventura&level=1";
      await page.goto(url.href);
      if (file) await page.locator("#play").tap();
      await page.waitForFunction(() => !!window.__quest);
      const games = await page.evaluate(() => {
        const q = window.__quest;
        cancelAnimationFrame(q.engine.raf);
        q.closeAll();
        Object.assign(q.save(), { stage: 2, gender: "boy", muted: true });
        q.engine.canvas.setPointerCapture = () => {};
        return q.games;
      });
      for (const [index, id] of (process.argv.length > 2 ? process.argv.slice(2) : games).entries()) {
        const level = 1 + index % 10;
        await page.evaluate(({ id, level }) => {
          const q = window.__quest;
          q.closeAll();
          if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
          else q.play(id, undefined, undefined, level);
          window.rotationSession = q.session();
          q.engine.g.setTransform(q.engine.scale * q.engine.dpr, 0, 0, q.engine.scale * q.engine.dpr, 0, 0);
          rotationSession.scene.draw(q.engine.g);
          if (rotationSession.scene.panelOpen?.()) rotationSession.scene.down({ x: 360, y: 968 });
        }, { id, level });
        await waitForLayout(page);
        for (const [start, end] of [[portrait, landscape], [landscape, portrait]]) {
          if (id === "neon") {
            await pointEvent(page, [
              { type: "pointerdown", pointerId: 10, x: 226, y: 850 },
              { type: "pointerdown", pointerId: 11, x: 642, y: 850 },
            ]);
            assert.equal(await page.evaluate(() => {
              const state = rotationSession.scene.dbg();
              return state.mx > 0.8 && state.dx > 0.8;
            }), true, "Both sticks should be held");
          }
          await page.evaluate(() => {
            const q = window.__quest;
            q.engine.keys.add("ArrowRight");
            q.engine.dpadHeld.add("down");
            q.engine.ptr.down = true;
            window.spanishBefore = [rotationSession.progress, rotationSession.wrong, rotationSession.lives];
          });
          await page.setViewportSize({ width: start.width - 4, height: start.height - 4 });
          await waitForLayout(page);
          assert.ok(await page.evaluate(() => __quest.engine.keys.has("ArrowRight")), "Same-orientation resize should preserve this hold");
          await page.setViewportSize(end);
          await waitForLayout(page);
          const reset = () => page.evaluate((id) => {
            const q = window.__quest, c = q.session(), d = c.scene.dbg?.();
            return {
              same: c === rotationSession,
              keys: q.engine.keys.size,
              pad: q.engine.dpadHeld.size,
              pointerDown: q.engine.ptr.down,
              held: id === "neon" ? Math.hypot(d.mx, d.my, d.dx, d.dy) : 0,
              grade: [c.progress, c.wrong, c.lives],
              before: window.spanishBefore,
            };
          }, id);
          const result = await reset();
          console.log(JSON.stringify({ browser: engine.name(), id, level, start: start.width, end: end.width, ...result }));
          assert.ok(result.same);
          assert.equal(result.keys + result.pad + result.held, 0, "Rotation left input active");
          assert.equal(result.pointerDown, false, "Rotation left the canvas pointer held");
          assert.deepEqual(result.grade, result.before);
          if (id === "neon") {
            await pointEvent(page, [
              { type: "pointermove", pointerId: 10, x: 180, y: 835 },
              { type: "pointermove", pointerId: 11, x: 560, y: 835 },
              { type: "pointerup", pointerId: 10, x: 180, y: 835 },
              { type: "pointerup", pointerId: 11, x: 560, y: 835 },
            ]);
            assert.equal((await reset()).held, 0, "Stale contacts revived a held stick");
            await pointEvent(page, [
              { type: "pointerdown", pointerId: 12, x: 226, y: 850 },
              { type: "pointerdown", pointerId: 13, x: 642, y: 850 },
            ]);
            assert.ok((await reset()).held > 1, "Fresh contacts should steer and aim");
            await pointEvent(page, [
              { type: "pointerup", pointerId: 12, x: 226, y: 850 },
              { type: "pointerup", pointerId: 13, x: 642, y: 850 },
            ]);
            assert.equal((await reset()).held, 0, "Releasing the new contacts clears both sticks");
          }
        }
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
