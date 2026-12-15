// Bot test for a mini-game: serves nothing itself. 1) bash scripts/build-static.sh  2) (cd dist-quest && python3 -m http.server 8123)  3) NODE_PATH=$(npm root -g) node scripts/qa/game-bot.cjs <gameId…>
// The game passes when it prints FINISHED (the scene solve() plays a full round). HOLD=ids  = games that need the mouse held down while steering. SHOTS=dir for screenshots.
const { chromium } = require("playwright");
const MOVE_ONLY = (process.env.MOVE_ONLY || "escuadron,meteoros,neon,aviones,rayo,campanas,modulo,capsulas,defensor,tunel,ciempies").split(","); // shooters steer by pointer and fire by themselves
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 430, height: 900 }, hasTouch: false });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/404|voice|mp3/.test(m.text())) errs.push(m.text()); });
  await page.goto("http://localhost:8123/index.html");
  await page.waitForFunction(() => window.__quest);
  await page.evaluate(() => { const s = window.__quest.save(); s.gender = "boy"; s.stage = 2; });
  for (const id of process.argv.slice(2)) {
    await page.evaluate((id) => { window.__quest.closeAll(); window.__quest.play(id); }, id);
    await page.waitForTimeout(800);
    const box = await page.evaluate(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const toS = (p) => ({ x: box.x + (p.x / 720) * box.w, y: box.y + (p.y / 1000) * box.h });
    let t0 = Date.now(), done = false, last = null, down = false;
    while (Date.now() - t0 < 120000) {
      const pt = await page.evaluate(() => window.__quest.solve() || null);
      const st = await page.evaluate(() => { const s = window.__quest.session(); return s && { over: s.over, progress: s.progress, goal: s.goal, lives: s.lives }; });
      last = st;
      if (!st || st.over) { done = true; break; }
      if (pt) {
        const p = toS(pt);
        if (![...(process.env.HOLD || "meteoros,neon,defensor,tunel").split(",")].includes(id)) {
          await page.mouse.move(p.x, p.y);
          if (pt.to) { const q = toS(pt.to); await page.mouse.down(); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2, { steps: 4 }); await page.mouse.move(q.x, q.y, { steps: 4 }); await page.mouse.up(); }
          else if (!MOVE_ONLY.includes(id)) await page.mouse.down(), await page.mouse.up();
        }
        else { if (down) await page.mouse.up(); await page.mouse.move(p.x, p.y); await page.mouse.down(); down = true; }
      }
      await page.waitForTimeout(120);
    }
    if (down) { await page.mouse.up(); down = false; }
    await page.screenshot({ path: `${process.env.SHOTS || "/tmp"}/${id}.png` });
    console.log(id, done ? "FINISHED" : "TIMEOUT", JSON.stringify(last), ((Date.now() - t0) / 1000).toFixed(0) + "s");
  }
  console.log("errors:", errs.slice(0, 5));
  await b.close();
})();
