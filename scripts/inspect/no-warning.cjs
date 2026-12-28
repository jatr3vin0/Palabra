// Turning the phone, page after page: the browser must never complain "ResizeObserver loop" (a page that resizes itself while it is being measured).   node scripts/inspect/no-warning.cjs
const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 750 }, isMobile: true, hasTouch: true }), p = await c.newPage(); let bad = 0, at = ""; p.on("pageerror", (e) => { bad++; console.log("ERROR", at, e.message.slice(0, 160)); });
  await p.addInitScript(() => addEventListener("error", (e) => { if (/ResizeObserver/.test(e.message)) (window.ro_ ??= []).push(e.message); }));
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900); await p.evaluate(() => __quest.fresh(20));
  const turn = async () => { for (const [w, h] of [[741, 323], [393, 750], [640, 320], [360, 560], [393, 750]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(260); } const n = await p.evaluate(() => (window.ro_ ?? []).splice(0).length); if (n) { bad += n; console.log("WARNING x" + n, at); } };
  const open = async (name, f, arg) => { at = name; await p.evaluate(() => { __quest.closeAll(); }); await p.evaluate(f, arg); await p.waitForTimeout(1200); await turn(); };
  for (const k of ["album", "league", "parent", "world", "daily", "chest", "visitor", "shop", "cross", "barrier", "teach", "practice"]) await open(k, (k) => { __quest.hub(); __quest.engage(k, k === "practice" ? "4" : undefined); }, k);
  for (const g of ["ahorcado", "selva", "simon", "conecta", "frases", "parejas", "examen_a1"]) { await open("game " + g, (g) => { const q = __quest; q.play(g, q.words.filter((w) => w.emoji).slice(0, 60), undefined, 5); }, g); at = "result of " + g; await p.evaluate(() => { const s = __quest.session(); s.finish?.(true) ?? s.end?.(true) ?? s.win?.(); }).catch(() => {}); await p.waitForTimeout(2600); await turn(); }
  for (const k of [0, 13, 39]) await open("road " + (k + 1), (k) => __quest.path(k), k);
  console.log(bad ? bad + " FAULTS" : "all quiet"); await b.close(); process.exit(bad ? 1 : 0); })();
