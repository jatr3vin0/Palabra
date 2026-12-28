/**
 * Which paintings does every level of every game really draw in its first seconds? 55 games x 10 levels.
 *   QUEST_URL=... node scripts/inspect/level-art.cjs [out.json]      -> src/quest/data/levelart.json {game: ["bg/x bg/y", ... one per level]} (land and ground only)
 * ahead.ts fetches the land of the level he plays next, so that a game keeps its painted land on a day without signal. Run it again after a new world or a new level.
 */
const { chromium } = require("playwright"), fs = require("fs"), F = require("./family-year.cjs"), U = process.env.QUEST_URL, OUT = process.argv[2] || "src/quest/data/levelart.json";
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true }); await x.addInitScript(F.hands, F.VOICES);
  await x.addInitScript(() => { const P = CanvasRenderingContext2D.prototype, d = P.drawImage, c = P.createPattern, see = (im) => { const m = im?.src && /\/hero\/(bg\/[^?]+)\.webp/.exec(im.src); if (m && im.complete && im.naturalWidth) (window.drawn ??= new Set()).add(m[1]); };
    P.drawImage = function (im, ...a) { see(im); return d.call(this, im, ...a); }; P.createPattern = function (im, ...a) { see(im); return c.call(this, im, ...a); }; });
  const p = await x.newPage(); await p.goto(U + "favicon.png"); await p.evaluate(() => { sessionStorage.T0 = String(Date.UTC(2027, 0, 9, 16)); sessionStorage.seed = "5"; });
  const open = async () => { await p.goto(U); for (let i = 0; i < 300 && !(await p.evaluate(() => !!window.__quest)); i++) await p.waitForTimeout(100); await p.evaluate(() => { const q = __quest; q.save().gender = "boy"; q.save().route = 2; for (let i = 0; i < 6; i++) q.learn(i); q.closeAll(); }); };
  await open();
  const games = process.env.ONLY ? process.env.ONLY.split(",") : await p.evaluate(() => __quest.games.filter((g) => !g.startsWith("examen"))), out = {}, none = [];
  for (const g of games) { out[g] = []; await open(); // a new page for every game: the ground is painted once and kept
    for (let level = 1; level <= 10; level++) {
      let seen = [];
      for (let again = 0; again < 2 && !seen.length; again++) { if (again) await open(); // the ground is painted once and kept: a level that shows nothing is asked again in a new page
        await p.evaluate(([g, l]) => { __quest.closeAll(); __quest.hub(); fam.run(300); window.drawn = new Set(); __quest.play(g, undefined, undefined, l); fam.run(400); }, [g, level]);
        for (let i = 0, same = 0; i < 40 && same < 4; i++) { await p.waitForTimeout(60); const now = await p.evaluate(() => { fam.run(500); return [...(window.drawn ?? [])]; }); same = now.length && now.length === seen.length ? same + 1 : 0; seen = now; }
      }
      if (!seen.length) none.push(g + " " + level); out[g].push(seen.sort().join(" "));
    } console.log(g, out[g].map((s) => s.replaceAll("bg/", "")).join(" | "));
  }
  fs.writeFileSync(OUT, JSON.stringify(process.env.ONLY && fs.existsSync(OUT) ? { ...JSON.parse(fs.readFileSync(OUT, "utf8")), ...out } : out)); console.log(Object.keys(out).length, "games,", none.length, "levels without a painted land:", none.join(", ")); await b.close();
})();
