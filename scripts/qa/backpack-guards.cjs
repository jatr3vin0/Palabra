// Regression for a real first miss, immediate retry, transfer, forbidden draws and exams.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { play } = require("./game-contract.cjs"),
  { install } = require("./backpack.cjs");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    await p.evaluate(install);
    await p.evaluate(() => {
      const open = window.openPack;
      window.openPack = async (spec) => {
        await open({ ...spec, slip: !spec.replay });
        const q = __quest,
          pack = q.pack();
        window.first = pack.words.map((w) => ({
          es: w.es,
          r: q.card(w.id).right,
          w: q.card(w.id).wrong,
          choices: pack.first.get(w.es)?.choices,
        }));
      };
    });
    const result = await p.evaluate(play, { id: "aviones", level: 1, test: "A", profile: "month" });
    assert.ok(result.pass);
    const data = await p.evaluate(() => {
      const q = __quest,
        c = q.session(),
        pack = q.pack();
      const after = pack.words.map((w) => ({ r: q.card(w.id).right, w: q.card(w.id).wrong }));
      c.tick(6);
      return { first, after, slipped, missed: [...pack.missed], answers: [...pack.asked], outside: pack.outside };
    });
    assert.deepEqual(data.outside, []);
    assert.deepEqual(data.missed, [data.slipped]);
    assert.equal(data.answers[0], data.slipped);
    assert.equal(Math.max(...data.first.map((t) => t.choices)), 6);
    assert.ok(data.first.filter((t) => t.choices < 2).length <= 1, "more than one question without a choice");
    for (const [i, t] of data.first.entries()) {
      // Only cards that are still to be asked count as a choice: a finished one can be ruled out. Who has no choice left proves nothing (choices 1: no credit).
      assert.ok(t.choices >= 1 && t.choices <= 6, `choices ${t.choices}`);
      assert.equal(t.r, t.es === data.slipped || t.choices < 2 ? 14 : 15);
      assert.equal(t.w, t.es === data.slipped ? 1 : 0);
      assert.deepEqual(data.after[i], { r: t.r, w: t.w });
    }
    console.log("old word, miss, reminder, single credit, priority OK");
    for(let step=0;step<50;step++){
      if(await p.locator('[aria-label="Otra vez"]').count())break;
      await p.evaluate(()=>Array.from(document.querySelectorAll('[data-stage=chest] button')).find(b=>b.ariaLabel==='Abrir'||b.innerText.includes("Genial"))?.click());
      await p.waitForTimeout(200);
    }
    await p.waitForSelector('[aria-label="Otra vez"]', { timeout: 2000 });
    await p.evaluate(async () => {
      await window.openPack({ replay: true });
    });
    const replay = await p.evaluate(() => ({
      asked: [...packed],
      cards: [...cards],
      all: __quest.pack().words.length,
    }));
    // After a month away a missed word is shown again before he is asked (lesson.ts, needsPresentation), and only that one.
    assert.deepEqual(replay, { asked: [data.slipped], cards: [data.slipped], all: 8 });
    console.log("immediate retry OK");
    const denied = await p.evaluate(() => {
      const q = __quest,
        c = q.session(),
        pack = q.pack(),
        other = q.words.find((w) => !pack.forms.has(w.es));
      const rd = c.round(3, { from: [other] });
      const prev = c.progress;
      c.setPrompt({ say: other.es });
      c.answer(true, 0, 0, other);
      return {
        flags: pack.outside,
        es: other.es,
        inside: rd.options.every((w) => pack.forms.has(w.es)) && pack.forms.has(c.displayed),
        unchanged: c.progress === prev,
      };
    });
    assert.ok(denied.inside && denied.unchanged);
    assert.deepEqual(denied.flags, [denied.es, denied.es, denied.es]);
    console.log("forbidden round, prompt and answer caught OK");
    const exam = await p.evaluate(() => {
      const q = __quest;
      q.launch("examen_a1");
      return [q.session().def.id, !!q.pack(), !!document.querySelector("[data-meet]")];
    });
    assert.deepEqual(exam, ["examen_a1", false, false]);
    assert.deepEqual(errors, []);
    console.log("exam bypass OK");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
