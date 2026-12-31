// Regression for a real first miss, immediate retry, transfer, forbidden draws and exams.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { install } = require("./backpack.cjs");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = new URL(process.env.QUEST_URL);
    url.searchParams.set("inspect", "1");
    await p.goto(url.href);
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
    // Positive control. Genuine review with an independent answer still earns
    // one grade. A just-shown return below must never receive the same credit.
    const cold=await p.evaluate(async()=>{
      await window.openPack({id:"aviones",level:1,test:"A",profile:"good"});
      const rows=first.filter(t=>t.r>=14);
      __quest.closeAll();
      delete window.slipped;
      return rows;
    });
    assert(cold.some(t=>t.r===15));
    for(const t of cold)assert.equal(t.r,t.w||t.choices<2?14:15);
    // Fly the regular 3D route. Advance the engine in small steps between
    // questions, using the guide for steering and the actual supply buttons.
    const result = await p.evaluate(async () => {
      await window.openPack({ id: "aviones", level: 1, profile: "month" });
      const c = __quest.session();
      if (worldCheck().id !== "aviones" || worldCheck().n !== 1) throw Error("Wrong route");
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      let held = false;
      for (let i = 0; i < 18000 && !c.over; i++) {
        const w = worldCheck();
        if (w.options) {
          await wait(350);
          document.querySelector('[data-pick="' + w.options.indexOf(w.target) + '"]').click();
          await wait(40);
          continue;
        }
        if (document.querySelector("[data-power]")) {
          document.querySelector('[data-power="2"]').click();
          await wait(40);
          continue;
        }
        const { x, z, action } = w.hint;
        Object.assign(w.controls, { aim: true, x, z, fire: action, down: action && !held });
        held = action;
        c.tick(1/30);
        c.scene.update(1/30);
        if (i % 60 === 0) await wait(10);
      }
      if (!c.over || !c.endWin || c.progress !== c.goal || c.wrong) throw Error("Flight failed "+JSON.stringify(worldCheck()));
      return c.progress;
    });
    assert.equal(result, 8);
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
      assert.equal(t.r, 14, "just presented on return");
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
      all: __quest.pack().words.length, retry:!!__quest.pack().retry,
    }));
    // After a win use a fresh draw. A missed refresher still comes first.
    assert(!replay.retry && replay.all===8 && replay.asked.length===8, "a win offers a new pack");
    assert(replay.cards.includes(data.slipped));
    const lost=await p.evaluate(async()=>{
      __quest.closeAll();
      delete window.slipped;
      // On levels 1-3 collisions cannot take the last heart.
      await window.openPack({id:"aviones",level:6,test:"A",profile:"month"});
      const c=__quest.session();
      for(let i=0;i<10&&!c.over;i++)c.hurt(20,20);
      c.tick(6);
      return {failed:c.over&&!c.endWin,es:window.slipped,n:__quest.pack().words.length};
    });
    assert(lost.failed);
    await p.waitForSelector('[aria-label="Otra vez"]', {timeout:15000});
    await p.evaluate(()=>window.openPack({replay:true}));
    const retry=await p.evaluate(()=>({asked:[...packed],cards:[...cards],all:__quest.pack().words.length}));
    assert.deepEqual(retry,{asked:[lost.es],cards:[lost.es],all:lost.n});
    console.log("immediate retry OK");
    const denied = await p.evaluate(() => {
      const q = __quest,
        c = q.session(),
        pack = q.pack(),
        other = q.words.find((w) => !pack.forms.has(w.es));
      if (pack !== c.pack) throw Error("Restored pack disconnected from flight");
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
    const exam = await p.evaluate(async () => {
      const q = __quest;
      q.launch("examen_a1");
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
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
