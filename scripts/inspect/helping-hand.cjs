// the helping hand in all 55 games: lost once -> one heart more, twice -> two, never three; the board shows them
const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 375, height: 560 }, hasTouch: true }), p = await x.newPage(); p.setDefaultTimeout(40000); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest?.save); const ids = await p.evaluate(() => { const q = __quest, s = q.save(); s.gender = "girl"; for (let i = 0; i < 6; i++) q.learn(i); q.closeAll(); return q.games; }); let bad = 0;
  for (const id of ids) { const got = []; for (const n of [0, 1, 2]) { got.push(await p.evaluate(async ([id, n]) => { const q = __quest, s = q.save(); s.fell = n ? { [id]: n } : {}; q.closeAll(); id === "aventura" ? q.pickLevel(0, 0) : q.play(id); await new Promise((r) => setTimeout(r, 350)); const c = q.session(); return c ? c.lives : null; }, [id, n])); }
    if (!(got[1] === got[0] + 1 && got[2] === got[0] + 2)) { bad++; console.log(id, got.join(" → ")); } }
  console.log(ids.length, "games,", bad, "without the help", errs.slice(0, 3)); await b.close(); process.exit(bad || errs.length || !ids.length ? 1 : 0); })();
