// THE PLATES OF ONE QUESTION LOOK ALIKE (29 Dec 2026). A word without a painting ("tuyo", "tengo") is asked with its meaning. Two faults were in all games that open with the backpack, and the game
// tests never saw them because they play without it: the plate showed the Spanish word itself (Deletrea: the word to be spelled), or it was the only written plate among paintings.
// Every game opens the way a player opens it (one backpack), the first word asked has no painting: looks at every plate for some seconds, at a new word (stage 1) and at a known one (stage 3).
//   node scripts/inspect/no-giveaway.cjs [game ...]      VIEW=p|l  LEVEL=5  OUT=<folder for photos>  QUEST_URL
const { chromium } = require("playwright"), fs = require("node:fs"); const U = process.env.QUEST_URL || "http://127.0.0.1:8160/", V = process.env.VIEW || "p", L = +(process.env.LEVEL || 5), OUT = process.env.OUT;
const size = V === "l" ? { width: 741, height: 323 } : { width: 393, height: 750 };
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: size, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await p.goto(U); await p.waitForFunction(() => window.__quest); await p.waitForTimeout(800); let bad = 0, looked = 0;
  const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => __quest.games.filter((g) => !/^(examen|exam)/.test(g) && g !== "frases" && g !== "aventura")); // Frases builds sentences; Aventura opens its map of worlds
  for (const g of games) for (const known of [0, 3]) {
    const about = await p.evaluate(({ g, known, L }) => {
      const q = __quest; q.closeAll(); q.fresh(24); const fits = (w) => w.es.length <= 9 && !/ /.test(w.es) && w.st <= 24 && w.st > 6, no = q.words.filter((w) => !w.emoji && fits(w) && /^[a-zñáéíóú]+$/i.test(w.es)), yes = q.words.filter((w) => w.emoji && fits(w));
      const pick = (l, n, from) => { const o = []; for (let i = 0; o.length < n && i < l.length; i++) { const w = l[(from + i * 7) % l.length]; if (!o.some((x) => x.id === w.id || x.en === w.en)) o.push(w); } return o; };
      const at = q.games.indexOf(g), first = no[(at * 5 + known) % no.length], words = [first, ...pick(yes, 9, at * 11), ...pick(no.filter((w) => w !== first && w.en !== first.en), 2, at * 3)];
      for (const w of words) for (let i = 0; i < known; i++) q.study(w.id);
      const pk = q.backpack(words, 14); pk.missed.add(first.es); q.launch(g, undefined, undefined, L, true, false, pk); window.first0 = first; return [first.es, first.en];
    }, { g, known, L });
    await p.waitForFunction(() => document.body.dataset.screen === "play", null, { timeout: 20000 }).catch(() => {});
    const seen = new Map(); let faults = new Set();
    for (let k = 0; k < 16; k++) {
      await p.waitForTimeout(350);
      const r = await p.evaluate(() => { const q = __quest, s = q.session(); return { plates: (q.plates?.() ?? []).map((x) => [x.pic, x.label]), asked: s?.cur?.es, bar: s?.displayed }; });
      if (r.asked !== about[0]) { if (seen.size) break; continue; }
      /* ("personal", "crisis": English writes it the same) */ const text = [...new Set(r.plates.filter((x) => !x[0]).map((x) => x[1]))], pics = new Set(r.plates.filter((x) => x[0]).map((x) => x[1])); const key = JSON.stringify([text, pics.size]); seen.set(key, (seen.get(key) || 0) + 1);
      if (text.includes(about[0]) && !["parejas", "conecta"].includes(g) && !about[1].toLowerCase().split(/[,;(]/)[0].includes(about[0].toLowerCase())) faults.add("the Spanish word itself stands on a plate");
      if (text.length === 1 && pics.size) faults.add("one written plate among " + pics.size + " paintings");
    }
    looked++; if (OUT) await p.screenshot({ path: `${OUT}/${g}-${known}.png` }); const most = [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] || "no plate seen";
    if (faults.size) bad++; console.log(faults.size ? "FAULT" : "ok   ", g.padEnd(12), known ? "known" : "new  ", about.join(" = "), "|", [...faults].join("; ") || most);
  }
  console.log(looked, "openings, faults:", bad, errors.slice(0, 3)); await b.close(); process.exit(bad || errors.length ? 1 : 0);
})();
