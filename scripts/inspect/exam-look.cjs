// Every kind of exam question and the report card at the end, at phone size both ways, as pictures. Checks too: a tap on the right answer counts (real finger, not solve()).
// OUT=<folder> QUEST_URL=... node scripts/inspect/exam-look.cjs [examen_a1] [kind to miss]
const { chromium } = require("playwright"); const [,, id = "examen_a1", miss = "gap-fill"] = process.argv; const OUT = process.env.OUT || "/tmp";
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [n, w, h] of [["p", 393, 750], ["l", 741, 323], ["s", 375, 560], ["t", 1024, 700]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(); const err = []; p.on("pageerror", (e) => err.push(e.message));
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900);
    await p.evaluate((id) => { const q = window.__quest; q.closeAll(); q.play(id, q.words.slice(0, 40)); }, id); await p.waitForFunction(() => window.__quest.scene()?.dbg && document.body.dataset.screen === "play"); await p.waitForTimeout(1500);
    const seen = new Set(); let missed = 0, taps = 0;
    for (let k = 0; k < 400; k++) {
      const d = await p.evaluate(() => { const s = window.__quest.scene(); return s ? { ...s.dbg(), at: s.solve() } : null; }); if (!d) break;
      if (!d.at) { const end = await p.evaluate(() => { const s = window.__quest.scene(); for (let z = 0; z < 200 && !s.solve() && !s.dbg().report; z++) s.update(0.05); return s.dbg().report; }); if (end) break; continue; }
      if (!seen.has(d.type)) { seen.add(d.type); await p.waitForTimeout(260); await p.screenshot({ path: `${OUT}/exam-${n}-${d.type}.png` });
        // one real finger on the right answer
        const xy = await p.evaluate((at) => { const e = window.__quest.engine, r = e.canvas.getBoundingClientRect(), a = e.toL({ clientX: r.left, clientY: r.top }), z = e.toL({ clientX: r.right, clientY: r.bottom }); return [r.left + ((at.x - a.x) / (z.x - a.x)) * r.width, r.top + ((at.y - a.y) / (z.y - a.y)) * r.height]; }, d.at);
        await p.touchscreen.tap(...xy); await p.waitForTimeout(120); const t = await p.evaluate(() => window.__quest.scene().dbg().total); if (t !== d.total + 1) { bad++; console.log(n, d.type, "THE TAP DID NOT COUNT", xy, d.total, t); } else taps++; continue; }
      const wrong = d.type === miss && missed < 4; if (wrong) missed++;
      await p.evaluate(([wrong]) => { const s = window.__quest.scene(), at = s.solve(); if (wrong) { for (const y of [225, 300, 400, 500, 600, 620, 700, 800, 900]) { if (Math.abs(y - at.y) > 90 && !(!s.solve())) s.down({ x: at.x, y }); } } else s.down(at); }, [wrong]);
    }
    await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/exam-${n}-report.png` });
    const r = await p.evaluate(() => window.__quest.scene()?.dbg()); // the report card stays until it is touched, at most 12 s: two sizes touch it, two wait
    if (n === "p" || n === "l") { await p.waitForTimeout(500); await p.touchscreen.tap(w / 2, h / 2); } await p.waitForFunction(() => document.body.dataset.screen === "result", null, { timeout: n === "p" || n === "l" ? 15000 : 60000 }).catch(() => {}); const scr = await p.evaluate(() => document.body.dataset.screen);
    if (scr !== "result" || taps !== 5 || !r?.report || err.length) { bad++; console.log("FAULT", n, "after the report:", scr, "· real touches that counted:", taps, "of 5"); } console.log(n, [...seen].join(" "), "taps", taps, JSON.stringify(r?.got), "then:", scr, err.join("|")); await c.close(); }
  await b.close(); console.log(bad ? "FAULTS " + bad : "all fine"); process.exit(bad ? 1 : 0); })();
