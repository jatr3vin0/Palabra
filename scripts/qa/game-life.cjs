// Real elapsed time on the production frame loop. Run with SHOTS=<dir> and 1-4 JOBS.
const { chromium, devices } = require("playwright");
const { play, roster } = require("./game-contract.cjs");
const assert = require("node:assert/strict");
async function run(browser, id, level, fresh = false) {
  const page = await browser.newPage({ ...devices["iPhone 14 Pro"], deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + id + "-L" + level + "-" + name + ".png" });
  };
  try {
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    await page.touchscreen.tap(8, 700);
    await page.evaluate((fresh) => {
      const q = window.__quest;
      Object.assign(q.save(), { gender: "boy" });
      q.closeAll();
      q.play("carriles");
      window.sessionPrototype = Object.getPrototypeOf(q.session());
      if (!fresh) {
        q.unlockAll();
        window.packs = { normal: q.session().pool().slice(0, 100) };
      }
    }, fresh);
    const playRun = async (test, replay = false) => {
      const result = await page.evaluate(play, { id, level, test, replay, fresh, realtime: true, pack: "normal" });
      console.log(JSON.stringify({ id, level, test, replay, fresh, ...result }));
      assert(result.pass);
    };
    const exit = async () => {
      await page.locator('[aria-label="Salir"]').tap();
      await page.waitForFunction(
        () => document.body.dataset.screen !== "play" && !document.querySelector("#arcade-controls"),
      );
    };
    const loss = playRun("D");
    loss.catch(() => {});
    await page.waitForFunction(() => __quest.session().wrong > 0, null, { timeout: 60000 });
    await page.waitForTimeout(120);
    await shot(fresh ? "fresh" : "wrong");
    await loss;
    if (!fresh) {
      await page
        .getByText(/Otra vez/)
        .first()
        .waitFor();
      await shot("loss");
      await playRun("A", true);
    }
    await exit();
    if (!fresh) {
      await page.evaluate(() => __quest.closeAll());
      await playRun("A");
      await page
        .getByText(/Otra vez/)
        .first()
        .waitFor();
      await shot("win");
      // The phone sampler forces a loss, so only a real win reveals this overlay.
      const open = page.getByRole("button", { name: "Abrir", exact: true });
      if (await open.isVisible()) {
        assert.equal(await page.getByText(/Tap to open it|A chest!|Camp chest!/).count(), 0);
        await open.tap();
        await page
          .getByText(/¡Genial!/)
          .first()
          .waitFor();
        await shot("reward");
        assert.equal(
          await page
            .getByText(/^(Common|Rare|Golden|A piece of armor!|Golden moment!|Ink|Card crafted|Miles)$/)
            .count(),
          0,
        );
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
(async () => {
  const ids = process.argv.slice(2);
  assert(ids.length && ids.every((x) => roster.includes(x)));
  const browser = await chromium.launch();
  const jobs = ids.flatMap((id) => [[id, 1, true], ...[1, 5, 10].map((l) => [id, l])]);
  try {
    await Promise.all(
      Array.from({ length: Math.min(4, Number(process.env.JOBS || 1)) }, async () => {
        while (jobs.length) {
          const job = jobs.shift();
          try {
            await run(browser, ...job);
          } catch (e) {
            console.error(job, e);
            process.exitCode = 1;
          }
        }
      }),
    );
  } finally {
    await browser.close();
  }
})();
