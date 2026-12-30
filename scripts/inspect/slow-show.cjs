// THE SMITH'S SHOW ON A SLOW PHONE. There is no way out before the show is over, so it must follow the clock and not the painted pictures:
// at three pictures a second it lasted 32 seconds instead of five (way-out on a busy computer, 30 Dec 2026).
//   QUEST_URL=http://127.0.0.1:8215/ node -r ./quality/direct.cjs scripts/inspect/slow-show.cjs      ENGINES=chromium only one engine
const pw = require("playwright"), U = process.env.QUEST_URL, SLOW = 350, MOST = 12000; let bad = 0;
(async () => {
  for (const engine of (process.env.ENGINES || "chromium,webkit").split(",")) {
    const b = await pw[engine].launch(), x = await b.newContext({ viewport: { width: 430, height: 790 }, hasTouch: true, serviceWorkers: "block" }), p = await x.newPage();
    await p.addInitScript((ms) => { window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), window.__slow ? ms : 16); window.cancelAnimationFrame = (i) => clearTimeout(i); }, SLOW);
    await p.goto(U); await p.waitForFunction(() => window.__quest, null, { timeout: 40000 }); await p.evaluate(() => { __quest.closeAll(); __quest.learn(0); __quest.hub(); }); await p.waitForTimeout(500);
    const ms = await p.evaluate(async (most) => {
      window.__slow = 1; const t0 = performance.now(); __quest.engage("forge");
      const out = () => [...document.querySelectorAll('[aria-label="Volver"]')].some((e) => { const r = e.getBoundingClientRect(), v = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return v && e.contains(v); });
      await new Promise((r) => setTimeout(r, 1500)); while (!out() && performance.now() - t0 < most * 3) await new Promise((r) => setTimeout(r, 50)); return Math.round(performance.now() - t0);
    }, MOST);
    const ok = ms < MOST; if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", `${engine}: at three pictures a second the show ends and the way out is there after ${ms} ms`); await b.close();
  }
  console.log(`slow-show: ${bad} faults`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("STOPPED", e.stack.slice(0, 500)); process.exit(1); });
