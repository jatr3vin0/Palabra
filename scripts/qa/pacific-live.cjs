// Real-time WebKit replay. No clock, audio, gate or physics overrides.
const { webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const b = await require("./browser.cjs").launch();
  try {
    const page = await b.newPage({
      viewport: { width: 393, height: 668 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await page.waitForFunction(() => window.__quest);
    await page.evaluate(() => {
      window.__palabraQA = true;
      const q = window.__quest;
      q.closeAll();
      q.fresh(0);
      window.log = { asked: [], answered: [], cards: [], practice: [], pos: null, all: [], start: 0 };
      q.launch("aviones");
    });
    const shots = process.env.SHOTS;
    if (shots) fs.mkdirSync(shots, { recursive: true });
    const captured = new Set();
    async function capture(id) {
      if (shots && !captured.has(id)) {
        await page.screenshot({ path: shots + "/" + id + ".jpg" });
        captured.add(id);
      }
    }
    let until = Date.now() + 175000,
      last = "",
      tapped = 0;
    while (Date.now() < until) {
      const step = await page.evaluate(() => {
        const q = window.__quest,
          c = q.session(),
          l = window.log;
        const card = document.querySelector("[data-word]");
        if (card) return { card: card.dataset.word };
        const a = document.querySelector("[data-now]")?.dataset.now;
        if (a && document.querySelector("[data-find]")) return { ask: a };
        if (document.querySelector("[data-skip]")) return { skip: true };
        if (c?.def.id !== "aviones") return {};
        if (!l.start) {
          l.start = performance.now();
          const ask = c.round,
            answer = c.answer,
            item = c.item;
          c.round = function () {
            const r = ask.apply(c, arguments);
            l.pos = null;
            l.asked.push({ t: c.t, word: r.target.es, choices: r.options.map((w) => w.es) });
            return r;
          };
          c.item = function (g, w, m, x, y) {
            const v = item.apply(c, arguments);
            if (w === c.cur) {
              const bb = g.canvas.getBoundingClientRect(),
                p = g.getTransform().transformPoint({ x, y });
              l.pos = [
                bb.left + (p.x * bb.width) / g.canvas.width,
                bb.top + (p.y * bb.height) / g.canvas.height,
              ];
            }
            return v;
          };
          c.answer = function (ok) {
            l.answered.push({ ok, t: c.t });
            return answer.apply(c, arguments);
          };
          window.__palabraSpeak = [];
          window.__palabraAudio = [];
        }
        l.all.push([c.t, c.scene.dbg().t, c.progress]);
        if (c.over) return { over: true };
        return { i: l.asked.length, cruising: c.cruising, pos: l.pos, age: c.t - l.asked.at(-1)?.t };
      });
      if (step.over) {
        await capture("finish");
        break;
      }
      if (step.card && last !== step.card) {
        await capture("lesson");
        await page.locator("[data-word]").tap({ timeout: 2000 });
        last = step.card;
        await page.evaluate((w) => window.log.cards.push(w), step.card);
      } else if (step.ask && last !== "find" + step.ask) {
        await capture("find");
        await page.locator('[data-find="' + step.ask + '"]').tap({ timeout: 2000 });
        last = "find" + step.ask;
        await page.evaluate((w) => window.log.practice.push(w), step.ask);
      } else if (step.skip) await page.locator("[data-skip]").tap({ timeout: 2000 });
      else if (step.cruising) await capture("play" + step.i);
      else if (step.i > tapped && step.pos && step.age > 2.1) {
        if (step.i === 1 || step.i === 4 || step.i === 8) await capture("word" + step.i);
        await page.touchscreen.tap(...step.pos);
        tapped = step.i;
      }
      await page.waitForTimeout(95);
    }
    const v = await page.evaluate(() => {
      const { all, ...l } = window.log,
        c = window.__quest.session();
      const spoken = (window.__palabraSpeak || []).map((s) => [
        s.text,
        (window.__palabraAudio || []).filter((a) => a.n === s.n).map((a) => a.ev),
      ]);
      return { ...l, spoken, win: c?.endWin, goal: c?.goal, count: c?.progress };
    });
    console.log(JSON.stringify(v));
    assert.deepEqual(errors, []);
    assert.equal(v.win, true);
    assert.equal(v.goal, 8);
    assert.equal(v.count, 8);
    assert.equal(v.asked.length, 8);
    assert.equal(v.answered.length, 8);
    assert(v.cards.length <= 4);
    assert.deepEqual(new Set(v.cards), new Set(v.practice));
    assert(v.asked.every((a) => a.choices.every((w) => v.cards.includes(w))));
    for (const i of [3, 6]) assert(v.asked[i].t - v.answered[i - 1].t >= 10);
    assert.deepEqual(
      v.spoken.map((a) => a[0]),
      v.asked.map((a) => a.word),
    );
    for (const [, events] of v.spoken) assert(events.includes("start") && events.includes("end"));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
