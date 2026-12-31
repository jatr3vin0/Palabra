const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 568, height: 320 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.__palDirect = 1));
    await p.goto(process.env.QUEST_URL + "?mundos=aviones&level=1&inspect=1");
    await p.waitForSelector("#wStart");
    const dims = await p.locator(".wLevels button").evaluateAll((a) =>
      a.map((b) => {
        const r = b.getBoundingClientRect();
        return Math.min(r.width, r.height);
      }),
    );
    console.log("minimum button", Math.min(...dims));
    const play = async () => {
      await p.tap("#wStart");
      for (let i = 0; i < 72; i++) {
        const state = await p.evaluate(() => {
          if (window.worldCheck) return worldCheck();
          const m = document.querySelector("[data-meet]");
          if (!m) return;
          const w = m.dataset.now;
          const a = [...m.querySelectorAll("[data-word],[data-find],[data-match],[data-skip]")].find(
            (e) => e.hasAttribute("data-skip") || [e.dataset.word, e.dataset.find, e.dataset.match].includes(w),
          );
          a?.click();
        });
        if (state?.target) return state;
        await p.waitForTimeout(425);
      }
      throw Error("no question");
    };
    const before = await play();
    await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
    await p.reload();
    await p.waitForSelector("#wStart");
    const resume = await p.locator("[data-resume=true]").count();
    console.log("saved at", before.t, "resume", resume);
    assert(resume, "No saved flight after a page eviction");
    const after = await play();
    assert.equal(after.target, before.target);
    assert.deepEqual(after.options, before.options);
    assert.equal(after.t, before.t);
    console.log("ok same question after reload");
    await p.evaluate(() =>
      document.querySelector(".wView").dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
    await p.waitForSelector("[data-recover]");
    await p.tap("[data-recover]");
    await p.waitForSelector("[data-resume=true]");
    const restored = await play();
    assert.equal(restored.t, before.t);
    assert.equal(restored.target, before.target);
    console.log("ok same mission on graphics recovery");
    assert(Math.min(...dims) >= 44);
    console.log("ok landscape touch size");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
