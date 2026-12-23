// Verify the two physical controls on the mounted phone UI, including a
// early fire press before the tower has reached the crosshair.
const { webkit, chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.BROWSER === "chromium" ? chromium : webkit).launch();
  try {
    for (const level of [1, 5, 10]) {
      const p = await browser.newPage({ ...devices["iPhone 14 Pro"], deviceScaleFactor: 1 });
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => !!window.__quest);
      await p.evaluate((level) => {
        const q = window.__quest;
        q.save().gender = "boy";
        q.save().stage = 2;
        q.closeAll();
        for (let i = 0; i < 3; i++) q.learn(i);
        q.play("zona", undefined, undefined, level);
      }, level);
      const fire = p.locator('#arcade-controls[data-game="zona"] button[data-dir="up"]');
      await fire.tap(); // dismiss the animated demo
      await p.waitForFunction(() => window.__quest.session().scene.dbg().signal);
      if (level === 1) {
        await p.waitForSelector('#arcade-controls button[data-dir="up"][data-ready]', { timeout: 6000 });
        await p.waitForTimeout(4500);
        assert.equal(await p.evaluate(() => window.__quest.session().progress), 0);
      }
      const lane = await p.evaluate(() => {
        const { signal } = window.__quest.session().scene.dbg();
        return signal.options.indexOf(signal.target);
      });
      if (lane !== 1)
        await p.locator('#arcade-controls button[data-dir="' + (lane === 0 ? "left" : "right") + '"]').tap();
      await fire.tap();
      await p.waitForFunction(() => window.__quest.session().progress === 1, undefined, { timeout: 6000 });
      const result = await p.evaluate(() => {
        const s = window.__quest.session();
        return { level: s.level, verdict: s.scene.dbg().relays.map((r) => r.verdict || "") };
      });
      assert.equal(result.level, level);
      assert.equal(result.verdict[lane], "✓");
      console.log("PASS", level, lane);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
