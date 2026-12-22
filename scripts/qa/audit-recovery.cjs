// Independent of solve(). Browser tap plus controlled faults on a throwaway
// profile. Uses the real game/session wrappers, not a fabricated score.
const { webkit } = require("playwright");
const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number);
(async () => {
  const b = await webkit.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    p.on("pageerror", (e) => console.log("PAGE_ERROR", e.message));
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await p.waitForFunction(() => window.__quest);
    const games = await p.evaluate(() => {
      const q = __quest;
      cancelAnimationFrame(q.engine.raf);
      q.closeAll();
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      window.baseline = JSON.stringify(q.save());
      return q.games;
    });
    for (const id of process.argv.length > 2 ? process.argv.slice(2) : games) {
      for (const level of levels) {
        try {
          const pt = await p.evaluate(
            async ({ id, level }) => {
              const q = __quest;
              q.closeAll();
              Object.assign(q.save(), JSON.parse(baseline));
              if (id === "aventura")
                q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
              else q.play(id, undefined, undefined, level);
              const c = q.session(),
                s = c.scene,
                e = q.engine;
              const paint = () => {
                e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
                s.draw(e.g);
              };
              paint();
              for (let i = 0; i < 2; i++)
                await new Promise(requestAnimationFrame);
              paint();
              const realmLevel = id === "aventura" ? (level - 1) % 10 + 1 : level;
              if (s.realm().level !== realmLevel) throw Error("stage");
              const canvas = e.canvas;
              const rect = canvas.getBoundingClientRect();
              const point = {
                x: Math.round(
                  rect.x +
                    rect.width * (0.25 + ((level * 17 + id.length) % 50) / 100),
                ),
                y: Math.round(
                  rect.y +
                    rect.height *
                      (0.32 + ((level * 23 + id.length) % 40) / 100),
                ),
              };
              window.tapped = false;
              canvas.addEventListener(
                "pointerdown",
                () => (window.tapped = true),
                { once: true },
              );
              return point;
            },
            { id, level },
          );
          await p.touchscreen.tap(pt.x, pt.y);
          const result = await p.evaluate(async (level) => {
            if (!window.tapped) throw Error("blocked");
            const q = __quest;
            // A real tap may already have hit a decoy. Isolate the two
            // fault injections in a fresh run with its normal starting lives.
            const id = q.session().def.id;
            q.closeAll();
            if (id === "aventura")
              q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
            else q.play(id, undefined, undefined, level);
            const c = q.session(),
              s = c.scene;
            const step = () => {
              c.tick(1 / 60);
              s.update(1 / 60);
              c.fx.update(1 / 60);
            };
            for (let i = 0; i < 10; i++) step();
            const advance = () => c.tick(0.05);
            // Measure the two fault paths without waiting for an enemy or reusing
            // a target selected by the solver. No changes to production saves.
            const before = c.wrong,
              progress = c.progress;
            c.hurt(350, 500);
            if (c.wrong !== before || c.progress !== progress)
              throw Error("hazard graded");
            advance();
            const lives = c.lives,
              round = c.round(3);
            c.answer(false, 350, 500, round.target);
            c.hurt(350, 500);
            if (
              c.wrong !== before + 1 ||
              c.progress !== progress ||
              c.lives !== lives - 1
            )
              throw Error("miss");
            if (c.over) throw Error("early death");
            // Inspect the canvas text for the same miss and its fast correction.
            const hud = () => {
              const g = q.engine.g,
                original = g.fillText,
                lines = [];
              g.save();
              try {
                g.fillText = function (text, ...args) {
                  lines.push(String(text));
                  original.call(this, text, ...args);
                };
                s.draw(g);
              } finally {
                g.fillText = original;
                g.restore();
              }
              return lines;
            };
            const reveal = round.target.es + " · " + round.target.en;
            if (!hud().some((line) => line.includes("Needed   " + reveal)))
              throw Error("missing correction");
            const retry = c.round(3);
            if (retry.target.id !== round.target.id)
              throw Error("discarded word");
            advance();
            const points = s.caravan().points;
            document.querySelector("#pal-race").parentElement.click();
            if (!c.assisted) throw Error("hint");
            c.answer(true, 350, 500, retry.target);
            const feedback = hud();
            if (
              feedback.some((line) => line.includes("Needed   " + reveal)) ||
              !feedback.includes("✓  " + reveal)
            )
              throw Error("stale correction after successful retry");
            if (
              c.progress !== progress + 1 ||
              s.caravan().points !== points ||
              !s.caravan().helped
            )
              throw Error("assisted");
            advance();
            for (let j = 0; j < 12 && !c.over; j++) c.hurt(350, 500);
            if (!c.over) throw Error("no loss");
            step();
            for (
              let i = 0;
              i < 30 && !document.querySelector("[data-quick-retry]");
              i++
            )
              await new Promise(requestAnimationFrame);
            const button = document.querySelector("[data-quick-retry]");
            if (!button || button.textContent.length < 15)
              throw Error("no gap");
            button.click();
            let frames = 1;
            while (q.session() === c && frames < 62) {
              step();
              frames++;
            }
            const retryScene = q.session().scene;
            const realmLevel = id === "aventura" ? (level - 1) % 10 + 1 : level;
            const map = id === "aventura" ? s.dbg().level : "";
            if (frames >= 60 || retryScene.realm().level !== realmLevel ||
                (map && retryScene.dbg().level !== map))
              throw Error("retry " + frames);
            return [frames, map];
          }, level);
          console.log("PASS", id, level, ...result);
        } catch (err) {
          console.log("FAIL", id, level, err.message.split("\n")[0]);
        }
      }
    }
  } finally {
    await b.close();
  }
})();
