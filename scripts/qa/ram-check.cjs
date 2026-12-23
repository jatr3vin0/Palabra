// "I crashed on purpose and nothing happened." Hunts for contact without consequence.
// Each frame the hero is placed on top of the nearest enemy that dbg() exposes, with and without a word on screen.
// Reports the longest stretch of contact without a lost heart, a blocked hit, or a destroyed enemy.
// Usage: node ram-check.cjs [ids]  env LEVELS=1,5,10
const { chromium, devices } = require("playwright");
const URL = process.env.QUEST_URL || "http://127.0.0.1:8123/", LEVELS = (process.env.LEVELS || "1,5,10").split(",").map(Number);
// hero position and enemy list per game, from dbg()
const maps = {
  escuadron: [(d) => d.ship, (d) => d.units], meteoros: [(d) => d.ship ?? d, (d) => d.rocks], neon: [(d) => d, (d) => d.targets],
  aviones: [(d) => d, (d) => d.flyers], ciempies: [(d) => d, (d) => d.spiders], justa: [(d) => d.hero, (d) => d.rivals],
  pompas: [(d) => d.hero, (d) => d.beasts.filter((b) => !b.trapped && !b.gone)], nieve: [(d) => d.hero, (d) => d.foes.filter((f) => !f.snow && !f.gone).map((f) => ({ x: f.x, y: f.ice.y }))],
  zona: [(d) => d.plane, (d) => d.drones], selva: [(d) => d.hero, (d) => d.clouds],
};
async function run({ id, level, src }) {
  const [hero, foes] = src.map((s) => eval(s)), q = window.__quest; q.closeAll(); q.play(id, undefined, undefined, level);
  const c = q.session(), s = c.scene, e = q.engine; let open = false, events = 0, hearts = 0, wordHearts = 0;
  const { hurt, answer, round } = c;
  c.hurt = function (...a) { const l = c.lives; hurt.apply(this, a); if (c.lives < l) { hearts++; events++; if (open) wordHearts++; } c.lives = Math.max(c.lives, 3); };
  c.answer = function (...a) { open = false; events++; c.lives = 3; return answer.apply(this, a); };
  c.round = function (...a) { open = true; return round.apply(this, a); };
  let tickN = 0, touch = 0, worst = 0, worstWord = false, contact = 0, last = 0;
  const hold = (d, on) => (on ? ((e.dpadHeld.has(d) && tickN % 5) || (s.dir?.(d), e.dpadHeld.add(d))) : e.dpadHeld.delete(d));
  for (let n = 0; n < 60 * 60 && !c.over; n++) {
    if (s.listening?.()) s.resume?.();
    c.lives = 3; tickN = n;
    const d = s.dbg(), h = hero(d), f = (foes(d) || []).filter((a) => id === "meteoros" || a.y > 185).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    if (f) {
      const dx = f.x - h.x, dy = f.y - h.y; hold("left", dx < -8); hold("right", dx > 8); hold("up", dy < -8); hold("down", dy > 8);
      if (Math.hypot(dx, dy) < 38) { contact++; touch += 1 / 60; if (events !== last) { touch = 0; last = events; } if (touch > worst) { worst = touch; worstWord = open; } } else touch = 0;
    }
    c.t += 1 / 60; s.update(1 / 60);
  }
  for (const d of ["left", "right", "up", "down"]) e.dpadHeld.delete(d);
  return { contact: +(contact / 60).toFixed(1), hearts, wordHearts, worst: +worst.toFixed(2), worstWord };
}
(async () => {
  const b = await chromium.launch(), ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(maps);
  const jobs = ids.flatMap((id) => LEVELS.map((level) => ({ id, level, src: maps[id].map(String) }))), out = [];
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await b.newPage({ ...devices["iPhone 14 Pro"], deviceScaleFactor: 1 }); await p.goto(URL); await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => { __quest.save().gender = "boy"; __quest.closeAll(); window.requestAnimationFrame = () => 0; });
    for (let j; (j = jobs.shift()); ) { let r; try { r = await p.evaluate(run, j); } catch (e) { r = { err: e.message.slice(0, 160) }; } out.push(`${j.id.padEnd(10)} L${j.level} ${JSON.stringify(r)}`); }
  }));
  await b.close(); console.log(out.sort().join("\n"));
})();
