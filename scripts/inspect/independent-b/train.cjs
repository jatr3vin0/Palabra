// Isolate the opening train at stop three. Optional --wagons adds a separate visual game policy.
const { chromium } = require("playwright"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium" });
  const out = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
  try {
    const p = await b.newPage({ viewport: process.env.WIDE ? {width:741,height:323} : { width: 393, height: 750 }, isMobile: true, hasTouch: true });
    await p.goto("http://127.0.0.1:8218/");
    await p.waitForFunction(() => window.__quest);
    await p.waitForTimeout(950);
    await p.mouse.click(15, 90);
    const entry = await p.evaluate(() => {
      const q = __quest;
      q.fresh(0);
      Object.assign(q.save(), { route: 2, basics: 1 });
      q.launch("frases");
      const pack = q.pack();
      return {
        forms: pack.words.map((w) => [w.es, w.en, w.emoji]),
        lines: pack.sentences.map((a) => a.line.es),
      };
    });
    const experiment = process.argv.includes("--wagons"),
      seen = [];
    for (let i = 0; i < 24; i++) {
      await p.waitForTimeout(1400);
      const x = await p.evaluate(() => {
        const el = document.querySelector("[data-meet]");
        return {
          phase: el?.dataset.meet,
          word: el?.dataset.now,
          text: document.body.innerText.slice(0, 115),
          game: __quest.session()?.def.id,
        };
      });
      console.log(x.phase, x.word, x.game);
      seen.push(x);
      if (x.phase === "see") {
        if (x.word === "tengo")
          if (!experiment) await p.screenshot({ path: out + "tengo.jpg", type: "jpeg", quality: 77 });
        if (await p.locator("[data-word]").count())
          await p
            .locator("[data-word]")
            .first()
            .tap({ force: true, timeout: 700 })
            .catch(() => {});
      }
      if (x.phase === "find") {
        if (x.word === "tengo")
          if (!experiment) await p.screenshot({ path: out + "meaning.jpg", type: "jpeg", quality: 77 });
        const opt = p.locator('[data-find="' + x.word + '"]');
        if (await opt.count()) await opt.tap({ force: true, timeout: 700 }).catch(() => {});
      }
      if (!x.phase && x.game === "frases") {
        await p.waitForTimeout(2900);
        if (!experiment) await p.screenshot({ path: out + "train.jpg", type: "jpeg", quality: 78 });
        entry.goal = await p.evaluate(() => __quest.session().goal);
        break;
      }
    }
    if (!entry.goal) throw Error("Missing train");
    if (experiment) {
      const r = await p.evaluate(require("./wagons.cjs"));
      console.log(r.correct, r.wrong, r.marks.slice(0, 6), r.grades);
      fs.writeFileSync(out + "wagons.json", JSON.stringify(r) + "\n");
      return;
    }
    fs.writeFileSync(out + "train.json", JSON.stringify({ entry, seen }, null, 2) + "\n");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
