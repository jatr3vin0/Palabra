// Seed previously taught command forms as old, missed cards. Read the
// new lesson and its rendered button. No learner decision uses this hook.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
  const out = process.env.LEARNING_OUTPUT;
  try {
    const rows = [];
    for (const [host, es, width, height] of [
      ["nieve", "lanza", 393, 750],
      ["comando", "ayuda", 741, 323],
    ]) {
      const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
      await p.waitForFunction(() => window.__quest);
      await p.waitForTimeout(1000);
      await p.mouse.click(12, 120);
      const row = await p.evaluate(
        ({ host, es }) => {
          const q = __quest,
            t = Date.now() - 86400000;
          q.fresh(0);
          q.launch(host);
          const command = q.pack().words.find((w) => w.es === es);
          if (!command) throw Error("no command in " + host);
          q.closeAll();
          q.fresh(0);
          q.save().basics = 1;
          q.save().newDay = new Date().toISOString().slice(0, 10);
          for (const w of [
            command,
            ...["derecha", "izquierda", "salta", "abre", "pan"].map((es) =>
              q.words.find((w) => w.es === es),
            ),
          ]) {
            q.study(w.id);
            Object.assign(q.card(w.id), {
              s: 1,
              lesson: [w.es],
              right: 0,
              wrong: 1,
              streak: 0,
              box: 0,
              due: t + 60000,
              last: t,
              shownAt: t,
            });
          }
          q.launch("parejas");
          const pack = q.pack(),
            matches = pack.words.filter((w) => w.es === es);
          return {
            host,
            es,
            width: innerWidth,
            id: command.id,
            gloss: command.en,
            art: command.emoji,
            returned:
              matches.length === 1 &&
              matches[0].id === command.id &&
              matches[0].emoji === command.emoji &&
              matches[0].en === command.en,
            fresh: pack.fresh.length,
          };
        },
        { host, es },
      );
      assert(row.returned && row.fresh === 0, JSON.stringify(row));
      const target = p.locator('[data-meet=recap] [data-match="' + es + '"]');
      await target.waitFor({ timeout: 15000 });
      await p.waitForTimeout(950);
      row.label = await target.getAttribute("aria-label");
      assert.equal(row.label.replace(/!$/, ""), row.gloss.replace(/!$/, ""));
      await p.screenshot({ path: out + es + ".jpg", quality: 80, type: "jpeg" });
      rows.push(row);
      console.log(row);
      await p.close();
    }
    fs.writeFileSync(out + "commands.json", JSON.stringify(rows) + "\n");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
