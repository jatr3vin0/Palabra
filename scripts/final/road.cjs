// scripts/final/road.cjs <road 1..40> <WxH> <err> <seeds a,b,c> : the family's thumb on one road, several times
const { chromium } = require("playwright"), F = require("../inspect/family-year.cjs"), U = (process.env.QUEST_URL || "http://127.0.0.1:8162/");
const [, , K, size, err, seeds] = process.argv, k = K - 1, [w, h] = size.split("x").map(Number);
(async () => { const b = await chromium.launch();
  for (const seed of seeds.split(",").map(Number)) { const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }); await x.addInitScript(F.hands, F.VOICES); const p = await x.newPage(); const seen = new Set(); p.on("request", (r) => { const m = /\/hero\/((?:art|road|cast|bg)\/[^?]+)\.webp/.exec(r.url()); if (m) seen.add(m[1]); });
    await p.goto(U + "favicon.png"); await p.evaluate((s) => { sessionStorage.T0 = String(Date.UTC(2027, 0, 9, 16)); sessionStorage.seed = String(s); }, seed); await p.goto(U);
    for (let i = 0; i < 600 && !(await p.evaluate(() => !!window.__quest)); i++) await p.waitForTimeout(100);
    await p.evaluate((k) => { const q = __quest, s = q.save(); s.gender = "boy"; s.route = k; q.closeAll(); for (let i = 0; i <= k; i++) q.learn(i); q.closeAll(); q.path(k); }, k); await p.evaluate(() => fam.run(3000));
    for (let i = 0; i < 300 && (await p.evaluate(() => fam.where())) !== "road"; i++) { await p.evaluate(() => fam.run(500)); if (i > 20) await p.waitForTimeout(200); } // the pictures of the road come in real time, also when the played time runs fast
    await p.evaluate((n) => { window.immortal = true; window.knocks = n; }, +(process.env.KNOCKS || 0)); await p.evaluate(F.fair, { policy: "walk", seed }); await p.evaluate(F.thumb, { offset: seed % 5, skip: seed % 10, slips: seed });
    // The family pilot advances one 50 ms frame at a time. Only count
    // actual movement on the road or a flight with coins and no question.
    await p.evaluate(() => {
      const {run,link} = __path, d = run.debug(), host = link.config.host;
      const frame = window.beforeGlass, speak = host.speak;
      let play = 0, last = "", prev = d.playTime();
      window.gaps = [];
      window.plan = host.runs.flat();
      window.nextWord = 0;
      window.beforeGlass = () => {
        const current = d.playTime();
        if (d.portal()?.s.phase === "coins") play += .05;
        else if (current > prev) play += Math.min(.05, current - prev);
        prev = current;
        frame();
      };
      host.speak = (es, how, ...args) => {
        if (how === "word" && (es !== last || play > 0) && (d.s.picking || d.portal())) {
          if (last) window.gaps.push(+play.toFixed(2));
          // Extra practice can be interleaved, but no scheduled word
          // may disappear when a fast player reaches the exit early.
          if (es === window.plan[window.nextWord]) window.nextWord++;
          last = es;
          play = 0;
        }
        return speak(es, how, ...args);
      };
    });
    const r = await p.evaluate(F.road, { err: +err, seed, stop: Infinity }); const { steps, ...rest } = r; console.log("road", K, size, "seed", seed, r.won ? "WON" : r.stuck ? "STUCK" : "lost", JSON.stringify(rest).slice(0, 900)); if (steps) { console.log(steps.join("\n")); await p.screenshot({ path: `${process.env.OUT || require("os").tmpdir()}/road-${K}-${seed}.png` }); }
    const { gaps, skipped } = await p.evaluate(() => ({ gaps: window.gaps, skipped: window.plan.slice(window.nextWord) }));
    if (r.won && skipped.length) {
      console.error("Missing scheduled words", skipped);
      process.exitCode = 1;
    }
    console.log("play gaps", K, JSON.stringify(gaps));
    if (r.won && (!gaps.length || gaps.some(gap => gap < 14.9))) process.exitCode = 1;
    await x.close(); }
  await b.close(); })();
