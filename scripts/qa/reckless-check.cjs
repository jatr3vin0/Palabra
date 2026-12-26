// "If I play carelessly, does it cost me anything?" A player that steers at random, crashes into things and never aims for a word.
// Every game with enemies or hazards must take hearts, also while a word is on screen. Usage: node reckless-check.cjs [ids]  env LEVELS=1,10 JOBS=4 RUNS=3 IDLE=1 (no input at all)
const { chromium, devices } = require("playwright");
const URL = process.env.QUEST_URL || "http://127.0.0.1:8123/", LEVELS = (process.env.LEVELS || "1,10").split(",").map(Number), RUNS = +(process.env.RUNS || 3);
async function reckless({ id, level, seed, secs, idle }) {
  const q = window.__quest; let r = seed * 7919 + 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  q.closeAll();
  if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4); else q.play(id, undefined, undefined, level);
  const c = q.session(), scene = c.scene, e = q.engine; let hurts = 0, asked = 0, during = 0, wrong = 0, right = 0, open = false, wordT = 0, freeT = 0;
  const { hurt, round, answer } = c;
  c.hurt = function (...a) { const l = c.lives; hurt.apply(this, a); if (c.lives < l) { hurts++; if (open) during++; } };
  c.round = function (...a) { open = true; asked++; return round.apply(this, a); };
  c.answer = function (ok, ...a) { open = false; ok ? right++ : wrong++; return answer.call(this, ok, ...a); };
  let dir = null, n = 0, frozen = 0;
  const dirs = ["left", "right", "up", "down"]; let first = -1;
  for (; n < secs * 60 && !c.over; n++) {
    if (!idle && n % 30 === 0) { if (dir) e.dpadHeld.delete(dir); dir = dirs[Math.floor(rnd() * 4)]; scene.dir?.(dir); e.dpadHeld.add(dir); if (rnd() < 0.3) scene.act?.(); }
    if (scene.listening?.()) { frozen++; scene.resume?.(); }
    open ? wordT++ : freeT++;
    const h = hurts; c.t += 1 / 60; scene.update(1 / 60); e.dpadHeld.seen(); e.keys.seen(); if (hurts > h && first < 0) first = n / 60;
    if (n % 60 === 0) scene.draw(e.g);
  }
  if (dir) e.dpadHeld.delete(dir);
  return { hurts, during, asked, wrong, right, over: c.over, won: c.over && c.lives > 0 && c.progress >= c.goal, t: n / 60, wordT: wordT / 60, first };
}
(async () => {
  const b = await chromium.launch(); let ids = process.argv.slice(2);
  { const p = await b.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__quest); if (!ids.length) ids = await p.evaluate(() => __quest.games); await p.close(); }
  const jobs = ids.flatMap((id) => LEVELS.map((level) => ({ id, level }))), out = [];
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => {
    const p = await b.newPage({ ...devices["iPhone 14 Pro"], deviceScaleFactor: 1 });
    await p.goto(URL); await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => { __quest.save().gender = "boy"; __quest.closeAll(); window.requestAnimationFrame = () => 0; });
    for (let j; (j = jobs.shift()); ) {
      const a = [];
      for (let s = 1; s <= RUNS; s++) try { a.push(await p.evaluate(reckless, { ...j, seed: s, secs: 60, idle: !!process.env.IDLE })); } catch (e) { a.push({ err: e.message.slice(0, 120) }); }
      const sum = (k) => a.reduce((x, y) => x + (y[k] || 0), 0);
      out.push({ ...j, crash: sum("hurts"), crashWithWord: sum("during"), wrong: sum("wrong"), right: sum("right"), lost: a.filter((x) => x.over && !x.won).length, won: a.filter((x) => x.won).length, secs: Math.round(sum("t")), wordShare: Math.round((100 * sum("wordT")) / (sum("t") || 1)), err: a.find((x) => x.err)?.err });
    }
  }));
  await b.close();
  out.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id) || x.level - y.level);
  for (const o of out) console.log(`${o.id.padEnd(12)} L${String(o.level).padEnd(3)} crash hearts ${String(o.crash).padStart(2)} (word up ${o.crashWithWord})  wrong ${o.wrong} right ${o.right}  lost ${o.lost}/${RUNS} won ${o.won}  ${o.secs}s word ${o.wordShare}%${o.err ? "  ERR " + o.err : ""}`);
})();
