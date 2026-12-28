// "Only what can be heard is written" (heard.ts) takes the letters away from a text it does not know. That must never happen to something the player has to read (28 Dec 2026: the exams stood empty).
// Plays all 55 games on ten levels and the five exams for a while and lists every text that lost its letters. node scripts/inspect/blanked.cjs [game ...]   (QUEST_URL, LEVELS=1,5,10)
const { chromium } = require("playwright"); const LV = (process.env.LEVELS || "1,3,5,8,10").split(",").map(Number);
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 750 }, isMobile: true, hasTouch: true }); const all = {};
  let p; const open = async () => { p = await c.newPage(); await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => !!window.__quest); await p.waitForTimeout(900); }; await open();
  const games = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => [...window.__quest.games, "examen_a0", "examen_a1", "examen_a2", "examen_b1", "examen_b2"]); let n = 0;
  for (const g of games) for (const l of g.startsWith("examen") ? [1] : LV) {
    if (++n % 40 === 0) { await p.close(); await open(); }
    const r = await p.evaluate(async ([g, l]) => { const q = window.__quest, before = new Set(q.silenced()), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); q.closeAll(); q.play(g, q.words.filter((w) => w.emoji).slice(l * 40, l * 40 + 60), undefined, l); await wait(500);
      const s = q.scene(), cv = q.engine.canvas; let k = 0; const rounds = g.startsWith("examen") ? 320 : 45;
      for (; k < rounds; k++) { const now = q.scene(); if (!now || q.session()?.over) break; try { const at = now.solve?.(); if (at) { now.down?.(at); now.up?.(at); } } catch {} for (let z = 0; z < 6; z++) { try { q.session()?.tick(0.05); now.update(0.05); } catch {} } if (k % 3 === 0) await wait(20); }
      return { k, lost: q.silenced().filter((x) => !before.has(x)) }; }, [g, l]).catch((e) => ({ k: 0, lost: ["ERROR " + e.message.slice(0, 80)] }));
    if (r.lost.length) (all[g] ??= new Set()), r.lost.forEach((x) => all[g].add(x)); }
  for (const g in all) console.log(g + ": " + [...all[g]].map((x) => JSON.stringify(x)).join(" · ")); console.log(n, "levels,", Object.keys(all).length, "games with a text that lost its letters"); await b.close(); })();
