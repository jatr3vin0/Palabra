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
      q.play("columnas", undefined, undefined, 10);
      const c = q.session(), s = c.scene;
      Object.assign(window, {
        idolSession: c,
        idolState: () => s.realm().idol,
        idolTick: (frames) => {
          for (let i = 0; i < frames && !c.over; i++) {
            c.tick(1 / 60);
            s.update(1 / 60);
          }
        },
      });
      for (let i = 0; i < 4000 && !c.over && idolState()?.phase !== 1; i++) {
        const p = s.solve();
        if (p) s.down(p);
        idolTick(7);
      }
      for (let i = 0; i < 200 && !s.encounter(); i++) idolTick(1);
      if (c.over || idolState()?.phase !== 1) throw Error("The salt press did not open");
      return q.engine.canvas.getBoundingClientRect().toJSON();
    });
    const state = () => page.evaluate(() => idolState());
    const initial = await state();
    assert.equal(initial.piece.length, 3);
    for (let i = 0; i < 3; i++) {
      if ((await state()).piece.at(-1) === initial.hue) break;
      await page.keyboard.press("Space");
    }
    assert.equal((await state()).piece.at(-1), initial.hue);
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + bounds.width * x / 720),
      y: Math.round(bounds.top + bounds.height * y / 1000),
      radiusX: 4, radiusY: 4,
    });
    const x = initial.lane;
    const first = contact(1, 143 + (initial.x + 0.5) * 72, 340);
    const slide = contact(1, 143 + (x + 0.5) * 72, 340);
    const turn = contact(2, 360, 860);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [first]);
    await send("touchMove", [slide]);
    assert.equal((await state()).x, x, "the drag steers the actual falling group");
    await send("touchStart", [slide, turn]);
    const rotated = await state();
    assert.equal(rotated.piece[0], initial.hue, "the second thumb cycles the called hue down");
    assert.equal(rotated.mode, "place", "the second thumb does not release the drag");
    await send("touchEnd", []);
    assert.equal((await state()).mode, "fall", "releasing the first thumb drops the rotated stack");
    await page.evaluate(() => idolTick(240));
    assert.equal((await state()).sequence, 1);
    await page.setViewportSize(dimensions(!wide));
    assert(await page.evaluate(() => __quest.session() === idolSession));
    let spare = await state();
    for (let i = 0; i < 3 && spare.piece[0] !== spare.hue; i++) {
      await page.keyboard.press("ArrowUp");
      spare = await state();
    }
    assert.equal(spare.piece[0], spare.hue, "keyboard cycles the hue after the window turns");
    for (let i = 0; i < 8 && spare.x !== spare.lane; i++) {
      await page.keyboard.press(spare.x < spare.lane ? "ArrowRight" : "ArrowLeft");
      spare = await state();
    }
    assert.equal(spare.x, spare.lane);
    await page.keyboard.press("ArrowDown");
    await page.evaluate(() => idolTick(110));
    assert.equal((await state()).stageWins, 4);
    assert.deepEqual(errors, []);
    console.log(wide ? "landscape" : "portrait", "two contacts drag and cycle, keyboard completes the second salt vein after rotation");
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
