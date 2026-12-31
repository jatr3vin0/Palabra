// EVERY PICTURE THAT IS AN ANSWER IS BIG ENOUGH TO SEE WHAT IT SHOWS (F-59, 30 Dec 2026: in Parejas the pictures filled less than half of their card, and nobody could make out the cousin in the family tree).
// The bot of the game contract wins every game. Each picture is measured where the game paints it, in points of the phone, at the biggest it becomes while its question is open (some come from far away). The typical one (median) must reach LEAST.
//   node scripts/inspect/picture-size.cjs [game ...]   VIEW=p|l  LEVELS=1,5,10  PART=1/3  QUEST_URL
const { chromium } = require("playwright"), { play, roster } = require("../qa/game-contract.cjs");
const V = process.env.VIEW || "p", size = V === "l" ? { width: 741, height: 323 } : { width: 393, height: 750 }, LV = (process.env.LEVELS || "1,5,10").split(",").map(Number), [PART, OF] = (process.env.PART || "1/1").split("/").map(Number), LEAST = +(process.env.LEAST || (V === "l" ? 20 : 35)), CARD = V === "l" ? { parejas: 36 /* 24 cards at level 10 */, adivina: 40, ahorcado: 40, crucigrama: 35 /* the only clue beside the voice (F-77) */ } : { parejas: 50, bandejas: 50 }; // points of the inner square of the picture, the painting itself stands a quarter wider; CARD: games whose cards have more room, and must use it
const games = (process.argv.length > 2 ? process.argv.slice(2) : roster.filter((g) => g !== "frases" /* whole sentences */)).filter((_, i) => i % OF === PART - 1);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: size, hasTouch: true, isMobile: true, serviceWorkers: "block" }), errors = []; let bad = 0, n = 0, seen = 0; p.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest);
  await p.evaluate(() => { const q = __quest; Object.assign(q.save(), { gender: "girl", stage: 2, muted: true }); q.closeAll(); q.play("carriles"); cancelAnimationFrame(q.engine.raf); q.unlockAll();
    window.packs = { normal: ["tía", "gato", "casa", "librería", "pan", "gracias"].map((es) => q.words.find((w) => w.es === es)) };
    window.sizes = new Map(); let at = null; window.plate_ = (g, x) => { if (at && x.pic) at.push([x, g]); };
    const P = Object.getPrototypeOf(q.session()), tick = P.tick; let f = 0; P.tick = function () { const r = tick.apply(this, arguments);
      if (++f % 20 === 0 && this.cur && !this.over && !this.correcting && !this.cruising) { at = []; try { const e = q.engine, k = e.scale * e.dpr; e.g.setTransform(k, 0, 0, k, 0, 0); this.scene.draw(e.g); } catch { /* not ready */ }
        for (const [x, g] of at) { const k = g.canvas.getBoundingClientRect().height / g.canvas.height, px = Math.min(x.w, x.h) * k, key = this.cur.es + ">" + x.label; if (px > (sizes.get(key) ?? 0)) sizes.set(key, px); } at = null; }
      return r; }; });
  for (const id of games) { const all = []; let err = "", won = 0;
    for (const level of LV) { await p.evaluate(() => sizes.clear()); if (!seen) { await p.evaluate(play, { id, level, test: "A", pack: "normal" }).catch(() => 0); seen = await p.evaluate(() => sizes.size); await p.waitForTimeout(seen ? 0 : 2500); await p.evaluate(() => sizes.clear()); } // the very first game may be faster than its pictures arrive: that is the business of slow-pictures
      const r = await p.evaluate(play, { id, level, test: "A", pack: "normal" }).catch((e) => ({ error: e.message.split("\n")[0].slice(0, 160) })); if (r.error) err = r.error; if (r.win) won++; all.push(...(await p.evaluate(() => [...sizes.values()]))); }
    n++; all.sort((a, b) => a - b); const mid = all[all.length >> 1] ?? 0, fault = err || !all.length || mid < (CARD[id] ?? LEAST); if (fault) bad++;
    console.log(fault ? "SMALL" : "ok   ", V, id.padEnd(12), `${mid.toFixed(0)} points, the smallest ${(all[0] ?? 0).toFixed(0)}`, `| ${all.length} pictures, ${won} of ${LV.length} won`, err); }
  console.log(`picture sizes: ${n} games, ${bad} faults, ${errors.length} errors ${errors[0] ?? ""}`); await b.close(); process.exit(bad || errors.length || !n ? 1 : 0);
})();
