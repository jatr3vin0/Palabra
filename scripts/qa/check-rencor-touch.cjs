const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const dimensions = (wide) => wide ? { width: 844, height: 390 } : { width: 390, height: 844 };

async function trial(browser, wide) {
  const page = await browser.newPage({ viewport: dimensions(wide), isMobile: true, hasTouch: true });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const bounds = await page.evaluate(() => {
      const q = __quest;
      q.closeAll();
      cancelAnimationFrame(q.engine.raf);
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      const previous = Math.random;
      let seed = 713 * 31 + 10 * 427 + "pildoras".length;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("pildoras", undefined, undefined, 10);
      const c = q.session(), s = c.scene;
      Object.assign(window, {
        rencorSession: c,
        rencorState: () => s.realm().rencor,
        rencorTick: (frames) => {
          for (let i = 0; i < frames && !c.over; i++) {
            c.tick(1 / 60);
            s.update(1 / 60);
          }
        },
      });
      for (let i = 0; i < 4000 && !c.over && rencorState()?.phase !== 0; i++) {
        const p = s.solve();
        if (p) s.down(p);
        rencorTick(7);
      }
      for (let i = 0; i < 200 && !s.encounter(); i++) rencorTick(1);
      if (c.over || rencorState()?.phase !== 0) throw Error("The paired treatment room did not open");
      Math.random = previous;
      return q.engine.canvas.getBoundingClientRect().toJSON();
    });
    const state = () => page.evaluate(() => rencorState());
    const initial = await state();
    assert.equal(initial.colors.length, 2);
    await page.keyboard.press("ArrowUp");
    assert.equal((await state()).rot, 1);
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + bounds.width * x / 720),
      y: Math.round(bounds.top + bounds.height * y / 1000),
      radiusX: 4, radiusY: 4,
    });
    const x = initial.lane + 1;
    const first = contact(1, 133 + (initial.x + 0.5) * 51, 332);
    const slide = contact(1, 133 + (x + 0.5) * 51, 332);
    const turn = contact(2, 268, 860);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [first]);
    await send("touchMove", [slide]);
    assert.equal((await state()).x, x, "the first contact steers the physical dose");
    await send("touchStart", [slide, turn]);
    const rotated = await state();
    assert.equal(rotated.rot, 2, "the other thumb rotates the linked dose");
    assert.equal(rotated.flight, -1, "the second contact does not release the pill");
    await send("touchEnd", []);
    assert((await state()).flight >= 0, "releasing the first contact drops the pill");
    await page.evaluate(() => rencorTick(155));
    assert.equal((await state()).completed, 1);
    await page.setViewportSize(dimensions(!wide));
    assert(await page.evaluate(() => __quest.session() === rencorSession));
    let spare = await state();
    for (let i = 0; i < 4 && spare.rot !== 2; i++) {
      await page.keyboard.press("ArrowUp");
      spare = await state();
    }
    assert.equal(spare.rot, 2, "rotation from the keyboard survives changing display orientation");
    const next = spare.lane + 1;
    for (let i = 0; i < 9 && spare.x !== next; i++) {
      await page.keyboard.press(spare.x < next ? "ArrowRight" : "ArrowLeft");
      spare = await state();
    }
    assert.equal(spare.x, next);
    await page.keyboard.press("ArrowDown");
    await page.evaluate(() => rencorTick(100));
    assert.equal((await state()).completed, 2);
    assert.deepEqual(errors, []);
    console.log(wide ? "landscape" : "portrait", "two contacts drag and turn, keyboard completes the second linked cure after rotation");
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
