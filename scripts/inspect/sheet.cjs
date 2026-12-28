// Contact sheets to look at: every game in the middle of a level with full armor. OUT=<folder> VIEW=l|p LEVEL=5 node scripts/inspect/sheet.cjs [game ...]   (then join the pictures as you like)
const { chromium } = require("playwright"); const OUT = process.env.OUT || "/tmp", l = process.env.VIEW !== "p", LV = +(process.env.LEVEL || 5);
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: l ? { width: 741, height: 323 } : { width: 393, height: 750 }, isMobile: true, hasTouch: true }), p = await c.newPage(); const err = []; p.on("pageerror", (e) => err.push(e.message));
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900);
  await p.evaluate(() => { const s = window.__quest.save(); s.gender = "girl"; s.stage = 3; s.gear = Object.fromEntries(["helmet", "breastplate", "sword", "belt", "shoes", "shield"].map((g) => [g, 8])); });
  const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => window.__quest.games);
  for (const g of games) { await p.evaluate(([g, v]) => { const q = window.__quest; q.closeAll(); q.play(g, q.words.filter((w) => w.emoji).slice(100, 160), undefined, v); }, [g, LV]); await p.waitForTimeout(5200); await p.screenshot({ path: `${OUT}/${g}.jpg`, type: "jpeg", quality: 82 }); }
  console.log(games.length, "pictures", err.join(" | ")); await b.close(); })();
