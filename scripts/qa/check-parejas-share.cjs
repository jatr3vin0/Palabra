// Exercise the real score menu without sending a share or changing the system clipboard.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");
const { resolve } = require("node:path");
const { mkdirSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const source = process.argv[2];
const modes = (process.env.MODES ||
  "unplayed,manual,copy,copy-denied,native,canceled,share-denied,unsupported,leave,rotate").split(",");
const storageKey = "pal.parejas.day.1";

async function check(browser, engine, width, height, mode) {
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(({ mode, storageKey }) => {
      if (mode !== "unplayed")
        localStorage.setItem(storageKey, JSON.stringify({
          day: Math.floor(Date.now() / 86400000), streak: 4, score: 2731, flips: 22,
        }));
      window.pendingScoreActions = [];
      const capture = (action, data) => {
        pendingScoreActions.push({ action, data, activation: navigator.userActivation?.isActive });
      };
      if (mode === "lan") return; // Exercise the browser capabilities as delivered on HTTP.
      let share, canShare, clipboard;
      if (["native", "canceled", "share-denied", "unsupported"].includes(mode)) {
        canShare = () => mode !== "unsupported";
        share = async (data) => {
          capture("share", data);
          if (mode === "canceled") throw new DOMException("Canceled", "AbortError");
          if (mode === "share-denied") throw new DOMException("Denied", "NotAllowedError");
        };
      }
      if (["copy", "copy-denied", "canceled", "unsupported"].includes(mode))
        clipboard = { writeText: async (text) => {
          capture("copy", text);
          if (mode === "copy-denied") throw new DOMException("Denied", "NotAllowedError");
        } };
      for (const [key, value] of Object.entries({ clipboard, share, canShare }))
        Object.defineProperty(navigator, key, { value, configurable: true });
    }, { mode, storageKey });

    const url = source && /^https?:\/\//.test(source) ? new URL(source) :
      pathToFileURL(resolve(source || "Palabra-Arcade.html"));
    url.searchParams.set("game", "parejas");
    url.searchParams.set("level", "1");
    await page.goto(url.href);
    await page.click("#play");
    await page.waitForFunction(() => __quest?.session()?.scene.dbg?.().cards);
    async function tap(x, y) {
      const [clientX, clientY, clear] = await page.evaluate(([x, y]) => {
        const canvas = __quest.engine.canvas, box = canvas.getBoundingClientRect();
        const clientX = box.x + x * box.width / 720;
        const clientY = box.y + y * box.height / 1000;
        return [clientX, clientY, document.elementFromPoint(clientX, clientY) === canvas];
      }, [x, y]);
      assert.ok(clear, "daily menu must receive the gesture");
      if (mobile) await page.touchscreen.tap(clientX, clientY);
      else await page.mouse.click(clientX, clientY);
    }
    await tap(283, 210);
    await tap(220, 955);
    const before = await page.evaluate((key) => ({
      record: localStorage.getItem(key),
      result: __quest.session().scene.dbg().lobby.result,
      progress: __quest.session().progress,
    }), storageKey);
    const dialog = page.getByRole("dialog", { name: "Share daily score", exact: true });
    if (process.env.SHOTS && mode === "manual") {
      mkdirSync(process.env.SHOTS, { recursive: true });
      await page.screenshot({ path: resolve(process.env.SHOTS, engine + "-" + width + "-lobby.jpg") });
    }
    await tap(345, 727);
    if (mode === "unplayed") {
      assert.equal(before.result, "");
      assert.equal(await dialog.count(), 0);
      console.log("PASS", engine, width, "no score before playing");
      return;
    }
    assert.match(before.result, /2731 pts · 22 flips · racha 4$/);
    await dialog.waitFor({ timeout: 3000 });
    if (process.env.SHOTS && mode === "manual")
      await page.screenshot({ path: resolve(process.env.SHOTS, engine + "-" + width + "-score.jpg") });
    const text = dialog.getByRole("textbox", { name: "Daily score" });
    const status = dialog.getByRole("status");
    const share = dialog.getByRole("button", { name: "Share", exact: true });
    const copy = dialog.getByRole("button", { name: "Copy", exact: true });
    assert.equal(await text.inputValue(), before.result);
    assert.ok(await text.evaluate((element) => element.readOnly));
    const selected = () => text.evaluate((element) =>
      element.selectionStart === 0 && element.selectionEnd === element.value.length);

    const press = (control) => mobile ? control.tap() : control.click();
    let expectedAction;
    if (mode === "native") {
      expectedAction = { action: "share", data: { text: before.result } };
      await press(share);
      await dialog.waitFor({ state: "detached", timeout: 3000 });
    } else if (mode === "manual" || mode === "lan" || mode === "leave" || mode === "unsupported" || mode === "rotate") {
      assert.equal(await share.count(), 0);
      if (mode !== "unsupported") assert.equal(await copy.count(), 0);
      if (mode === "lan") assert.equal(await page.evaluate(() => window.isSecureContext), false);
      await press(dialog.getByRole("button", { name: "Select text" }));
      assert.ok(await selected(), "the score should be selectable without a browser API");
      if (mode === "rotate") {
        await page.evaluate(() => { window.scoreSession = __quest.session(); });
        const rotated = { width: height, height: width };
        await page.setViewportSize(rotated);
        await page.waitForFunction(({ width, height }) =>
          innerWidth === width && innerHeight === height && __quest.session() === scoreSession, rotated);
        assert.equal(await text.inputValue(), before.result);
        const box = await dialog.boundingBox();
        assert.ok(box && box.x >= 0 && box.y >= 0 &&
          box.x + box.width <= rotated.width && box.y + box.height <= rotated.height);
      }
      if (mode === "leave") await page.evaluate(() => __quest.play("conecta", undefined, undefined, 1));
      else await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached", timeout: 3000 });
    } else {
      const native = mode === "canceled" || mode === "share-denied";
      expectedAction = native
        ? { action: "share", data: { text: before.result } }
        : { action: "copy", data: before.result };
      await press(native ? share : copy);
      if (mode === "canceled") {
        assert.ok(await share.isEnabled());
        assert.ok(await copy.isEnabled());
      } else if (mode === "copy") {
        assert.equal(await status.textContent(), "Copied");
      } else {
        assert.match(await status.textContent(), /unavailable/);
        assert.ok(await selected());
      }
      await press(dialog.getByRole("button", { name: "Close", exact: true }));
      await dialog.waitFor({ state: "detached", timeout: 3000 });
    }
    const after = await page.evaluate((key) => ({
      record: localStorage.getItem(key),
      progress: __quest.session()?.progress,
      calls: pendingScoreActions,
    }), storageKey);
    assert.equal(after.record, before.record);
    if (mode !== "leave") assert.equal(after.progress, before.progress);
    assert.deepEqual(after.calls.map(({ action, data }) => ({ action, data })),
      expectedAction ? [expectedAction] : []);
    assert.ok(after.calls.every(({ activation }) => activation !== false));
    assert.deepEqual(errors, []);
    console.log("PASS", engine, width, height, mode);
  } finally {
    await page.context().close();
  }
}

(async () => {
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390], [1280, 900]])
        for (const mode of modes) {
          try {
            await check(browser, lib.name(), width, height, mode);
          } catch (error) {
            console.error("FAIL", lib.name(), width, height, mode, error);
            process.exitCode = 1;
          }
        }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
