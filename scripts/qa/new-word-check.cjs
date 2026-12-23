// A new player knows no words. Being wrong again and again must still end the game: one free miss, then a heart each.
// Usage: node new-word-check.cjs [ids]  env LEVELS=1,10
const { chromium } = require("playwright");
const URL = process.env.QUEST_URL || "http://127.0.0.1:8123/", LEVELS = (process.env.LEVELS || "1,10").split(",").map(Number);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__quest);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => __quest.games); let bad = 0, n = 0;
  await p.evaluate(() => { __quest.save().gender = "boy"; });
  for (const id of ids) for (const level of LEVELS) {
    const r = await p.evaluate(([id, level]) => { const q = __quest; q.closeAll(); id === "aventura" ? q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4) : q.play(id, undefined, undefined, level);
      const c = q.session(), start = c.lives, out = []; for (let i = 0; i < 6 && !c.over && c.lives > 0; i++) { c.round(3, { speak: false }); c.answer(false, 360, 400); out.push(c.lives); } return { start, out }; }, [id, level]);
    n++; const ok = r.out[r.out.length - 1] === 0 && r.out.length <= r.start + 1; if (!ok) { bad++; console.log("FAIL", id, level, JSON.stringify(r)); }
  }
  console.log(n - bad + "/" + n + " passed"); await b.close(); process.exitCode = bad ? 1 : 0;
})();
