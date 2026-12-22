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
      q.play("bloques", undefined, undefined, 10);
      const c = q.session(), s = c.scene;
      Object.assign(window, {
        forgeSession: c,
        forgeState: () => s.realm().forge,
        forgeTick: (frames) => {
          for (let i = 0; i < frames && !c.over; i++) {
            c.tick(1 / 60);
            s.update(1 / 60);
          }
        },
      });
      for (let i = 0; i < 4000 && !c.over && forgeState()?.chapter !== 1; i++) {
        const p = s.solve();
        if (p) s.down(p);
        forgeTick(7);
      }
      for (let i = 0; i < 200 && !s.encounter(); i++) forgeTick(1);
      if (c.over || forgeState()?.chapter !== 1) throw Error("Ash forge did not open");
      return q.engine.canvas.getBoundingClientRect().toJSON();
    });
    const state = () => page.evaluate(() => forgeState());
    const initial = await state();
    assert.equal(initial.kind, 0);
    assert.equal(initial.angle, 0);
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + bounds.width * x / 720),
      y: Math.round(bounds.top + bounds.height * y / 1000),
      radiusX: 4, radiusY: 4,
    });
    const x = initial.ports[initial.target][0];
    const first = contact(1, 148 + (initial.x + 0.5) * 53, 320);
    const slide = contact(1, 148 + (x + 0.5) * 53, 320);
    const turn = contact(2, 216, 866);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [first]);
    await send("touchMove", [slide]);
    assert.equal((await state()).x, x, "the drag owns the active piece");
    await send("touchStart", [slide, turn]);
    const rotated = await state();
    assert.equal(rotated.angle, 1, "the other thumb turns the dragged bar");
    assert.equal(rotated.drop, -1, "the second thumb does not release the drag");
    await send("touchEnd", []);
    assert((await state()).drop >= 0, "releasing the first thumb drops the rotated bar");
    await page.evaluate(() => forgeTick(130));
    assert((await state()).charged);
    await page.setViewportSize(dimensions(!wide));
    assert(await page.evaluate(() => __quest.session() === forgeSession));
    await page.keyboard.press("ArrowUp");
    let spare = await state();
    assert.equal(spare.angle, 1, "desktop key rotates after the window turns");
    const other = spare.ports[1 - spare.target][0];
    for (let i = 0; i < 8 && spare.x !== other; i++) {
      await page.keyboard.press(spare.x < other ? "ArrowRight" : "ArrowLeft");
      spare = await state();
    }
    assert.equal(spare.x, other);
    await page.keyboard.press("ArrowDown");
    await page.evaluate(() => forgeTick(80));
    const done = await state();
    assert(done.rows > spare.rows && done.racksCleared === spare.racksCleared + 1);
    assert.deepEqual(errors, []);
    console.log(wide ? "landscape" : "portrait", "two contacts drag and turn, keyboard continues the same rack after rotation");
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
