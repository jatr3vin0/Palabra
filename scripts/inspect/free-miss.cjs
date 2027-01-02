// THE FIRST MISS ON A WORD THAT IS QUITE NEW IS FREE, EVERY OTHER COSTS A HEART, also in a backpack (coach.ts). F-60, 30 Dec 2026: the family year stopped after three hours because the game contract asked the round (which says stage 1 in a
// backpack) instead of the word, and called the free miss a fault. Here a player who answers everything wrong plays with a backpack of new words: one free miss, then three hearts, and the game is lost. No free miss, or a second one = BAD.
//   node scripts/inspect/free-miss.cjs [game ...]   QUEST_URL
const { chromium } = require("playwright"), { play } = require("../qa/game-contract.cjs");
const games = process.argv.length > 2 ? process.argv.slice(2) : ["pompas", "calle", "burbujas", "serpiente", "flipper", "misiles"];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  // Keep the random run. Also reproduce the top-edge handoff after the
  // first free miss, when a queued turn used to disappear on move 64.
  let edge = games.includes("serpiente");
  if (edge) games.push("serpiente");
  await Promise.all([0, 1].map(async (lane) => { for (const id of games.filter((_, i) => i % 2 === lane)) {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
    if (edge && id === "serpiente") {
      edge = false;
      await p.addInitScript(() => {
        let seed = 1;
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      });
    }
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest);
    const isNew = await p.evaluate(async (id) => { const q = __quest; q.fresh(3); q.save().muted = true;
      const words = q.words.filter((w) => { const c = q.card(w.id); return w.emoji && !c.s && c.right + c.wrong === 0; }).slice(0, 6), old = q.session();
      q.launch(id, undefined, undefined, 1, true, false, q.backpack(words)); for (let t = 0; q.session() === old && t < 90; t++) await new Promise((r) => setTimeout(r, 100));
      const s = q.session(); // only counted from outside: misses and hearts at the end
      window.family = { step: () => false, numb: () => false, thumb: (a, b, c) => [a, b, c], pick: (t, o) => (t + 1) % o.length, open: async () => {} }; return !!s?.pack && words.length === 6; }, id);
    const r = await p.evaluate(play, { id, level: 1, test: "A", fresh: true }).catch((e) => ({ error: e.message.split("\n")[0].slice(0, 200) }));
    const end = await p.evaluate(() => { const s = __quest.session(); return { wrong: s.wrong, lives: s.lives, over: s.over }; }).catch(() => ({}));
    const fine = isNew && !r.error && !errors.length && r.win === false && end.lives === 0 && end.wrong === 4; if (!fine) bad++;
    console.log(fine ? "ok  " : "BAD ", id.padEnd(12), `${end.wrong} misses, ${end.lives} hearts left, ${r.win === false ? "lost" : "not lost"}`, r.error ?? "", errors[0] ?? ""); await p.close(); } }));
  console.log(`free miss: ${games.length} games, ${bad} faults`); await b.close(); process.exit(bad ? 1 : 0);
})();
