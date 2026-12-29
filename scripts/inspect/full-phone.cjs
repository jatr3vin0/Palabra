// A phone whose store is full (worker 1, 28 Dec 2026): nothing may vanish in silence. The store is filled with foreign entries to the last letter; the game is played and opened again.
// QUEST_URL=... node scripts/inspect/full-phone.cjs
const { chromium, webkit } = require("playwright");
const U = process.env.QUEST_URL || "http://127.0.0.1:8160/";
const stuff = () => { let n = 0; for (let size = 1 << 20; size >= 1; size = size >> 1) for (;;) { try { localStorage.setItem("foreign" + n, "x".repeat(size)); n++; } catch { break; } } return n; };
const open = async (p) => { await p.goto(U); await p.waitForFunction(() => window.__quest || document.querySelector("[data-players]"), null, { timeout: 60000 }); await p.waitForTimeout(500); };
const start = async (p, girl) => { await p.getByText(girl ? "Soy una niña" : "Soy un niño").first().tap(); await p.waitForTimeout(500); await p.getByText("¡Empezar el camino!").first().tap();
  // On a busy phone the opening walk can take more than 1.5 seconds.
  // Let the lesson actually open before the scenario closes it.
  await p.locator("[data-meet]").first().waitFor({state:"visible"});
};
(async () => {
  let bad = 0; const say = (ok, what, more = "") => { if (!ok) bad++; console.log(ok ? "ok   " : "FAULT", what, more); };
  for (const [engine, kind] of [["chromium", chromium], ["webkit", webkit]]) {
    const b = await kind.launch().catch(() => null); if (!b) { console.log(`NOT CHECKED: no ${engine} here`); if (!(process.env.ENGINES || "chromium,webkit").split(",").includes(engine)) continue; bad++; continue; } // ENGINES=chromium: this browser alone is enough
    const fresh = async () => { const x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" }), p = await x.newPage(); return { x, p }; };
    const state = (p) => p.evaluate(() => { const s = window.__quest?.save(); return s && { gender: s.gender, coins: s.coins, route: s.route, basics: s.basics }; });
    { // 1. full before the first visit
      const { x, p } = await fresh(); await p.goto(U + "favicon.png"); await p.evaluate(stuff); await open(p); await start(p, true);
      await p.evaluate(() => { const q = __quest; q.closeAll(); q.learn(0); const s = q.save(); s.coins = 321; s.basics = 1; q.copyNow(); }); await p.waitForTimeout(1500);
      await open(p); const a = await state(p); say(a?.gender === "girl" && a.coins === 321, `${engine}: full before the first visit, opened again`, JSON.stringify(a));
      await p.evaluate(() => { __quest.save().coins = 654; __quest.copyNow(); }); await p.waitForTimeout(1200); await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("foreign")) localStorage.removeItem(k); });
      await open(p); const c = await state(p); say(c?.coins === 654, `${engine}: ... and once more when there is room again`, JSON.stringify(c));
      await p.evaluate(() => { __quest.save().coins = 777; __quest.copyNow(); }); await p.waitForTimeout(1200); await open(p); await open(p); const d = await state(p); say(d?.coins === 777, `${engine}: ... the newest one counts, not the one from the second room`, JSON.stringify(d));
      say(await p.evaluate(() => !!localStorage.getItem("palabra.quest.save.v1")), `${engine}: ... and it lives in the usual place again`); await x.close();
    }
    { // 2. it fills up while a year of progress is there; a second player on the full phone
      const { x, p } = await fresh(); await open(p); await start(p, false);
      await p.evaluate(() => { const q = __quest; q.closeAll(); for (let i = 0; i < 12; i++) q.learn(i); const s = q.save(); s.route = 12; s.coins = 5000; q.copyNow(); }); await p.waitForTimeout(800); await p.evaluate(stuff);
      await p.evaluate(() => { const q = __quest; for (let i = 12; i < 30; i++) q.learn(i); q.save().coins = 6000; q.save().route = 30; q.copyNow(); }); await p.waitForTimeout(1500);
      const words = () => p.evaluate(async () => { const n = JSON.parse(localStorage.getItem("palabra.quest.mastery.v1") ?? "null"); return n ? Object.keys(n).length : -1; });
      await open(p); const a = await state(p), w = await words(); say(a?.coins === 6000 && a.route === 30, `${engine}: filled up in the middle of the year`, JSON.stringify(a) + " words in the usual place " + w);
      // the settings: a new player with the finger
      await p.evaluate(() => { __quest.closeAll(); }); await p.evaluate(stuff); await p.locator('[aria-label="Ajustes"]').first().tap(); await p.waitForTimeout(900);
      await p.locator('[data-people],button:has-text("¿Quién juega?")').first().tap(); await p.waitForTimeout(900); await p.locator('[data-player="new"]').tap(); await p.waitForTimeout(900); await p.locator("[data-animal]").first().tap();
      const born = await p.waitForFunction(() => /Soy una niña/.test(document.body.innerText), null, { timeout: 20000 }).then(() => true, () => false); say(born, `${engine}: a second player on the full phone gets his own start`);
      if (born) { await start(p, true); await p.evaluate(() => { __quest.closeAll(); __quest.save().coins = 42; __quest.copyNow(); }); await p.waitForTimeout(1500); await p.goto(U); const asks = await p.waitForSelector("[data-player]", { timeout: 20000 }).then(() => true, () => false);
        say(asks, `${engine}: both are there: "¿Quién juega?"`, asks ? String(await p.locator('[data-player]:not([data-player="new"])').count()) : "");
        if (asks) for (const [id, coins] of [[1, 6000], [2, 42]]) { await p.locator(`[data-player="${id}"]`).tap(); await p.waitForFunction(() => window.__quest, null, { timeout: 20000 }); await p.waitForTimeout(700); const s = await state(p); say(s?.coins >= coins && s.coins < coins + 200, `${engine}: player ${id} has his own`, JSON.stringify(s)); await p.goto(U); await p.waitForSelector("[data-player]", { timeout: 20000 }).catch(() => {}); } }
      await x.close();
    }
    { // 3. the parents' PIN on a full phone
      const { x, p } = await fresh(); await open(p); await start(p, false); await p.evaluate(() => __quest.closeAll()); await p.evaluate(stuff);
      const panel = async () => {
        await p.evaluate(() => { __quest.closeAll(); __quest.engage("parent"); });
        await p.locator('[data-key="0"]').waitFor();
      };
      const type = async digits => { for (const d of digits) await p.locator(`[data-key="${d}"]`).tap(); };
      const report = p.getByText("Esta semana", {exact:true});
      await panel();
      const sum = (await p.locator("[data-sum]").innerText()).match(/(\d+)\s*×\s*(\d+)/);
      if (!sum) throw Error("No parent question");
      await type(String(Number(sum[1]) * Number(sum[2])));
      await p.getByText("Crea un PIN", {exact:true}).waitFor();
      await type("2580");
      await report.waitFor();
      await open(p); await panel();
      // A missing panel or forgotten PIN must not pass by the absence
      // of a multiplication question. Unlock with the actual saved PIN.
      await p.locator('[data-key="?"]').waitFor();
      await type("2580");
      await report.waitFor();
      say(await report.isVisible() && !await p.locator("[data-sum]").count(), `${engine}: the PIN still unlocks the parent report`);
      await x.close();
    }
    await b.close();
  }
  process.exit(bad ? 1 : 0);
})();
