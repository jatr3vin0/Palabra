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
      let seed = 713 * 31 + 10 * 427 + "burbujas".length;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("burbujas", undefined, undefined, 10);
      const c = q.session(), s = c.scene;
      Object.assign(window, {
        foamSession: c,
        foamState: () => s.realm().foam,
        foamTick: (frames) => {
          for (let i = 0; i < frames && !c.over; i++) {
            c.tick(1 / 60);
            s.update(1 / 60);
          }
        },
      });
      for (let i = 0; i < 4000 && !c.over && foamState()?.phase !== 0; i++) {
        const p = s.solve();
        if (p) {
          s.down(p);
          if (p.to) s.move(p.to);
          s.up(p.to || p);
        }
        foamTick(7);
      }
      for (let i = 0; i < 200 && !s.encounter(); i++) foamTick(1);
      if (c.over || foamState()?.phase !== 0) throw Error("The foam anchor room did not open");
      Math.random = previous;
      return q.engine.canvas.getBoundingClientRect().toJSON();
    });
    const state = () => page.evaluate(() => foamState());
    const initial = await state();
    assert.notEqual(initial.loaded, initial.hue, "the called shot starts in the reserve");
    const adjust = () => page.evaluate(() => {
      foamSession.scene.hint();
      const { aim, player } = foamState();
      const theta = Math.atan2(aim.y - 765, aim.x - player);
      const horizontal = Math.cos(theta), vertical = Math.sin(theta);
      const edge = horizontal >= 0 ? (680 - player) / horizontal : (40 - player) / horizontal;
      const reach = Math.min(edge, (765 - 239) / -vertical);
      return { x: player + reach * horizontal, y: 765 + reach * vertical };
    });
    const p = await adjust();
    assert(p.y < 720 && p.y > 218, "the projected ray yields a real touch aim");
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + bounds.width * x / 720),
      y: Math.round(bounds.top + bounds.height * y / 1000),
      radiusX: 4, radiusY: 4,
    });
    const first = contact(1, p.x, p.y);
    const swap = contact(2, 75, 858);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [first]);
    const aimed = await state();
    await send("touchStart", [first, swap]);
    const queued = await state();
    assert.equal(queued.loaded, queued.hue, "the second thumb swaps the loaded bubble");
    assert.equal(queued.live, false, "changing ammo does not release the first aim");
    assert.equal(queued.player, aimed.player, "the second contact leaves the cannon fixed");
    await send("touchEnd", []);
    assert((await state()).live, "releasing the controlling contact fires");
    await page.evaluate(() => foamTick(160));
    assert.equal((await state()).opened, 1, "the two-finger shot hit the bank anchor");
    await page.setViewportSize(dimensions(!wide));
    assert(await page.evaluate(() => __quest.session() === foamSession));
    await adjust();
    await page.keyboard.press("Space");
    assert((await state()).live, "keyboard can fire after rotation");
    await page.evaluate(() => foamTick(100));
    assert.equal((await state()).opened, 2, "the keyboard shot cuts the next cluster");
    assert.deepEqual(errors, []);
    console.log(wide ? "landscape" : "portrait", "two contacts aim and swap, then keyboard fires after rotation");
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
