// Run against the standalone arcade HTML following a static build.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

(async () => {
  for (const [driver, width, height] of [[chromium, 1280, 800], [webkit, 390, 844], [webkit, 844, 390]]) {
    const browser = await driver.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000 });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      const url = pathToFileURL(resolve(process.argv[2]));
      url.search = "?game=aventura&level=1";
      await page.goto(url.href);
      if (width < 1000) await page.tap("#play"); else await page.click("#play");
      await page.waitForFunction(() => window.__quest?.session());
      const result = await page.evaluate(() => {
        const q = window.__quest;
        cancelAnimationFrame(q.engine.raf);
        const evidence = [];
        for (const level of [1, 6, 10, 14, 19, 23, 26, 30, 32]) {
          q.closeAll();
          Object.assign(q.save(), { gender: "boy", stage: 2, muted: true });
          q.pickLevel((level - 1) >> 2, (level - 1) % 4);
          const c = q.session(), s = c.scene;
          const seen = [];
          let frame = 0, grades = 0;
          const burst = c.fx.burst.bind(c.fx), answer = c.answer.bind(c);
          c.fx.burst = (x,y,color,n) => {
            const event = color === "#ffbd55" && n === 36 ? "impact"
              : color === "#7ef8ff" && n === 54 ? "shockwave"
                : color === "#84efff" && n === 16 ? "hit" : "";
            if (event) {
              const d = s.dbg();
              seen.push({ event, frame, time: d.stompTime, gear: d.gear, bits: d.gearBits,
                grades, progress: c.progress, correct: c.correct, wrong: c.wrong, points: d.points, x, y });
            }
            return burst(x,y,color,n);
          };
          c.answer = (...args) => { grades++; return answer(...args); };
          for (; frame < 10600 && !c.over && !s.encounter?.(); frame++) {
            if (frame % 6 === 0) s.solve();
            c.tick(1/60);
            s.update(1/60);
            c.fx.update(1/60);
          }
          for (const [i,event] of seen.entries()) if (event.event === "shockwave") {
            const origin = seen.slice(0,i).reverse().find(e => e.event === "impact");
            if (origin && origin.gear === "botas" && origin.bits & 1 && event.frame > origin.frame &&
                event.grades === origin.grades && event.progress === origin.progress &&
                event.correct === origin.correct && event.wrong === origin.wrong) {
              const enemies = seen.filter(e => e.event === "hit" && e.frame === event.frame);
              evidence.push({level, first:origin.frame, second:event.frame,
                originalTime:origin.time, laterTime:event.time, grades:event.grades, enemies});
            }
          }
          if (evidence.length >= 3 && evidence.some(e => e.enemies.length)) break;
        }
        return evidence;
      });
      assert.deepEqual(errors, []);
      assert.ok(result.length >= 3, JSON.stringify(result));
      assert.ok(result.some(e => e.enemies.length), "No native enemy was observed in the delayed wave");
      console.log(JSON.stringify({ browser: driver.name(), width, pairs: result.length,
        physicalHits: result.filter(e => e.enemies.length).length, examples: result.slice(0, 4) }));
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
