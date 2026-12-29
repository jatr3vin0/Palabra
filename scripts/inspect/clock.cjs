// A child turns the phone's clock on and back again: no second gift for the same days, and what was learned "in the future" comes back in time. QUEST_URL=... node scripts/inspect/clock.cjs
const { chromium } = require("playwright"), U = process.env.QUEST_URL || "http://127.0.0.1:8160/", DAY = 864e5;
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" }), p = await x.newPage(); let bad = 0;
  await p.addInitScript(() => { const off = +(localStorage.getItem("clock") || 0) * 864e5, D = Date, now = D.now.bind(D); if (off) { window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(now() + off); } static now() { return now() + off; } }; } });
  const at = async (days) => { await p.goto(U + "favicon.png"); await p.evaluate((d) => localStorage.setItem("clock", String(d)), days); await p.goto(U); await p.waitForFunction(() => window.__quest, null, { timeout: 60000 }); await p.waitForTimeout(700); };
  const visit = () => p.evaluate(async () => { const q = __quest; q.closeAll(); q.hub(); await new Promise((r) => setTimeout(r, 900)); q.closeAll(); return q.save().coins ?? 0; });
  const say = (ok, what, more = "") => { if (!ok) bad++; console.log(ok ? "ok   " : "FAULT", what, more); };
  await at(0); await p.getByText("Soy un niño").first().tap(); await p.waitForTimeout(500); await p.getByText("¡Empezar el camino!").first().tap(); await p.waitForTimeout(1200); await p.evaluate(() => { __quest.closeAll(); __quest.save().basics = 1; }); const c0 = await visit(); await p.evaluate(() => __quest.copyNow());
  await at(1); const c1 = await visit(); await p.evaluate(() => __quest.copyNow()); say(c1 > c0, "the next day brings its gift", `${c0} -> ${c1}`);
  await at(0); const c2 = await visit(); await p.evaluate(() => __quest.copyNow()); say(c2 === c1, "clock turned back: no gift", `${c1} -> ${c2}`);
  await at(1); const c3 = await visit(); await p.evaluate(() => __quest.copyNow()); say(c3 === c2, "the same day again: no gift", `${c2} -> ${c3}`);
  await at(400); await visit(); await p.evaluate(() => { __quest.learn(0); __quest.copyNow(); }); await p.waitForTimeout(900);
  await at(2); await visit(); const late = await p.evaluate(() => { __quest.learn(1); __quest.copyNow(); const m = JSON.parse(localStorage.getItem("palabra.quest.mastery.v1")); return Object.values(m).filter((c) => c.last > Date.now() + 864e5 || c.due > Date.now() + 200 * 864e5).length; }); say(late === 0, "words learned 400 days ahead come back in time", String(late));
  const c5 = await visit(); await p.evaluate(() => __quest.copyNow()); await at(3); const c6 = await visit(); say(c6 > c5, "the day after, the gifts go on as usual", `${c5} -> ${c6}`);
  // Turned on three days and back, again and again: every date has one gift (29 Dec 2026: every round brought another one).
  await at(3); let c = await visit(); await p.evaluate(() => __quest.copyNow()); let more = 0; for (let i = 0; i < 4; i++) { for (const d of [7, 3]) { await at(d); const n = await visit(); await p.evaluate(() => __quest.copyNow()); if (n > c) more++; c = n; } } say(more <= 1, "four times four days on and back: one gift at most", String(more));
  await b.close(); process.exit(bad ? 1 : 0);
})();
