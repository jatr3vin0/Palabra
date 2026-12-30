// The upper row of a game from its VERY FIRST moment: the first game after opening, full armor, golden hour. The row was fitted a frame after the notice came in, and while the first game loads
// that was a third of a second in which it reached 37 to 106 pixels over the edge (29 Dec 2026; w2-notices was green only at the second try).
// node scripts/inspect/hud-first.cjs   (QUEST_URL)
const { chromium, webkit } = require("playwright"); (async () => { let bad = 0, n = 0;
  for (const E of process.env.CHROMIUM ? [chromium] : [chromium, webkit]) { const b = await E.launch();
    for (const [w, h, id] of [[360, 640, "justa"], [741, 323, "misiles"], [320, 525, "zona"], [667, 300, "calle"], [430, 790, "campanas"], [375, 560, "aviones"]]) {
      const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), p = await c.newPage();
      await p.addInitScript(() => localStorage.setItem("palabra.quest.engage.v1", JSON.stringify({ v: 1, words: {}, goldenUntil: Date.now() + 90000 }))); await p.goto(process.env.QUEST_URL); await p.waitForFunction(() => window.__quest);
      await p.evaluate((id) => { window.__seen = { looks: 0, worst: 0, notice: 0 };
        const look = () => { const row = document.querySelector("[data-goal]")?.parentElement; if (row && getComputedStyle(row).visibility !== "hidden") { __seen.looks++; if (row.querySelector("[data-arcade-notices]")?.childElementCount) __seen.notice++;
          for (const e of row.children) { const r = e.getBoundingClientRect(); if (r.width) __seen.worst = Math.max(__seen.worst, Math.round(r.right - innerWidth), Math.round(-r.left)); } } requestAnimationFrame(look); }; look(); // at every picture the phone paints
        const q = __quest; q.closeAll(); q.learn(0); Object.assign(q.save(), { gender: "girl", stage: 3, gear: Object.fromEntries(["helmet", "breastplate", "sword", "belt", "shoes", "shield"].map((k) => [k, 8])) });
        const bank = q.words.filter((x) => x.emoji && x.es.length <= 9).slice(0, 12); for (const x of bank) for (let i = 0; i < 3; i++) q.study(x.id); q.launch(id, bank, undefined, 10, true, false, q.backpack(bank, 30)); }, id);
      await p.waitForFunction(() => __seen.notice > 5, null, { timeout: 30000 }).catch(() => {}); const s = await p.evaluate(() => __seen), ok = s.notice > 5 && s.worst <= 1; n++; if (!ok) bad++;
      console.log(ok ? "ok   " : "BAD  ", E.name(), `${w}x${h}`, id, `${s.looks} looks, ${s.notice} with the notice, ${s.worst > 1 ? s.worst + " pixels over the edge" : "never over the edge"}`); await c.close(); }
    await b.close(); }
  console.log(n, "first games,", bad, "bad"); process.exit(bad ? 1 : 0); })();
