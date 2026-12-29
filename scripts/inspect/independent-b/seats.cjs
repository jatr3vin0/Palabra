// No access to prompts, artwork identities or audio in the decision rule.
// A correct tap or the visible hand after a miss reveals only a screen location.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const out = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium" });
  try {
    const p = await browser.newPage({
      viewport: { width: 393, height: 750 },
      hasTouch: true,
      isMobile: true,
      timezoneId: "UTC",
    });
    await p.goto("http://127.0.0.1:8218/");
    await p.waitForFunction(() => window.__quest);
    await p.waitForTimeout(850);
    await p.mouse.click(12, 120);
    const setup = await p.evaluate(() => {
      const q = __quest;
      q.fresh(2);
      q.save().newDay = new Date().toISOString().slice(0, 10);
      q.launch("parejas");
      const pack = q.pack();
      return [pack.words.length, pack.fresh.length, pack.words.every((w) => !!w.emoji)];
    });
    console.log(setup);
    if (setup[0] !== 12 || setup[1] !== 0) throw Error("Requires a 12-word review");
    const history = [],
      rows = [];
    for (let i = 0; i < 12; i++) {
      const root = p.locator('[data-meet=recap][data-step="' + i + '"]');
      await root.waitFor({ timeout: 10000 });
      await p.waitForTimeout(1350);
      if (i === 6) await p.screenshot({ path: out + "seats.jpg", type: "jpeg", quality: 76 });
      const seat = i < 6 ? 0 : history[i - 6];
      await root.locator("[data-match]").nth(seat).tap({ force: true });
      await p.waitForFunction(
        (step) =>
          !!document.querySelector("[data-correction]") ||
          !document.querySelector('[data-meet=recap][data-step="' + step + '"]'),
        i,
        { timeout: 6500 },
      );
      const correction = await p.evaluate(() =>
        [...document.querySelectorAll("[data-match]")].findIndex((e) => e.querySelector("[data-correction]")),
      );
      if (correction >= 0) await root.locator("[data-match]").nth(correction).tap();
      history.push(correction >= 0 ? correction : seat);
      // Inspect grade after decision, separate from the player's history.
      const result = await p.evaluate(() => {
        const q = __quest,
          pack = q.pack(),
          [es, answer] = [...pack.first].at(-1) ?? [];
        if (!es) return {};
        const c = q.card(pack.find(es).id);
        return { n: pack.first.size, es, ...answer, challenge: c.challenge, ear: c.ear };
      });
      rows.push({ step: i + 1, seat, correction, ...result });
      console.log(i, seat, correction, result.n, result.right, result.challenge);
    }
    fs.writeFileSync(out + "seats.json", JSON.stringify({ setup, rows }, null, 2) + "\n");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
