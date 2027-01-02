// Use the built player and ordinary taps. No saved state, shortcuts or fixture controls.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function play() {
  const browser = await chromium.launch(
    process.env.PAL_METAL
      ? { channel: "chromium", args: ["--enable-gpu", "--use-angle=metal"] }
      : { args: ["--enable-unsafe-swiftshader"] },
  );
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 667, height: 331 },
    });
    const errors = [];
    p.on("console",m=>{if (m.type()==="error" && /shader|webgl.*error|computed radius is nan/i.test(m.text())) errors.push(m.text().slice(0,250))});
    p.on("pageerror", (e) => errors.push(e.message));
    const q = (s) => p.locator(s).first();
    await p.goto(
      new URL("/?inmersivo=1", process.env.QUEST_URL || "http://127.0.0.1:5387")
        .href,
    );
    await q(".sw-intro .sw-cta").tap();
    await q(".ci-help").waitFor();
    await q(".sw-pause").tap();
    const economy=q("[data-power-mode]");
    assert.equal(await economy.count(),1,"low-end mode is reachable from pause");
    await economy.tap();
    assert.equal(await economy.getAttribute("aria-pressed"),"true");
    await q(".sw-paused .sw-cta").tap();
    await p.waitForFunction(()=>document.querySelector(".sw canvas")?.width<=667);
    await q(".ci-help").tap();
    await q(".ci-listen").tap();
    const failures = [];
    for (const [width, height] of [
      [667, 331],
      [320, 454],
      [375, 548],
      [430, 932],
      [1024, 768],
      [1280, 720],
      [812, 375],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(340);
      const m = await q(".ci-streets").boundingBox();
      const b = await q(".ci-head button").boundingBox();
      if (
        !m ||
        Math.min(m.width, m.height) < 150 ||
        Math.abs(m.width - m.height) > 1 ||
        !b ||
        b.y < 0 ||
        b.y + b.height > height ||
        b.x + b.width > width
      )
        failures.push("map at " + [width, height] + " " + JSON.stringify(m));
    }
    console.log("map", failures.length ? failures : "seven screen shapes");
    await q(".ci-head button").tap();
    await p.keyboard.down("w");
    await q(".ci-interact").waitFor();
    await p.keyboard.up("w");
    await q(".ci-interact").tap();
    assert.match(await q(".ci-head").textContent(),/La vela/);
    await q(".ci-options [data-help]").tap();
    await q(".ci-op").tap();
    await q(".ci-head button").tap();
    assert.equal(await q(".ci-interact").count(),0,"no empty candle prompt");
    await p.keyboard.down("w");
    await q(".sw-foe-life").waitFor();
    await p.keyboard.up("w");
    const f = await q(".sw-foe-life").boundingBox();
    const w = await q(".sw-use").boundingBox();
    assert(w && f);
    if (
      w.y < f.y + f.height &&
      w.y + w.height > f.y &&
      w.x < f.x + f.width &&
      w.x + w.width > f.x
    )
      failures.push("word overlaps enemy health");
    assert.deepEqual([...failures, ...errors], []);
    console.log("ok hint map is readable and reachable");
    console.log("ok the active power leaves the health bar visible");
    await p.reload();
    await q(".sw-continue").tap();
    await q(".sw-foe-life").waitFor();
    assert.deepEqual(errors, []);
    await q(".sw-pause").tap();
    assert.equal(await economy.getAttribute("aria-pressed"),"true","remember across reload");
    await economy.tap();
    assert.equal(await economy.getAttribute("aria-pressed"),"false");
    await q(".sw-paused .sw-cta").tap();
    await q(".sw-foe-life").waitFor();
    await p.keyboard.down("Shift");
    await q(".sw-pop-block").waitFor();
    await p.keyboard.up("Shift");
    await p.keyboard.press("Space");
    await p.waitForFunction(()=>document.querySelector(".sw-foe-life")?.getAttribute("aria-valuenow")==="1");
    assert.deepEqual(errors,[]);
    console.log("ok interrupted fight continues");
  } finally {
    await browser.close();
  }
}
play().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
