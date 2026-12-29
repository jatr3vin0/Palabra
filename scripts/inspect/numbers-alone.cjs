// A NUMBER WORD STANDS ALONE (29 Dec 2026). The voice says "cuatro": Conecta showed "🎧2 cuatro" and a socket called 4, the market "cuatro ×2", Misiles "×4" beside every card. Two numbers at once are a riddle for a small child.
// Every game is opened with number words; every text with a digit that is painted within a hand's width of a number card is a fault (the bars at the top, scores that fly up and the cards themselves are not).
//   node scripts/inspect/numbers-alone.cjs [game ...]      VIEW=p|l  LEVEL=3  QUEST_URL
const { chromium } = require("playwright"); const U = process.env.QUEST_URL || "http://127.0.0.1:8160/", V = process.env.VIEW || "p", L = +(process.env.LEVEL || 3);
// one plate at a time, or letters: there is no second card a number could stand beside
const ONE = ["deletrea", "ahorcado", "crucigrama", "adivina"];
const size = V === "l" ? { width: 741, height: 323 } : { width: 393, height: 750 };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: size, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await p.goto(U); await p.waitForFunction(() => window.__quest); await p.waitForTimeout(800);
  const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => __quest.games.filter((g) => !/^(examen|exam)/.test(g) && !["frases", "aventura", "parejas"].includes(g))); let bad = 0, seen = 0; const blind = [];
  for (const g of games) {
    const r = await p.evaluate(async ({ g, L }) => {
      const q = __quest; q.closeAll(); q.fresh(8); const words = ["uno", "dos", "tres", "cuatro", "cinco"].map((es) => q.words.find((w) => w.es === es)); for (const w of words) for (let i = 0; i < 3; i++) q.study(w.id);
      q.launch(g, words, undefined, L, true, true, q.backpack(words, 14)); const wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 60 && !q.session(); i++) await wait(100);
      const s = q.session(); if (!s) return { frames: 0 }; const it = s.item, C = q.engine.g, ft = C.fillText; let plates = [], texts = [], inside = false, frames = 0; const faults = new Map();
      const at = (G, x, y) => { const t = G.getTransform(); return { x: ((t.a * x + t.c * y + t.e) / G.canvas.width) * 720, y: ((t.b * x + t.d * y + t.f) / G.canvas.height) * 1000 }; };
      s.item = function (G, w, m, x, y) { plates.push({ es: w.es, ...at(G, x, y) }); inside = true; try { return it.apply(this, arguments); } finally { inside = false; } };
      C.fillText = function (t, x, y) { if (!inside && /\d/.test(t) && !/^\+/.test(t)) texts.push({ t: String(t), ...at(this, x, y) }); return ft.apply(this, arguments); };
      const wideCell = innerWidth > innerHeight ? 60 : 105;
      let most = 0, turn = 0; const begun = Date.now(), end = Date.now() + 28000; while (Date.now() < end && frames < 40) { plates = []; texts = []; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await wait(45); if (!frames && Date.now() - begun > 3000 && ++turn % 5 === 0) try { q.solve(); } catch {} // some games show their cards only to a player who moves
        const cards = [...new Map(plates.map((c) => [c.es, c])).values()]; most = Math.max(most, cards.length); if (cards.length < 2) { if (most < 2 && s.ended) break; continue; } frames++;
        const strip = texts.filter((t) => /\d ?\/ ?\d/.test(t.t)).map((t) => t.y); texts = texts.filter((t) => !strip.some((y) => Math.abs(y - t.y) < 14)); // the game's own line of counters ("★ 1/2   0/9   ✦3") is a bar, not a card
        const whole = { conecta: 900, bandejas: 430 }[g]; if (whole) for (const t of texts) if (t.y > 160 && t.y < whole) { const key = `"${t.t}" on the board`; faults.set(key, (faults.get(key) || 0) + 1); } // sockets and customers are part of the question wherever they stand
        for (const t of texts) for (const c of cards) if (t.y > 215 && Math.abs(t.x - c.x) < wideCell && Math.abs(t.y - c.y) < 75) { const key = `"${t.t}" beside ${c.es}`; faults.set(key, (faults.get(key) || 0) + 1); } }
      C.fillText = ft; const bar = s.displayed ?? ""; return { frames, most, all: [...new Set(texts.map((t) => `${t.t}@${Math.round(t.x)},${Math.round(t.y)}`))].slice(0, 14), cards: plates.slice(0, 5).map((c) => `${c.es}@${Math.round(c.x)},${Math.round(c.y)}`), bar, faults: [...faults].filter(([, n]) => n > frames / 3).map(([k]) => k), prompt: document.querySelector("[data-prompt]")?.textContent ?? "" };
    }, { g, L });
    if (r.frames) seen++; else blind.push(g); if (!r.frames && !ONE.includes(g)) { bad++; } const no = r.faults?.length; if (no) bad++; console.log(no || (!r.frames && !ONE.includes(g)) ? "WRONG" : r.frames ? "ok" : "ONE PLATE", g, `${r.frames} pictures of the board, up to ${r.most ?? 0} cards`, (r.faults ?? []).slice(0, 3).join(" · "), process.env.TELL ? JSON.stringify([r.all, r.cards]) : "");
  }
  console.log(`${bad} of ${games.length} games wrong, boards seen in ${seen}, none in: ${blind.join(" ") || "-"}, ${errors.length} errors ${errors[0] ?? ""}`); await b.close(); process.exit(bad || errors.length || !seen ? 1 : 0);
})();
