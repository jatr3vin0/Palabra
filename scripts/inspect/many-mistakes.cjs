// A child in full armor who takes the wrong word almost every second time: does every level still come to an end, and does it stay about as long as it was announced? (Empuja asked for one more answer after EVERY mistake: 28 instead of 14, more than five minutes, 30 Dec 2026.)
//   node scripts/inspect/many-mistakes.cjs [game ...]     LEVEL=10  QUEST_URL
const { chromium } = require("playwright"), { play, roster } = require("../qa/game-contract.cjs"); const level = +(process.env.LEVEL || 10), U = process.env.QUEST_URL || "http://127.0.0.1:8160/";
(async () => { const b = await chromium.launch(); let bad = 0, n = 0; const names = process.argv.slice(2).length ? process.argv.slice(2) : roster.filter((g) => !["examen", "frases", "aventura", "parejas"].includes(g));
  for (const id of names) { n++; const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    // Fast-forward the actual recording durations on the same clock
    // as the game, including the frames spent in a correction.
    await p.addInitScript(require("./road-ear.cjs").install, require("./family-year.cjs").VOICES);
    await p.goto(U); await p.waitForFunction(() => window.__quest);
    await p.evaluate(({ level, id }) => { const q = __quest; Object.assign(q.save(), { gender: "girl", stage: 2, muted: true }); q.closeAll(); q.play("carriles"); cancelAnimationFrame(q.engine.raf); q.unlockAll(); let seed = 7, last = "", err = false; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
      let now = performance.now();
      performance.now = () => now;
      window.family = {
        voiceFrame(dt) { now += dt * 1000; window.advanceVoice(); },
        open() { q.play(id, undefined, undefined, level); const c = q.session(); window.began = c.goal; c.lives = c.maxLives = 14; }, pick: (t, o, c) => { const key = c.cur?.es + c.correct + "|" + c.wrong; if (key !== last) { last = key; err = rnd() < 0.45; } return err ? (t + 1) % o.length : t; } /* one thought for each question, he does not waver */, thumb: (x, y, a) => [x, y, a], numb: () => false, step: () => false, done() {} }; }, { level, id });
    const r = await p.evaluate(play, { id, level, test: "A", fresh: true }).catch((e) => ({ err: String(e.message).split("\n")[0].slice(0, 160) })), began = await p.evaluate(() => window.began), wrong = r.err || errors[0] || (!r.ended && "does not come to an end") || (r.goal > began * 1.5 && "grows with every mistake");
    if (wrong) bad++; console.log(`${wrong ? "WRONG" : "ok"} ${id} asks ${r.goal} (announced ${began}), ${r.right} right, ${r.wrong} wrong, ${r.seconds} s ${wrong || ""}`); await p.close(); }
  console.log(`${bad} of ${n} games wrong`); await b.close(); process.exit(bad ? 1 : 0); })();
