// Real-time phone runs. No virtual clock, frame stepping or session mutation.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const url = process.env.QUEST_URL || "http://127.0.0.1:8123/";
async function open(browser, id) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  page.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__quest);
  await page.evaluate((id) => {
    const q = window.__quest;
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.closeAll();
    q.play(id);
    q.unlockAll();
    const pack = q
      .session()
      .pool()
      .filter((w) => w.emoji && w.es.length < 14 && q.hasClip(w.es))
      .slice(0, 60);
    if (pack.length < 10) throw Error("Missing picture pool");
    q.play(id, pack, undefined, 1);
  }, id);
  return page;
}
async function fingers(browser) {
  const p = await open(browser, "carriles");
  const cdp = await p.context().newCDPSession(p);
  const pts = await p.locator("#arcade-controls button").evaluateAll((bs) =>
    bs.map((b, id) => {
      const r = b.getBoundingClientRect();
      return {
        id,
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
        w: r.width,
        h: r.height,
      };
    }),
  );
  assert.equal(pts.length, 4);
  assert(pts.every((b) => b.w >= 56 && b.h >= 56));
  const send = (type, points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(({ id, x, y }) => ({ id, x, y })),
    });
  await p.waitForTimeout(3800);
  await send("touchStart", [pts[0]]);
  await send("touchStart", [pts[0], pts[2]]);
  await p.waitForTimeout(220);
  const state = await p.evaluate(() => {
    const c = __quest.session(),
      d = c.scene.dbg();
    return [
      c.held("left"),
      c.held("up"),
      d.aim,
      d.jump > 0,
      document.querySelectorAll("[data-held]").length,
    ];
  });
  assert.deepEqual(state, [true, true, -1, true, 2]);
  await send("touchEnd", []);
  assert.equal(await p.evaluate(() => __quest.engine.dpadHeld.size), 0);
  await p.close();
  console.log("Concurrent touch PASS");
  await voice();
  async function voice() {
    const page = await open(browser, "invasores");
    await page.evaluate(() => {
      const c = __quest.session(),
        say = c.say,
        ask = c.round;
      window.spoken = [];
      c.say = function (text) {
        window.spoken.push([text, c.t]);
        say.call(this, text);
      };
      c.round = function (...args) {
        const r = ask.apply(this, args);
        window.dock = r.options.indexOf(r.target);
        return r;
      };
      c.scene.act();
    });
    await page.waitForFunction(() => window.spoken.length === 1);
    await page.getByRole("button", { name: "Escuchar", exact: true }).tap();
    await page.waitForFunction(() => window.spoken.length === 2);
    await page.waitForFunction(() => window.spoken.length === 3, null, {
      timeout: 12000,
    });
    const calls = await page.evaluate(() => window.spoken);
    assert.equal(new Set(calls.map((a) => a[0])).size, 1);
    assert(Math.abs(calls[2][1] - calls[1][1] - 6) < 0.1);
    for (const correct of [false, true]) {
      await page.evaluate((correct) => {
        const x = 133 + 227 * ((window.dock + Number(!correct)) % 3);
        __quest.scene().down({ x, y: 890 });
        __quest.scene().up();
      }, correct);
      await page.waitForFunction(
        (correct) =>
          correct
            ? __quest.session().progress === 1
            : __quest.session().wrong === 1,
        correct,
      );
      const n = await page.evaluate(() => window.spoken.length);
      await page.getByRole("button", { name: "Escuchar", exact: true }).tap();
      await page.waitForTimeout(correct ? 7000 : 700);
      assert.equal(
        await page.evaluate(() => window.spoken.length),
        n,
        "Resolved word was replayed",
      );
      if (!correct)
        await page.waitForFunction(() => __quest.scene().dbg().loading);
    }
    await page.close();
    console.log("Speaker, six-second reminder and post-answer silence PASS");
  }
}
async function realtime(browser, id) {
  const p = await open(browser, id);
  await p.evaluate((id) => {
    const c = __quest.session(),
      scene = c.scene;
    const start = performance.now();
    let last = 0;
    function frame(now) {
      if (c.over) {
        window.outcome = {
          id,
          win: c.endWin,
          progress: c.progress,
          goal: c.goal,
          seconds: (now - start) / 1000,
        };
        return;
      }
      if (now - last > 35) {
        if (id === "simon") {
          const state = scene.dbg();
          if (state.phase === "echo" && now - last > 500) {
            const i = state.seq[state.index] * 2;
            scene.down({ x: state.layout[i], y: state.layout[i + 1] });
            last = now;
          } else if (state.phase !== "echo") last = now;
        } else {
          scene.solve();
          last = now;
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, id);
  await p.waitForFunction(
    (id) => {
      const d = __quest.scene().dbg();
      if (id === "simon") return d.phase === "echo" && d.seq.length >= 2;
      return id === "carriles" ? d.fork : d.loading;
    },
    id,
    { timeout: 45000 },
  );
  await p.screenshot({ path: "docs/pilot-phone/" + id + ".png" });
  await p.waitForFunction(() => window.outcome, null, { timeout: 170000 });
  const result = await p.evaluate(() => window.outcome);
  console.log(result);
  assert(result.win && result.progress >= result.goal);
  await p.close();
}
(async () => {
  const browser = await chromium.launch();
  try {
    fs.mkdirSync("docs/pilot-phone", { recursive: true });
    await Promise.all([
      fingers(browser),
      ...["simon", "invasores", "carriles"].map((id) => realtime(browser, id)),
    ]);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
