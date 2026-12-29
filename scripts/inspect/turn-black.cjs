// The phone is turned during a game or on a road: at no moment may the board be empty (black). Worker 1 saw it (28 Dec 2026): a new size empties the canvas, and the next picture came one frame later.
// Looks at the board right after the piece of work in which the app changed its size: that is what the phone shows. node scripts/inspect/turn-black.cjs [game ...]   (QUEST_URL)
const { chromium } = require("playwright");
const URL = process.env.QUEST_URL || "http://127.0.0.1:8160/", games = process.argv.slice(2).length ? process.argv.slice(2) : ["ahorcado", "selva", "simon", "neon", "carriles", "gemas"];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const g of games) {
    const c = await b.newContext({ viewport: { width: 741, height: 323 }, isMobile: true, hasTouch: true }), p = await c.newPage(); let empty = 0, seen = 0;
    await p.goto(URL); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900); await p.touchscreen.tap(20, 60);
    await p.evaluate((g) => { const q = window.__quest; q.closeAll(); if (g === "aventura") q.pickLevel(0, 1, q.words.filter((w) => w.emoji).slice(0, 12), true); /* it opens its map of worlds first */ else q.play(g, q.words.filter((w) => w.emoji).slice(0, 100), undefined, 2); }, g);
    await p.waitForFunction(() => document.body.dataset.screen === "play"); await p.waitForTimeout(3500);
    await p.evaluate(() => { window.__t = []; const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], own = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width"), ch = new MessageChannel(); let due = false;
      ch.port1.onmessage = () => { due = false; const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let n = 0, k = 0; for (let i = 0; i < d.length; i += 4 * 97) { k++; if (d[i] + d[i + 1] + d[i + 2] < 12) n++; } window.__t.push(Math.round((100 * n) / k)); };
      Object.defineProperty(cv, "width", { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, v); if (!due) { due = true; ch.port2.postMessage(0); } } }); });
    for (let i = 0; i < 6; i++) { await p.setViewportSize(i % 2 ? { width: 741, height: 323 } : { width: 393, height: 750 }); await p.waitForTimeout(600); }
    const t = await p.evaluate(() => window.__t); seen = t.length; empty = t.filter((x) => x > 95).length; if (empty || !seen) bad++;
    console.log(g, seen ? (empty ? "BLACK " + empty + " of " + seen : "ok, " + seen + " turns") : "nothing seen", "dark %:", t.join(" ")); await c.close();
  }
  await b.close(); console.log(bad ? "FAULTS " + bad : "all fine"); process.exit(bad ? 1 : 0);
})();
