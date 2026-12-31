// Exercise the cost of a miss via the live game's answer path, including games
// that do not install the coach wrapper. Only the saved review state is staged.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");

async function check(driver) {
  const b = await driver.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 430, height: 790 },
      serviceWorkers: "block",
    });
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => {
      const q = __quest;
      Object.assign(q.save(), { gender: "girl", stage: 2, muted: true });
      q.closeAll();
      q.unlockAll();
    });
    for (const game of ["invasores", "bandejas", "ladrillos"]) {
      for (const state of ["retry", "waiting", "shown"]) {
        await p.evaluate((id) => {
          __quest.closeAll();
          __quest.play(id, undefined, undefined, 6);
        }, game);
        await p.waitForFunction(
          (id) =>
            __quest.ready() &&
            __quest.session()?.def.id === id &&
            !!__quest.session()?.cur,
          game,
          { timeout: 15000 },
        );
        const r = await p.evaluate((state) => {
          const q = __quest,
            s = q.session(),
            word = s.cur;
          q.study(word.id);
          const c = q.card(word.id);
          c.refresh = state;
          const hp = () => s.lives + s.shield + s.revive;
          const initial = hp(),
            wrong = s.wrong,
            progress = s.progress;
          const miss = () => s.answer(false, 360, 480, word, false, 3);
          const staged = q.card(word.id).refresh;
          miss();
          const first = initial - hp();
          miss(); // simultaneous input during the correction must be harmless
          const duplicate = initial - hp();
          s.advanceCorrection(10);
          q.card(word.id).refresh = "retry";
          miss();
          return {
            staged,
            first,
            duplicate,
            total: initial - hp(),
            misses: s.wrong - wrong,
            credit: s.progress - progress,
          };
        }, state);
        const cost = state === "shown" ? 1 : 0;
        assert.deepEqual(
          r,
          {
            staged: state,
            first: cost,
            duplicate: cost,
            total: 1,
            misses: 2,
            credit: 0,
          },
          game + " " + state + " " + JSON.stringify(r),
        );
        console.log("ok", driver.name(), game, state);
      }
    }
  } finally {
    await b.close();
  }
}
(async () => {
  for (const driver of [chromium, webkit]) await check(driver);
  console.log("costs verified");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
