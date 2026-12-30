// One short tap on the pad of a road steps aside, also on a phone that paints nothing for half a second just then. The tap was timed with the clock (0.42 s) and ended before the road had seen all of it: the hero went a third of the way, or not at all
// (30 Dec 2026: w3-movement on GitHub, green only at the second try).
// node scripts/inspect/slow-tap.cjs   (QUEST_URL)
const { chromium, webkit } = require("playwright"); (async () => { let bad = 0, n = 0;
  for (const E of process.env.CHROMIUM ? [chromium] : [chromium, webkit]) { const b = await E.launch();
    for (const [w, h] of [[375, 560], [667, 300]]) for (const [side, name] of [["Izquierda", "left"], ["Derecha", "right"]]) for (const stall of [0, 600]) {
      const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), p = await c.newPage(); await p.goto(process.env.QUEST_URL); await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => { const q = __quest; q.fresh(0); q.save().basics = 1; q.closeAll(); q.path(0); });
      await p.waitForFunction(() => !!window.__path?.run && !__path.run.state().busy && !__path.run.state().cards, null, { timeout: 40000 }); await p.waitForTimeout(900);
      const x = () => p.evaluate(() => __path.run.debug().s.x), from = await x();
      await p.evaluate((ms) => { window.__far = 0; const s = __path.run.debug().s.x, look = () => { const d = __path.run.debug().s.x - s; if (Math.abs(d) > Math.abs(__far)) __far = d; requestAnimationFrame(look); }; look();
        if (ms) addEventListener("pointerup", () => { const t = performance.now(); while (performance.now() - t < ms); }, { once: true }); }, stall); // nothing is painted, no timer runs, for so long
      await p.locator(`[data-path] button[aria-label=${side}]`).last().tap(); await p.waitForFunction(() => Math.abs(__far) > 1.2, null, { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(300);
      const far = await p.evaluate(() => __far), ok = name === "left" ? far < -1.2 : far > 1.2; n++; if (!ok) bad++;
      console.log(ok ? "ok   " : "BAD  ", E.name(), `${w}x${h}`, name, stall ? `${stall} ms without a picture` : "smooth", `from ${from.toFixed(2)}, stepped ${far.toFixed(2)}`); await c.close(); }
    await b.close(); }
  console.log(n, "taps,", bad, "lost"); process.exit(bad ? 1 : 0); })();
