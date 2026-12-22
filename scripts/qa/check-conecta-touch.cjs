// Trusted mobile input through Chromium, including real pointer-capture loss.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const file = process.argv[2];
const base = file
  ? pathToFileURL(resolve(file)).href
  : process.env.QUEST_URL || "http://127.0.0.1:8123/";
const size = (wide) =>
  wide ? { width: 844, height: 390 } : { width: 390, height: 844 };

async function trial(browser, wide, level, mode) {
  const page = await browser.newPage({
    viewport: size(wide),
    isMobile: true,
    hasTouch: true,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const url = new URL(base);
    url.searchParams.set("game", "conecta");
    url.searchParams.set("level", level);
    await page.goto(url.href);
    if (file || process.env.STANDALONE) await page.tap("#play");
    await page.waitForFunction(() => window.__quest);
    if (!file && !process.env.STANDALONE)
      await page.evaluate((level) => {
        const q = window.__quest;
        q.closeAll();
        Object.assign(q.save(), { gender: "boy", stage: 2 });
        q.play("conecta", undefined, undefined, level);
      }, level);
    await page.waitForFunction(() => {
      const canvas = __quest.engine.canvas,
        box = canvas.getBoundingClientRect();
      return (
        __quest.session()?.scene.dbg?.().route &&
        document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        ) === canvas
      );
    });
    await page.evaluate(() => {
      window.circuitSession = __quest.session();
      window.circuitPointers = [];
      window.circuitConfetti = [];
      const fx = circuitSession.fx;
      const confetti = fx.confetti.bind(fx);
      fx.confetti = (amount) => {
        circuitConfetti.push(amount);
        confetti(amount);
      };
      __quest.engine.canvas.addEventListener("pointerdown", (event) => {
        if (event.isTrusted) circuitPointers.push(event.pointerId);
      });
    });
    const session = await page.context().newCDPSession(page);
    const send = async (type, ...touchPoints) => {
      await session.send("Input.dispatchTouchEvent", { type, touchPoints });
      // CDP can coalesce touch moves issued well inside one frame.
      if (type === "touchMove") await page.waitForTimeout(70);
    };
    async function finishInterrupted(points, firstContact) {
      try {
        await send("touchMove", ...points);
        await send("touchEnd");
      } catch (error) {
        if (!/Must send a TouchStart first/.test(error.message)) throw error;
        // Some viewport changes cancel the native contacts. Deliver a stale
        // move and up anyway so the scene also proves it rejects late events.
        await page.evaluate(({ points, firstContact }) => {
          const canvas = __quest.engine.canvas;
          for (const [i, { x, y }] of points.entries()) {
            const pointerId = circuitPointers[firstContact + i];
            for (const type of ["pointermove", "pointerup"])
              canvas.dispatchEvent(new PointerEvent(type, {
                pointerId, pointerType: "touch", bubbles: true,
                clientX: x, clientY: y,
              }));
          }
        }, { points, firstContact });
      }
    }
    const state = () => page.evaluate(() => {
      const c = __quest.session();
      const { route, n, held, twin, paths } = c.scene.dbg();
      return {
        route, n, held, twin, paths, progress: c.progress, lives: c.lives,
        coins: c.extraCoins, confetti: circuitConfetti,
        sameSession: c === circuitSession,
        box: __quest.engine.canvas.getBoundingClientRect().toJSON(),
      };
    });
    const point = ({ box, n }, cell, id) => ({
      x: Math.round(box.x + ((40 + ((cell % n) + 0.5) * 640 / n) * box.width) / 720),
      y: Math.round(box.y + ((260 + (Math.floor(cell / n) + 0.5) * 640 / n) * box.height) / 1000),
      id,
      radiusX: 5,
      radiusY: 5,
    });
    const initial = await state();
    const [a, b] = initial.route;
    const first = (i, geometry = initial) => point(geometry, a[i], 1);
    const second = (i) => point(initial, b[i], 2);
    const advance = async (route, makePoint, start = 1) => {
      for (let i = start; i < route.length; i++)
        await send("touchMove", makePoint(i));
    };

    await send("touchStart", first(0));
    if (mode === "pair") {
      await send("touchStart", second(0));
      assert.equal((await state()).held, 2);
      for (let i = 1; i < Math.max(a.length, b.length); i++) {
        await send("touchMove",
          first(Math.min(i, a.length - 1)),
          second(Math.min(i, b.length - 1)),
        );
      }
      const paired = await state();
      assert.equal(paired.twin, 1);
      assert.equal(paired.progress, 2);
      assert.ok(paired.coins >= initial.coins + 4);
      assert.ok(paired.confetti.includes(720));
    } else if (mode === "ignored") {
      await send("touchStart", second(0));
      assert.equal((await state()).held, 1);
      await send("touchMove", first(1), second(1));
      await page.evaluate(() => {
        const canvas = __quest.engine.canvas;
        canvas.releasePointerCapture(circuitPointers[1]);
      });
      assert.deepEqual((await state()).paths[1], []);
      await advance(a, first, 2);
      assert.equal((await state()).progress, 1);
    } else if (mode === "lost" || mode === "cancel") {
      await send("touchStart", second(0));
      await send("touchMove", first(1), second(1));
      const laying = await state();
      assert.equal(laying.held, 2);
      const interrupted = second(b.length - 1);
      await page.evaluate(({ mode, interrupted }) => {
        const canvas = __quest.engine.canvas;
        const pointerId = circuitPointers[1];
        if (mode === "lost") canvas.releasePointerCapture(pointerId);
        else canvas.dispatchEvent(new PointerEvent("pointercancel", {
          pointerId, pointerType: "touch", bubbles: true,
          clientX: interrupted.x, clientY: interrupted.y,
        }));
      }, { mode, interrupted });
      // A move on the former owner flushes lostpointercapture in Chromium.
      await send("touchMove", first(1), second(2));
      const surviving = await state();
      assert.equal(surviving.held, 1);
      assert.deepEqual(surviving.paths[1], laying.paths[1]);
      assert.equal(surviving.progress, 0);
      for (let i = 2; i < a.length; i++)
        await send("touchMove", first(i), second(2));
      assert.equal((await state()).progress, 1, JSON.stringify((await state()).paths));
      assert.equal((await state()).twin, 0);
    } else if (mode === "rotate-pair") {
      await send("touchStart", second(0));
      await send("touchMove", first(1), second(1));
      const laying = await state();
      assert.equal(laying.held, 2);
      await page.setViewportSize(size(!wide));
      await page.waitForFunction(() => __quest.session().scene.dbg().held === 0);
      const geometry = await state();
      await finishInterrupted([first(2, geometry), point(geometry, b[2], 2)], 0);
      const interrupted = await state();
      assert.ok(interrupted.sameSession);
      assert.deepEqual(interrupted.paths, laying.paths);
      assert.equal(interrupted.progress, 0);
      // Resume the first cable even when the second was selected before rotation.
      for (const [i, route] of [a, b].entries()) {
        const resume = (j) => point(interrupted, route[j], i + 3);
        const tip = laying.paths[i].length - 1;
        await send("touchStart", resume(tip));
        await advance(route, resume, tip + 1);
        await send("touchEnd");
      }
      assert.equal((await state()).progress, 2);
      assert.equal((await state()).twin, 0);
    } else {
      await advance(a, first);
      await send("touchEnd");
      assert.equal((await state()).progress, 1);
      await send("touchStart", second(0));
      await send("touchMove", second(1));
      const laying = await state();
      assert.equal(laying.held, 1);
      if (mode === "rotate") {
        await page.setViewportSize(size(!wide));
        await page.waitForFunction(({ width, height }) =>
          innerWidth === width && innerHeight === height, size(!wide));
      } else {
        await page.evaluate(() => window.dispatchEvent(new Event("palabra:pause")));
      }
      const geometry = await state();
      await finishInterrupted([point(geometry, b[2], 2)], 1);
      const interrupted = await state();
      assert.equal(interrupted.held, 0);
      assert.ok(interrupted.sameSession);
      assert.deepEqual(interrupted.paths, laying.paths);
      assert.equal(interrupted.progress, laying.progress);
      assert.equal(interrupted.lives, laying.lives);
      const resume = (i) => point(interrupted, b[i], 3);
      const tip = laying.paths[1].length - 1;
      await send("touchStart", resume(tip));
      await advance(b, resume, tip + 1);
      await send("touchEnd");
      assert.equal((await state()).progress, 2);
    }
    if (["pair", "lost", "cancel", "ignored"].includes(mode)) await send("touchEnd");
    const finished = await state();
    assert.equal(finished.held, 0);
    assert.equal(finished.lives, initial.lives);
    assert.deepEqual(errors, []);
    console.log("PASS", mode, level, wide ? "landscape" : "portrait");
  } finally {
    await page.context().close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const wide of [false, true])
      for (const [level, mode] of [
        [8, "pair"], [8, "lost"], [8, "cancel"], [8, "rotate"], [8, "rotate-pair"], [8, "pause"],
        [1, "ignored"], [1, "rotate"],
      ]) {
        try {
          await trial(browser, wide, level, mode);
        } catch (error) {
          console.error("FAIL", mode, level, wide ? "landscape" : "portrait", error);
          process.exitCode = 1;
        }
      }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
