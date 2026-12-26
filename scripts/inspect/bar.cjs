// THE WORD BAR OF THE 55 GAMES: every one of the 5,000 words goes through it, upright and sideways, in the four ways a game can ask.
//   QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/bar.cjs <p|l> [folder for photos of the worst ones]
// Must be 0: a cut word · a bar higher than its place (it would cover the strip with the ✓) · Spanish under 13 px, English under 10 px · English bigger than the Spanish.
const { chromium } = require("playwright"), path = require("path"); const [, , O = "p", dir] = process.argv, [W, H] = O === "p" ? [393, 750] : [741, 323];
const words = Object.values(require(path.resolve(__dirname, "../../src/quest/data/vocab5000.json"))).flat(9).filter((w) => w && w.es && w.en);
(async () => {
  const b = await chromium.launch(), all = []; const N = 3;
  await Promise.all(Array.from({ length: N }, async (_, part) => {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8150/"); await p.waitForFunction(() => window.__quest); await p.evaluate(() => { const q = __quest; q.closeAll(); for (let i = 0; i < 12; i++) q.learn(i); q.play("ladrillos", undefined, undefined, 3); }); await p.waitForTimeout(2000);
    const mine = words.filter((_, i) => i % N === part).map((w) => [w.es, w.en]);
    for (let i = 0; i < mine.length; i += 100) all.push(...await p.evaluate(async ([list, max]) => {
      const c = __quest.session(), bad = []; c.scene.update = () => {}; const tick = () => new Promise((r) => { const m = new MessageChannel(); m.port1.onmessage = () => r(); m.port2.postMessage(0); });
      for (const [es, en] of list) for (const [k, q] of [["word", { es }], ["word+English", { es, en }], ["meaning", { sub: en }], ["word+meaning", { es, sub: en }]]) {
        c.setPrompt({ say: "", ...q }); const m0 = q.sub ?? q.en ?? "", want = q.es ? q.es + (q.sub === q.es ? "" : m0) : m0; let a; for (let i = 0; i < 200; i++) { await tick(); a = document.querySelector("[data-ask]"); if (a && a.textContent === want) break; } await tick();
        if (!a || !a.children.length || a.textContent !== want) { bad.push([k, es, en, "shows: " + a?.textContent]); continue; }
        const box = a.parentElement.getBoundingClientRect(), z = a.getBoundingClientRect().width / a.offsetWidth, f = [...a.children].map((e) => [e, parseFloat(getComputedStyle(e).fontSize) * z]), why = [];
        for (const [e] of f) if (e.scrollWidth > e.clientWidth + 1) why.push("cut: " + e.textContent);
        if (box.bottom > max) why.push("bar ends at " + box.bottom.toFixed(1)); if (q.es && f[0][1] < 13) why.push("Spanish " + f[0][1].toFixed(1)); if (f.at(-1)[1] < 10) why.push("small " + f.at(-1)[1].toFixed(1)); if (q.es && f[1] && f[1][1] > f[0][1]) why.push("English bigger");
        if (why.length) bad.push([k, es, en, why.join(" · ")]);
      } return bad;
    }, [mine.slice(i, i + 100), O === "p" ? 123 : 54.6]));
    if (dir && !part) for (const [i, q] of [{ es: "agua", en: "water" }, { es: "la contaminación", en: "the pollution" }, { es: "¡Cierra la puerta, por favor!", en: "Close the door, please!" }, { es: "negocio", sub: "business" }, { es: "responsabilidad", sub: "responsibility" }, { sub: "to take advantage of something" }, { es: "Yo tengo mucha hambre hoy", en: "I am very hungry today" }, { sub: "♫" }].entries()) { await p.evaluate((q) => __quest.session().setPrompt({ say: "", ...q }), q); await p.waitForTimeout(120); await p.screenshot({ path: `${dir}/bar-${O}-${i}.png`, clip: { x: 0, y: 0, width: W, height: O === "p" ? 130 : 80 } }); }
  }));
  for (const x of all.slice(0, 60)) console.log(x.join(" | ")); console.log(`${O}: ${words.length} words x 4, ${all.length} faults`); await b.close();
})();
