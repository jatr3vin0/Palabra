// Make the third choice wrong. The child must be able to play through the
// correction, the ungraded stretch and one extra question on the same level.
const { chromium } = require("playwright");
const { play } = require("./game-contract.cjs");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 668 }, serviceWorkers: "block" });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await p.waitForFunction(() => window.__quest);
    const ids = await p.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      q.save().gender = "boy";
      q.save().muted = true;
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      q.unlockAll();
      window.packs = { normal: q.session().pool().slice(0, 100) };
      return q.games.filter((id) => {
        q.play(id);
        return (q.session()?.def.id === id && q.session().def.action) || id === "aventura";
      });
    });
    if (ids.length !== 39) throw Error("Unexpected action roster " + ids);
    for (const id of process.argv.length > 2 ? process.argv.slice(2) : ids)
      for (let level = 1; level <= 10; level++) {
        let r;
        try {
          r = await p.evaluate(play, { id, level, test: "recover", pack: "normal" });
        } catch (e) {
          r = { pass: false, error: e.message.slice(0, 400) };
        }
        if (!r.pass) process.exitCode = 1;
        console.log(JSON.stringify({ id, level, ...r }));
      }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
