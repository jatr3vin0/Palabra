// Chromium trusted touch contacts against the shipped clock controls.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function trial(browser, wide) {
  const orientation = (landscape) =>
    landscape ? { width: 844, height: 390 } : { width: 390, height: 844 };
  const page = await browser.newPage({
    viewport: orientation(wide),
    isMobile: true,
    hasTouch: true,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const bounds = await page.evaluate(() => {
      const q = __quest;
      q.closeAll();
      const e = q.engine;
      cancelAnimationFrame(e.raf);
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      const originalRandom = Math.random;
      let seed = 713 * 31 + 10 * 427 + "crucigrama".length;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      q.play("crucigrama", undefined, undefined, 10);
      const c = q.session(),
        scene = c.scene;
      window.libraryTick = (frames) => {
        for (let i = 0; i < frames && !c.over; i++) {
          c.tick(1 / 60);
          scene.update(1 / 60);
        }
      };
      for (let i = 0; i < 2500 && !c.over && !scene.realm().censor; i++) {
        const prize = scene.solve();
        if (prize) scene.down(prize);
        libraryTick(8);
      }
      Math.random = originalRandom;
      if (!scene.realm().censor)
        throw Error("The native mission did not reach the Censor");
      window.librarySession = c;
      libraryTick(340);
      return e.canvas.getBoundingClientRect().toJSON();
    });
    const contact = (id, x, y) => ({
      id,
      x: Math.round(bounds.left + (bounds.width * x) / 720),
      y: Math.round(bounds.top + (bounds.height * y) / 1000),
      radiusX: 4,
      radiusY: 4,
    });
    const initial = await page.evaluate(
      () => librarySession.scene.realm().censor,
    );
    const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    for (const letter of initial.clues[0].text) {
      if (letter !== "Ñ") await page.keyboard.press("Key" + letter);
      else {
        const n = alphabet.indexOf(letter);
        const p = contact(3, 53 + (n % 9) * 76, 816 + Math.floor(n / 9) * 46);
        await page.touchscreen.tap(p.x, p.y);
      }
    }
    const copied = await page.evaluate(
      () => librarySession.scene.realm().censor,
    );
    assert.equal(
      copied.copies,
      1,
      "keyboard seals the authentic first crossword line",
    );
    const nextClue = contact(3, 35 + (1.5 * 650) / copied.clues.length, 209);
    await page.touchscreen.tap(nextClue.x, nextClue.y);
    const floor = copied.clues[0].slots[0],
      tile = copied.tiles[floor];
    const walk = contact(1, tile.x, tile.y);
    const letter = contact(2, 53, 816);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [walk]);
    await send("touchStart", [walk, letter]);
    const after = await page.evaluate(() => {
      libraryTick(20);
      return librarySession.scene.realm().censor;
    });
    assert.equal(
      after.at,
      floor,
      "first contact walks onto the completed type",
    );
    assert(
      after.which === 1 && after.cursor === 1,
      "second contact enters exactly one letter on the other clue",
    );
    await send("touchEnd", [walk]);
    await send("touchEnd", []);
    await page.setViewportSize(orientation(!wide));
    assert(
      await page.evaluate(() => __quest.session() === librarySession),
      "rotation preserves the library",
    );
    const key = ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"][
      after.tiles[after.at].links.indexOf(initial.origin)
    ];
    await page.keyboard.press(key);
    const finish = await page.evaluate(() => {
      libraryTick(20);
      return librarySession.scene.realm().censor;
    });
    assert.equal(
      finish.at,
      initial.origin,
      "keyboard movement survives rotation",
    );
    assert.deepEqual(errors, []);
    console.log(
      wide ? "landscape" : "portrait",
      "two contacts move and type, rotation keeps the library",
    );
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
