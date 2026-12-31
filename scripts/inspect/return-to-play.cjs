// Real sessions and event handlers. Keep delivering frames during the call:
// some interruptions don't fully suspend the browser. No OS telephony here.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const trials = [
  [375, 548, "hidden"],
  [667, 320, "restore"],
  [1366, 768, "focus"],
];
async function check(driver) {
  const browser = await driver.launch();
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: "block" });
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    const games = await p.evaluate(() => {
      const q = window.__quest;
      Object.assign(q.save(), { gender: "girl", stage: 2, muted: true });
      q.closeAll();
      q.unlockAll();
      window.callEvent = (how) => {
        if (how === "hide" || how === "show") {
          const hidden = how === "hide";
          Object.defineProperties(document, {
            hidden: { value: hidden, configurable: true },
            visibilityState: { value: hidden ? "hidden" : "visible", configurable: true },
          });
          document.dispatchEvent(new Event("visibilitychange"));
        } else if (how.startsWith("page")) window.dispatchEvent(new PageTransitionEvent(how, { persisted: true }));
        else window.dispatchEvent(new Event(how));
      };
      return q.games;
    });
    assert.equal(new Set(games).size, 55);
    let bad = 0;
    for (const [w, h, how] of trials) {
      await p.setViewportSize({ width: w, height: h });
      for (const id of games) {
        if (process.argv[2] && !process.argv.slice(2).includes(id)) continue;
        try {
          await p.evaluate((id) => {
            const q = window.__quest;
            q.closeAll();
            if (id === "aventura") q.pickLevel(0, 0);
            else q.play(id, undefined, undefined, 1);
          }, id);
          await p.waitForFunction((id) => {
            const c = __quest.session();
            return c && c.def.id === id && __quest.ready() && c.t > 0 && !c.over;
          }, id);
          const start = await p.evaluate((how) => {
            const q = __quest,
              c = q.session(),
              e = q.engine;
            window.beforeCall = c;
            window.snapshotCall = () => [
              c.t,
              c.progress,
              c.correct,
              c.wrong,
              c.lives,
              c.score,
              c.playLeft,
              c.correcting,
              c.over,
              c === q.session(),
            ];
            e.dpadHeld.add("right");
            if (how === "hidden") {
              callEvent("blur");
              callEvent("hide");
              callEvent("hide");
            }
            if (how === "restore") callEvent("pagehide");
            if (how === "focus") callEvent("blur");
            return snapshotCall();
          }, how);
          // A phone can rotate or lose its connection while the tab is away.
          if (how === "hidden") {
            await p.context().setOffline(true);
            await p.setViewportSize({ width: 667, height: 320 });
          }
          const away = await p.evaluate(async (how) => {
            const frame = () => new Promise((r) => requestAnimationFrame(r));
            for (let i = 0; i < 6; i++) await frame();
            const frozen = snapshotCall();
            const held = __quest.engine.dpadHeld.size;
            if (how === "hidden") {
              callEvent("show");
              callEvent("focus");
            } else if (how === "restore") callEvent("pageshow");
            else callEvent("focus");
            return { frozen, held };
          }, how);
          if (how === "hidden") {
            await p.setViewportSize({ width: w, height: h });
            await p.context().setOffline(false);
          }
          if (how !== "focus") {
            const resume = p.locator("[data-return-game]");
            await p.waitForTimeout(110);
            const still = await p.evaluate(() => snapshotCall());
            const visible = await resume.isVisible();
            if (visible) {
              if (how === "hidden") await resume.tap();
              else {
                await resume.focus();
                await p.keyboard.press("Enter");
              }
            }
            assert.equal(still[0], start[0], "time moved before resume " + (still[0] - start[0]));
            assert.deepEqual(still, start, "turn changed during call");
            assert(visible, "missing play button");
          }
          assert.equal(away.held, 0, "latched control");
          assert.deepEqual(away.frozen, start, "play moved while away");
          await p.waitForFunction(
            (t) =>
              beforeCall === __quest.session() && beforeCall.t > t && !document.querySelector("[data-return-game]"),
            start[0],
          );
          console.log("ok", driver.name(), how, id);
        } catch (e) {
          bad++;
          console.log("BAD", driver.name(), how, id, String(e.message).split("\n")[0].slice(0, 170));
          await p.context().setOffline(false);
          await p
            .evaluate(() => {
              callEvent("show");
              callEvent("focus");
              document.querySelector("[data-return-game]")?.click();
            })
            .catch(() => {});
        }
      }
    }
    // Pause while a missed word is being explained. The returning child
    // must see it again, with no second penalty or lost control of the next turn.
    await p.setViewportSize({ width: 375, height: 548 });
    await p.evaluate(() => {
      __quest.closeAll();
      __quest.play("bandejas", undefined, undefined, 4);
    });
    await p.waitForFunction(() => __quest.ready() && !!__quest.session()?.cur);
    const word = await p.evaluate(() => {
      const c = __quest.session();
      c.answer(false, 360, 480, c.cur);
      return c.cur.es;
    });
    await p.waitForFunction((es) => document.querySelector("[data-solution]")?.dataset.solution === es, word);
    const before = await p.evaluate(() => {
      callEvent("hide");
      return snapshotCallForMiss();
      function snapshotCallForMiss() {
        const c = __quest.session();
        return [c.t, c.wrong, c.lives, c.score, c.correcting];
      }
    });
    await p.waitForTimeout(2200);
    await p.evaluate(() => callEvent("show"));
    await p.locator("[data-return-game]").tap();
    await p.waitForTimeout(300);
    assert.deepEqual(
      await p.evaluate(() => {
        const c = __quest.session();
        return [c.t, c.wrong, c.lives, c.score, c.correcting];
      }),
      before,
    );
    assert.equal(await p.locator("[data-solution]").getAttribute("data-solution"), word);
    await p.waitForFunction((t) => !__quest.session()?.correcting && __quest.session()?.t > t, before[0]);
    assert.equal(await p.evaluate(() => __quest.session().wrong), before[1]);
    console.log("ok", driver.name(), "missed-word");
    assert.deepEqual(errors, []);
    assert.equal(bad, 0);
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const d of [chromium, webkit]) await check(d);
  console.log("return complete");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
