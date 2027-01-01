// Production browser exercise. Seed earlier wins only. No overrides of game time, mission progress or answers.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
const sport = process.env.SPORT || "aviones";
const level = +process.env.LEVEL || 12,
  base = process.env.QUEST_URL || process.env.URL || "http://127.0.0.1:8227/";
const where = (process.env.SHOTS || "/tmp") + "/";
const wk = !!process.env.WK,
  suffix = sport + (wk ? "wk" : "ch") + level;
(async () => {
  const b = await (wk ? webkit : chromium).launch();
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 647 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 320));
    });
    await p.addInitScript(() => {
      window.__palDirect = 1;
      delete CanvasRenderingContext2D.prototype.roundRect;
    });
    if (level > 1) {
      // An isolated returning player has beaten each preceding mission.
      await p.goto(base);
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(async ({ sport, level }) => {
        const scores = (__quest.save().cleared ??= {});
        for (let i = 1; i < level; i++) scores["worlds|" + sport + "|" + i] = 2;
        await __quest.copyNow();
      }, { sport, level });
    }
    await p.goto(base + "?mundos=" + sport + "&level=" + level + "&fps=1&inspect=1");
    const snap = (name) => p.screenshot({ path: where + "world-" + suffix + "-" + name + ".png" });
    await p.waitForSelector("#wStart");
    assert.equal(await p.locator(".wLevels [aria-pressed=true]").getAttribute("data-level"), String(level));
    assert.equal(await p.locator(".wLevels button:enabled").count(), level);
    await p.tap("#wStart", { timeout: 12000 });
    let lessons = 0,
      wrong = false,
      held = false,
      answers = 0,
      paused = false,
      j = 0,
      phase = -1,
      prev = 0;
    const start = Date.now();
    let sideways = false,
      recalled = false,
      lastCall = -1,
      group = 0,
      groups = 0;
    const returnFromCall = async (blur) => {
      const before = await p.evaluate((first) => {
        const snapshot = worldCheck();
        if (first) window.dispatchEvent(new Event("blur"));
        window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
        return snapshot;
      }, blur);
      await p.waitForTimeout(350);
      const frozen = await p.evaluate(() => {
        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
        return worldCheck();
      });
      assert.deepEqual([frozen.t, frozen.target, frozen.progress], [before.t, before.target, before.progress]);
      assert.equal(
        await p.locator(".wCurtain .wLaunch:visible, [data-return-game]:visible").count(),
        1,
        "One resume button",
      );
      await p.tap(".wCurtain .wLaunch", { timeout: 4000 });
      await p.waitForSelector(".wCurtain .wLaunch, [data-return-game]", { state: "detached", timeout: 3000 });
    };
    while (Date.now() - start < (process.env.SMOKE ? 108000 : 530000)) {
      assert.deepEqual(errors, []);
      const state = await p.evaluate(() => {
        const m = document.querySelector("[data-meet]");
        if (m) {
          const w = m.dataset.now;
          const a = [...m.querySelectorAll("[data-word],[data-find],[data-match],[data-skip]")].find(
            (e) => e.hasAttribute("data-skip") || [e.dataset.word, e.dataset.find, e.dataset.match].includes(w),
          );
          const d = a?.getBoundingClientRect(),
            r = m.querySelector(".meet-speaker svg")?.getBoundingClientRect();
          return {
            m: true,
            a: d && [d.x + d.width / 2, d.y + d.height / 2],
            speaker: r && r.width,
            low: Math.max(
              0,
              ...[...m.querySelectorAll("[data-find]")].map((e) => e.getBoundingClientRect().bottom),
            ),
          };
        }
        return {
          ...window.worldCheck?.(),
          power: !!document.querySelector("[data-power]"),
          end: document.querySelector("[data-finish]")?.dataset.finish,
        };
      });
      if (state.m) {
        if (lessons++ % 12 === 0) await snap("lesson");
        assert(!state.speaker || state.speaker < 59);
        assert(state.low <= 648);
        if (state.a) await p.touchscreen.tap(...state.a);
        await p.waitForTimeout(810);
        continue;
      }
      if (state.end) {
        await p.mouse.up();
        held = false;
        await snap("result");
        if (process.env.LATE) {
          assert.equal(state.end, "loss");
          assert(answers > 8 && answers < 31);
          assert.equal(await p.locator(".wTreasure").count(), 0);
          await p.locator(".wCurtain .wLaunch").first().click();
          await p.waitForFunction(() => window.worldCheck?.().progress >= 8);
          const a = await p.evaluate(() => worldCheck());
          assert(a.t > 35 && a.wrong >= 3 && a.reviews[1] === a.wrong);
          assert(a.echo || !a.options);
          await p.reload();
          await p.waitForSelector("#wStart");
          assert.equal(await p.locator(".wLevels button:enabled").count(), level, "Loss or retry opened a new mission");
          assert.equal(await p.locator('[data-level="' + level + '"] sup').count(), 0);
          console.log("ok late loss and retry", a.t, a.wrong);
          return;
        }
        console.log(
          "result",
          state.end,
          answers,
          lessons,
          Math.round((Date.now() - start) / 1000),
          await p.locator("body").innerText(),
        );
        assert.equal(state.end, "win");
        assert(answers >= 8);
        assert(recalled && groups >= 10 && group >= 2, "Need repeated pairs through the boss");
        assert(await p.locator(".wPraise").textContent());
        const chest = p.locator(".wTreasure .pal-next").filter({hasText:"Abrir"});
        await chest.first().tap({ timeout: 9000 });
        const reward = p.locator(".wTreasure button").filter({ hasText: "Genial" });
        await reward.first().waitFor();
        const prize = await p.locator(".wTreasure").innerText();
        await p.reload();
        await reward.first().waitFor({ timeout: 9000 });
        assert.equal(await p.locator(".wTreasure").innerText(), prize);
        await reward.first().click();
        await p.locator(".wTreasure").waitFor({ state: "detached" });
        await p.reload();
        await p.waitForSelector("#wStart");
        assert.equal(await p.locator(".wTreasure").count(), 0);
        await p.waitForSelector('[data-level="' + level + '"] sup', { timeout: 9000 });
        assert.equal(await p.locator(".wLevels button:enabled").count(), Math.min(15, level + 1));
        return;
      }
      if (!state.id) {
        await p.waitForTimeout(350);
        continue;
      }
      if (state.power) {
        await p.mouse.up();
        await p.tap('[data-power="2"]');
        held = false;
        continue;
      }
      if (state.options) {
        // Keep HOLD uninterrupted until all three simultaneous taps have been tried.
        if (!process.env.HOLD && answers < 2) await returnFromCall(answers === 0);
        if (process.env.TURN && !sideways) {
          await p.setViewportSize({ width: 667, height: 320 });
          sideways = true;
          await p.waitForTimeout(280);
        }
        await p.waitForSelector("[data-pick]", { timeout: 3000 });
        const boxes = await p.locator("[data-pick]").evaluateAll((all) =>
          all.map((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.left >= -1 &&
              r.top >= -1 &&
              r.bottom <= innerHeight + 1 &&
              r.right <= innerWidth + 1 &&
              e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            );
          }),
        );
        assert.equal(boxes.length, state.options.length);
        assert(boxes.every(Boolean), "Unreachable picture");
        console.log("radio", Math.round(state.t), state.progress, state.mode, state.options.length);
        assert.deepEqual(state.outside, []);
        if (lastCall >= 0 && state.t - lastCall > 6) {
          assert(group >= 2 && group <= 3, "One call or too many in a group");
          assert(state.t - lastCall >= 15 && state.t - lastCall <= 20.2, "Play window out of range");
          groups++;
          group = 0;
        }
        group++;
        lastCall = state.t;
        if (answers >= 3 * (1 + Math.floor(state.t / 15))) throw Error("Too many deals for elapsed play");
        if (!process.env.HOLD) {
          await p.mouse.up();
          held = false;
        }
        await p.waitForTimeout(400);
        if (answers === 0) {
          await snap("question");
          await p.locator(".wBeacon").evaluate((el) => {
            el.focus();
            el.addEventListener("click", () => (el.dataset.count = String(1 + Number(el.dataset.count || 0))));
          });
          await p.keyboard.press("Enter");
          await p.keyboard.press("Space");
          assert.equal(await p.locator(".wBeacon").getAttribute("data-count"), "2");
        }
        let i = state.options.indexOf(state.target);
        if (process.env.MISS && !wrong) {
          i = (i + 1) % state.options.length;
          wrong = true;
        }
        const missEcho = state.echo && (!recalled || process.env.LATE);
        if (missEcho) i = (i + 1) % state.options.length;
        if (state.echo && (await p.locator(".wRail").count())) {
          const b = await p.locator(".wRail").boundingBox();
          const c = await p.locator('[data-pick="' + i + '"]').boundingBox();
          if (!recalled) await snap("lanes");
          await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
          await p.mouse.down();
          await p.mouse.move(c.x + c.width / 2, b.y + b.height / 2, { steps: 4 });
          await p.mouse.up();
        } else await p.tap('[data-pick="' + i + '"]', { timeout: 4000 });
        if (missEcho) {
          await p.waitForSelector(".wFeedback");
          const charged = await p.evaluate(() => worldCheck());
          assert.equal(charged.wrong, state.wrong + 1);
          assert.equal(charged.reviews[1], state.reviews[1] + 1);
          const start = await p.evaluate(() => worldCheck().t);
          await p.waitForTimeout(520);
          if (!process.env.LATE || charged.wrong < 3)
            assert.equal(await p.evaluate(() => worldCheck().t), start, "The course moved under feedback");
          await p.waitForSelector(".wFeedback", { state: "detached" });
          recalled = true;
        }
        answers++;
        await p.waitForTimeout(250);
        continue;
      }
      if (!paused && state.t > 15) {
        await p.mouse.up();
        held = false;
        await p.tap(".wStatus button");
        await p.waitForTimeout(700);
        const a = await p.evaluate(() => window.worldCheck().t);
        await p.waitForTimeout(500);
        assert.equal(a, await p.evaluate(() => window.worldCheck().t));
        await p.tap(".wCurtain .wLaunch");
        paused = true;
        if (process.env.HOLD) {
          // The steering pointer may still be down when a call arrives.
          await p.mouse.move(180, 380);
          await p.mouse.down();
          await returnFromCall(true);
          await p.mouse.up();
          await returnFromCall(false);
        }
        if (process.env.SMOKE) {
          assert(state.progress > 0 && answers >= 3);
          assert.deepEqual(state.outside, []);
          console.log("smoke ok", sport, level, answers, state.progress, state.points);
          return;
        }
      }
      if (state.stage !== phase && state.age > 3.1) {
        phase = state.stage;
        await snap("phase" + phase);
      }
      if (state.t >= prev) {
        console.log(
          Math.round(state.t),
          state.stage,
          state.points,
          state.need,
          state.progress,
          state.draws,
          state.tri,
        );
        prev = state.t + 10;
      }
      if (sideways && answers >= 3) {
        await p.setViewportSize({ width: 375, height: 647 });
        sideways = false;
      }
      const width = sideways ? 667 : 375,
        height = sideways ? 320 : 647;
      // Steer to the same gold beacon the pilot sees, through pointer input.
      const beacon = state.course;
      await p.mouse.move(
        beacon
          ? width * (0.5 + (beacon.x / 11) * Math.min(1, (1.51 * height) / width))
          : sideways
            ? 320
            : 187 + 112 * Math.sin(state.t * (state.stage === 4 ? 0.69 : 1.3)),
        beacon ? height * (0.308 + (beacon.z * ((sideways ? 0.86 : 0.835) - 0.308)) / 12) : sideways ? 234 : 479,
      );
      if (!held) {
        await p.mouse.down();
        held = true;
      }
      if ((beacon?.action && beacon.inside) || j++ % 17 === 0) await p.keyboard.press("Space");
      await p.waitForTimeout(142);
    }
    await snap("timeout");
    throw Error("No conclusion");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
