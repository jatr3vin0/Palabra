// The upper row of a game when it is as full as it can be: all armor, a streak, thousands of coins, "11/12". Nothing may lie on it, nothing may leave the glass. All 55 games, four phones, both ways.
// node scripts/inspect/hud-full.cjs [game ...]   (QUEST_URL, OUT=<folder for pictures of faults>)
const { chromium } = require("playwright"); const OUT = process.env.OUT || "/tmp";
(async () => { const b = await chromium.launch(); let bad = 0, n = 0, least = 1;
  for (const [w, h] of [[741, 323], [640, 320], [667, 331], [896, 380], [393, 750], [360, 560]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), p = await c.newPage(); if (w < 700) await p.addInitScript(() => localStorage.setItem("palabra.quest.engage.v1", JSON.stringify({ v: 1, words: {}, goldenUntil: Date.now() + 175000 }))); /* the golden hour writes its name into the same row */ await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900);
    await p.evaluate(() => { const s = window.__quest.save(); s.gender = "girl"; s.stage = 3; s.gear = Object.fromEntries(["helmet", "breastplate", "sword", "belt", "shoes", "shield"].map((g) => [g, 8])); });
    const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => window.__quest.games);
    for (const g of games) {
      await p.evaluate((g) => { const q = window.__quest; q.closeAll(); q.play(g, q.words.filter((w) => w.emoji).slice(0, 60), undefined, 10); }, g); await p.waitForFunction(() => document.body.dataset.screen === "play" && document.querySelector("[data-goal]")); await p.waitForTimeout(350);
      const r = await p.evaluate(async () => { const s = window.__quest.session(); s.score = 12888; s.combo = 14; s.progress = Math.max(0, s.goal - 1); s.pushHud(); await new Promise((ok) => setTimeout(ok, 420));
        const box = (e) => e?.getBoundingClientRect(), row = document.querySelector('button[aria-label="Salir"]').parentElement, parts = [...row.children].map(box), help = box(document.getElementById("pal-help")), power = box(document.getElementById("pal-power")), word = box(document.querySelector('button[aria-label="Escuchar"]')?.parentElement), out = [];
        const hit = (a, b) => a && b && a.width && b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;
        parts.forEach((q, i) => { if (hit(q, help)) out.push("? on part " + i); if (hit(q, power)) out.push("power on part " + i); if (hit(q, word)) out.push("the word on part " + i); if (q.right > innerWidth + 1 || q.left < -1) out.push("part " + i + " off the glass"); if (i && hit(parts[i - 1], q)) out.push("parts " + (i - 1) + " and " + i); });
        return { out, fit: Number(getComputedStyle(row).getPropertyValue("--fit") || 1), txt: row.innerText.replace(/\s+/g, " ") }; }); n++; least = Math.min(least, r.fit);
      if (r.out.length) { bad++; console.log(`${w}x${h}`, g, r.out.join(", "), "fit", r.fit, r.txt); if (bad < 6) await p.screenshot({ path: `${OUT}/hud-${w}-${g}.png` }); }
    }
    if (process.env.PIC) await p.screenshot({ path: `${OUT}/hud-${w}.png` }); await c.close(); }
  await b.close(); console.log(n, "rows,", bad ? "FAULTS " + bad : "all fine", "| smallest size", least); process.exit(bad ? 1 : 0); })();
