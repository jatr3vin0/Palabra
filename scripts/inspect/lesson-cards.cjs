// THE OPENING LESSON WITH WORDS THAT OWN NO PAINTING (29 Dec 2026): every card shows the meaning, never the Spanish word that is being asked; after a miss the right card comes with its Spanish word.
//   node scripts/inspect/lesson-cards.cjs      OUT=<folder for photos>  QUEST_URL
const { chromium } = require("playwright"), fs = require("node:fs"); const OUT = process.env.OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); let bad = 0;
  await Promise.all([[393, 750], [741, 323]].map(async ([width, height]) => { const p = await b.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message)); const V = width > height ? "l" : "p";
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest); await p.touchscreen.tap(9, 9);
    await p.evaluate(() => { const q = __quest; q.closeAll(); q.fresh(3); Object.assign(q.save(), { gender: "boy", basics: 1 }); window.en = Object.fromEntries(q.words.map((w) => [w.es, w.en])); for (const w of q.words) w.emoji = ""; q.launch("ladrillos", undefined, undefined, 1); });
    const seen = new Set(), from = Date.now(); let n = 0, wrong = false;
    while (Date.now() - from < 55000) { const r = await p.evaluate(() => { const m = document.querySelector("[data-meet=recap]") || document.querySelector("[data-meet]"); if (!m) return { none: !document.querySelector("[data-page]") }; const cards = [...document.querySelectorAll("[data-find],[data-match]")].filter((x) => !x.disabled).map((x) => [x.dataset.find ?? x.dataset.match, x.innerText.trim()]); return { step: m.dataset.meet, now: m.dataset.now, cards, right: document.querySelector("[data-correction]")?.innerText.trim(), see: document.querySelector("[data-word]")?.innerText }; });
      if (r.none && n) break; const key = [r.step, r.now, r.right].join("|"); if (r.step && !seen.has(key)) { seen.add(key); await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: `${OUT}/${V}-${n}.png` }); n++; }
      for (const [es, text] of r.cards || []) if (text && text === es && window_en(es) !== es) { bad++; console.log("FAULT", V, r.step, "a card writes the Spanish word:", es); }
      if (r.right && !r.right.includes(r.now)) { bad++; console.log("FAULT", V, "correction without the Spanish word:", r.right); }
      if (r.cards?.length) await p.evaluate(([now, wrong]) => { const l = [...document.querySelectorAll("[data-find],[data-match]")]; (wrong ? l.find((x) => (x.dataset.find ?? x.dataset.match) !== now) : l.find((x) => (x.dataset.find ?? x.dataset.match) === now))?.click(); }, [r.now, r.step === "recap" && !wrong && (wrong = true)]);
      else if (r.see) await p.evaluate(() => document.querySelector("[data-word]")?.click()); await p.waitForTimeout(250); }
    console.log(V, n, "pages looked at", errors.slice(0, 2)); if (errors.length || n < 4) bad++; }));
  await b.close(); console.log("faults:", bad); process.exit(bad ? 1 : 0); })();
const words = JSON.parse(fs.readFileSync(require("node:path").join(__dirname, "../../src/quest/data/vocab5000.json"))), window_en = (es) => words.find((w) => w.es === es)?.en;
