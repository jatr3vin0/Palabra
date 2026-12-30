// "DERECHA" STANDS ON THE RIGHT, "IZQUIERDA" ON THE LEFT (29 Dec 2026). A child hears "derecha" and steers to the right: if the right arrow stands on the left, he is told he is wrong for a right answer.
// It was so in the first gate of the first road. Every game is opened with one backpack that holds both words, plays itself, and the plates are measured where they are PAINTED (transform of the canvas included).
// Parejas is left out (every word lies there twice, he turns pairs over), Frases builds sentences, Aventura opens its map.
//   node scripts/inspect/sides.cjs [game ...]      VIEW=p|l  WAY=up  LEVEL=2  LONG=9 (seconds of the longer play)  QUEST_URL
// WAY=up: "sube" stands above and "baja" below where the answers of a game are stacked (Cápsulas, Módulo, Selva, Barriles).
const { chromium } = require("playwright"); const up = process.env.WAY === "up"; const U = process.env.QUEST_URL || "http://127.0.0.1:8160/", V = process.env.VIEW || "p", L = +(process.env.LEVEL || 2), SEC = +(process.env.LONG || 9);
const size = V === "l" ? { width: 741, height: 323 } : { width: 393, height: 750 };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: size, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await p.goto(U); await p.waitForFunction(() => window.__quest); await p.waitForTimeout(800);
  const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => __quest.games.filter((g) => !/^(examen|exam)/.test(g) && !["frases", "aventura", "parejas"].includes(g))); let bad = 0, boards = 0; const blind = [];
  for (const g of games) { const all = { boards: 0, wrong: 0, how: "" };
    for (let time = 0; time < 3 || (!all.boards && time < 9); time++) { // on a slow computer five seconds can be too short to see one board (30 Dec 2026, Selva, 1 of 13): then it looks again, up to nine times. Twice the first question, once a longer play (the games that turn their plates do it after two right answers in one place)
      const r = await p.evaluate(async ({ g, L, SEC, time, up }) => {
        const q = __quest; q.closeAll(); q.fresh(0); const words = [...(up ? ["sube", "baja"] : ["derecha", "izquierda"]), "salta", "casa", "pan", ...(time ? [] : ["agua", "perro"])].map((es) => q.words.find((w) => w.es === es)); for (const w of words) for (let i = 0; i < 3; i++) q.study(w.id);
        q.launch(g, words, undefined, L, true, true, q.backpack(words, 14)); const wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 60 && !q.session(); i++) await wait(100);
        const s = q.session(); if (!s) return { boards: 0, wrong: 0 }; const seen = new Map(), at = new Map(), it = s.item, cv = q.engine.g.canvas;
        s.item = function (G, w, m, x, y, z, o) { const t = G.getTransform(); if ((o?.alpha ?? 1) * G.globalAlpha > 0.4) at.set(w, { x: ((t.a * x + t.c * y + t.e) / cv.width) * 720, y: (t.b * x + t.d * y + t.f) / cv.height, t: performance.now() }); return it.apply(this, arguments); };
        const long = time === 2, end = performance.now() + (long ? SEC : 5) * 1000; let n = 0;
        while (performance.now() < end && q.session() === s && !s.over) {
          await wait(60); if (long && ++n % 6 === 0) try { q.solve(); } catch {}
          const now = performance.now(), key = s.boards.get(s.cur) ?? s.cur; if (!key) continue;
          const here = [...at].filter(([, a]) => now - a.t < 90).map(([w, a]) => ({ es: w.es, ...a })), way = here.filter((w) => (up ? /^(sube|baja)$/ : /^(izquierda|derecha)$/).test(w.es)); if (!way.length || here.length < 2) continue;
          const e = seen.get(key) ?? { n: 0, wrong: 0, how: "" }; e.n++;
          const no = way.find((d) => here.some((o) => o !== d && o.es !== d.es && (up ? Math.abs(o.x - d.x) < 130 && Math.abs(o.y - d.y) > 0.05 && (d.es === "baja" ? o.y > d.y : o.y < d.y) : Math.abs(o.x - d.x) > 40 && Math.abs(o.y - d.y) < 0.09 && (d.es === "derecha" ? o.x > d.x : o.x < d.x))));
          if (no) { e.wrong++; e.how = here.sort((a, b) => (up ? a.y - b.y : a.x - b.x)).map((w) => w.es).join(" | "); } seen.set(key, e); if (!long && e.n > 8) break;
        }
        const l = [...seen.values()].filter((e) => e.n > 3), f = l.filter((e) => e.wrong > e.n / 2); return { boards: l.length, wrong: f.length, how: f[0]?.how };
      }, { g, L, SEC, time, up });
      all.boards += r.boards; all.wrong += r.wrong; all.how ||= r.how;
    }
    boards += all.boards; if (all.wrong) bad++; if (!all.boards) blind.push(g); console.log((all.wrong ? "WRONG " : all.boards ? "ok " : "NOTHING SEEN ") + g, `${all.boards} boards, ${all.wrong} with a direction on the wrong side`, all.how || "");
  }
  console.log(`${bad} of ${games.length} games wrong, ${boards} boards seen, nothing seen in: ${blind.join(" ") || "none"}, ${errors.length} errors ${errors[0] ?? ""}`); await b.close(); process.exit(bad || errors.length || !boards ? 1 : 0);
})();
