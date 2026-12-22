// Exercise the real grading and canvas presentation without using the solver.
const { chromium, webkit } = require("playwright");

const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number);

async function audit(browserType, mobile) {
  const browser = await browserType.launch();
  try {
    const page = await browser.newPage(
      mobile ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
             : { viewport: { width: 1152, height: 760 } },
    );
    page.on("pageerror", (error) => { throw error; });
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const games = await page.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      cancelAnimationFrame(q.engine.raf);
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      return q.games;
    });
    let failures = 0;
    const ids = process.argv.length > 2 ? process.argv.slice(2) : games;
    for (const id of ids) {
      const result = await page.evaluate(({ id, levels }) => {
        const q = window.__quest;
        const engine = q.engine;
        const context = engine.g;
        const original = {
          arc: context.arc,
          stroke: context.stroke,
          fillText: context.fillText,
        };
        let radius = 0;
        let strokes;
        let lines;
        context.arc = function (x, y, r, start, end, anticlockwise) {
          radius = r;
          return original.arc.call(this, x, y, r, start, end, anticlockwise);
        };
        context.stroke = function (...args) {
          strokes.push([this.strokeStyle, radius]);
          return original.stroke.apply(this, args);
        };
        context.fillText = function (label, ...args) {
          lines.push(String(label));
          return original.fillText.call(this, label, ...args);
        };
        const start = (level) => {
          q.closeAll();
          if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
          else q.play(id, undefined, undefined, level);
          return q.session();
        };
        const draw = (session) => {
          lines = [];
          strokes = [];
          radius = 0;
          context.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
          session.scene.draw(context);
          session.fx.draw(context);
          return { strokes, lines };
        };
        const step = (session, frames) => {
          for (let i = 0; i < frames; i++) {
            session.tick(1 / 60);
            session.scene.update(1 / 60);
            session.fx.update(1 / 60);
          }
        };
        const errors = [];
        let milestones = 0;
        const maps = [];
        try {
          for (const level of levels) {
            const session = start(level);
            const realmLevel = id === "aventura" ? (level - 1) % 10 + 1 : level;
            if (session.scene.realm().level !== realmLevel) throw Error(id + " stage " + level);
            if (id === "aventura") maps.push(session.scene.dbg().level);
            const target = session.round(3).target;
            const startLives = session.lives;
            session.answer(false, 360, 500, target);
            step(session, 12);
            const miss = draw(session);
            const hasRing = (frame, ink) => frame.strokes.some(
              ([color, radius]) => color === ink && radius >= 130,
            );
            if (session.lives !== startLives - 1 ||
                !miss.lines.includes("−1 ♥   Needed   " + target.es + " · " + target.en) ||
                !hasRing(miss, "#ff9385")) {
              errors.push({ level, check: "visible loss" });
            }
            const retry = session.round(3).target;
            session.answer(true, 360, 500, retry);
            step(session, 12);
            const hit = draw(session);
            if (retry.id !== target.id || !hit.lines.includes("✓  " + target.es + " · " + target.en) ||
                !hasRing(hit, "#71ffbe") || !hit.lines.includes("★")) {
              errors.push({ level, check: "visible recovery and reward", lines: hit.lines.slice(-12) });
            }
            if (session.goal > 3) {
              milestones++;
              session.answer(true, 350, 500, session.round(3).target);
              const beforeMilestone = session.extraCoins;
              session.answer(true, 350, 500, session.round(3).target);
              const milestone = draw(session);
              if (session.extraCoins < beforeMilestone + 1 || !milestone.lines.includes("¡tres! +1")) {
                errors.push({ level, check: "streak payout", lines: milestone.lines.slice(-12) });
              }
            }
          }
        } finally {
          Object.assign(context, original);
        }
        return { errors, milestones, maps };
      }, { id, levels });
      failures += result.errors.length;
      console.log(JSON.stringify({ browser: browserType.name(), id, stages: levels.length, ...result }));
    }
    if (failures) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
(async () => {
  await audit(chromium, false);
  await audit(webkit, true);
})().catch((error) => { console.error(error); process.exitCode = 1; });
