const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");

async function check(engine, width, height) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => (window.__palDirect = 1));
    await page.goto(process.env.QUEST_URL + "?mundos=aviones&level=1&inspect=1&fps=1");
    await page.tap("#wStart");
    await page.waitForFunction(
      () => {
        if (window.worldCheck) return true;
        const m = document.querySelector("[data-meet]");
        if (!m) return false;
        const w = m.dataset.now;
        [...m.querySelectorAll("[data-word],[data-find],[data-match],[data-skip]")]
          .find(
            (e) =>
              e.hasAttribute("data-skip") || [e.dataset.word, e.dataset.find, e.dataset.match].includes(w),
          )
          ?.click();
        return false;
      },
      null,
      { polling: 260, timeout: 40000 },
    );
    const rect = await page.locator("#yoke,.wGrip").first().boundingBox();
    assert(
      rect.width >= 133 && rect.height >= 55,
      "The flight pad shrank to " + rect.width + " by " + rect.height,
    );
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    const snap = () => page.evaluate(() => worldCheck());
    const before = await snap();
    const cdp = engine === chromium ? await page.context().newCDPSession(page) : null;
    const touch = (type, px, other) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: px ? [{ id: 1, x: px, y }, ...(other ? [other] : [])] : [],
      });
    const move = (px) => (cdp ? touch("touchMove", px) : page.mouse.move(px, y));
    if (cdp) await touch("touchStart", x + 46);
    else {
      await move(x + 46);
      await page.mouse.down();
    }
    await page.waitForFunction((start) => worldCheck().x > start + 0.6, before.x, { timeout: 2500 });
    if (cdp) {
      const a = await page.locator("#wAction").boundingBox();
      const finger = { id: 2, x: a.x + a.width / 2, y: a.y + a.height / 2 };
      await touch("touchStart", x + 46, finger);
      assert((await snap()).controls.fire);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [finger] });
      assert(!(await snap()).controls.fire);
    }
    await move(width * 0.74);
    const right = (await snap()).x;
    await move(width * 0.74 - 65);
    await page.waitForFunction((from) => worldCheck().x < from - 0.4, right, { timeout: 2500 });
    await move(width * 0.74);
    await page.waitForFunction(() => document.querySelector("#yoke").dataset.turn === "right", null, {
      timeout: 1800,
    });
    if (cdp) await touch("touchCancel");
    else await page.mouse.up();
    await page.waitForFunction(() => document.querySelector("#yoke").dataset.turn === "");
    await page.waitForTimeout(180);
    const stopped = (await snap()).x;
    await page.waitForTimeout(180);
    assert(Math.abs((await snap()).x - stopped) < 0.04, "still moving after release");
    await checkThumb(page);
    assert.deepEqual(errors, []);
    console.log("ok", engine.name(), width, height, "reversal, capture and stop");
  } finally {
    await browser.close();
  }
}
async function checkThumb(page) {
  // A compass painted on top of the canvas used to count as a tap on the
  // bottom-left corner of the maze, even on the upper edge of the control.
  await page.goto(process.env.QUEST_URL);
  await page.waitForFunction(() => window.__quest);
  await page.evaluate(async () => {
    const scores = (__quest.save().cleared ??= {});
    for (let i = 1; i < 8; i++) scores["worlds|laberinto|" + i] = 2;
    await __quest.copyNow();
  });
  await page.goto(process.env.QUEST_URL + "?mundos=laberinto&level=8&inspect=1&fps=1");
  await page.waitForSelector("#wStart");
  assert.equal(await page.locator(".wLevels [aria-pressed=true]").getAttribute("data-level"), "8");
  await page.tap("#wStart");
  await page.waitForFunction(
    () => {
      if (window.worldCheck) return true;
      const m = document.querySelector("[data-meet]");
      if (!m) return false;
      [...m.querySelectorAll("[data-word],[data-find],[data-match],[data-skip]")]
        .find(
          (el) =>
            el.hasAttribute("data-skip") ||
            [el.dataset.word, el.dataset.find, el.dataset.match].includes(m.dataset.now),
        )
        ?.click();
      return false;
    },
    null,
    { polling: 250, timeout: 40000 },
  );
  const pad = await page.locator("#yoke,.wGrip").first().boundingBox();
  const x = pad.x + pad.width / 2,
    y = pad.y + pad.height / 2;
  await page.mouse.move(x, pad.y + 8);
  await page.mouse.down();
  const controls = () => page.evaluate(() => window.worldCheck().controls);
  const up = await controls();
  assert(!up.aim && up.z < -0.6 && Math.abs(up.x) < 0.05, "Maze compass did not steer up");
  await page.mouse.move(pad.x + pad.width - 5, y);
  assert((await controls()).x > 0.5, "Maze compass failed to turn");
  await page.mouse.up();
  const rest = await controls();
  assert(!rest.aim && !rest.x && !rest.z, "Maze compass stuck");
}

(async () => {
  await check(chromium, 375, 548);
  await check(webkit, 667, 320);
})();
