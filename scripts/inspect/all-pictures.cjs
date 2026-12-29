// Every picture of every word is asked for in the running app; one that the fingerprint guard refuses (pictos.ts) would take its word out of all games without a sound.
// Found by looking for one new word in six games, 29 Dec 2026.   node scripts/inspect/all-pictures.cjs   (QUEST_URL)
const { chromium } = require("playwright"); const U = process.env.QUEST_URL || "http://127.0.0.1:8160/";
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true }), broken = new Set(); p.on("response", (r) => { if (r.status() > 399) broken.add(r.status() + " " + r.url().slice(U.length)); });
  await p.goto(U); await p.waitForFunction(() => window.__quest); await p.waitForTimeout(800);
  const words = await p.evaluate(() => { __quest.closeAll(); return __quest.words.filter((w) => w.emoji).map((w) => [w.es, w.emoji]); });
  const lost = []; for (let i = 0; i < words.length; i += 120) { const part = words.slice(i, i + 120), gone = new Set(await p.evaluate((l) => __quest.lostPictures(l), part.map((w) => w[1]))); lost.push(...part.filter((w) => gone.has(w[1])).map((w) => w[0] + " " + w[1])); }
  console.log(words.length, "words with a picture, refused or missing:", lost.length, lost.slice(0, 30).join(", "), [...broken].slice(0, 5).join(" ")); await b.close(); process.exit(lost.length || broken.size || words.length < 3900 ? 1 : 0);
})();
