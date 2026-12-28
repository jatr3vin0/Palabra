// A springboard and a creature occupy the same spot during a single tick.
// Set up contact directly. Neither the answers nor the result are simulated.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ serviceWorkers: "block" });
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    const results = await p.evaluate(() => {
      const q = __quest;
      q.closeAll();
      Object.assign(q.save(), { gender: "boy", muted: true });
      q.learn(0);
      cancelAnimationFrame(q.engine.raf);
      const rows = [];
      for (let level = 1; level <= 10; level++) {
        q.play("pompas", undefined, undefined, level);
        const c = q.session(),
          s = c.scene;
        s.resume?.();
        for (let i = 0; i < 600 && s.dbg().read > 0; i++) {
          c.tick(1 / 60);
          s.update(1 / 60);
        }
        s.act();
        const { beasts, hero, bubbles, bounces } = s.dbg();
        const victim = beasts.find((a) => !a.gone && !a.trapped);
        Object.assign(victim, { x: 357, y: 620 });
        Object.assign(hero, { x: 357, y: 598, vx: 0, vy: 60 });
        bubbles.length = 0;
        bubbles.push({
          x: 357,
          y: 620,
          vx: 0,
          age: 0.29,
          color: 0,
          gone: false,
        });
        c.tick(1 / 60);
        s.update(1 / 60);
        const after = s.dbg();
        rows.push({
          level,
          bounce: after.bounces - bounces,
          trapped: victim.trapped,
          spent: !after.bubbles.some((b) => b.gone),
        });
      }
      return rows;
    });
    console.log(JSON.stringify(results));
    for (const row of results) {
      assert.equal(row.bounce, 1);
      assert.equal(row.trapped, false);
      assert.equal(row.spent, true);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
