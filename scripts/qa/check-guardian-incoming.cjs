const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

async function check(browser, type, wide, action) {
  const page = await browser.newPage({
    viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
    isMobile: true, hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.addInitScript(() => {
      const canvas = CanvasRenderingContext2D.prototype;
      const moveTo = canvas.moveTo, lineTo = canvas.lineTo, text = canvas.fillText, stroke = canvas.stroke;
      canvas.moveTo = function (x, y) {
        if (window.guardianFrame && this.strokeStyle === "#ffac70") guardianFrame.paths.push([x, y]);
        return moveTo.call(this, x, y);
      };
      canvas.lineTo = function (x, y) {
        if (window.guardianFrame && this.strokeStyle === "#ffac70") guardianFrame.paths.push([x, y]);
        return lineTo.call(this, x, y);
      };
      canvas.fillText = function (value, ...args) {
        if (window.guardianFrame && value === "Move clear of the attack lane") guardianFrame.alert = true;
        return text.call(this, value, ...args);
      };
      canvas.stroke = function (...args) {
        if (window.guardianFrame && this.strokeStyle === "#ffd2a6" && this.lineWidth === 2)
          guardianFrame.live = true;
        return stroke.apply(this, args);
      };
    });
    const file = process.env.QUEST_FILE;
    const url = file ? pathToFileURL(file) : new URL("http://127.0.0.1:8123/");
    if (file) url.search = "?game=nieve&level=4";
    await page.goto(url.href);
    if (file) await page.locator("#play").tap();
    await page.waitForFunction(() => window.__quest);
    const points = await page.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      cancelAnimationFrame(q.engine.raf);
      Object.assign(q.save(), { stage: 2, gender: "boy", muted: true });
      q.play("nieve", undefined, undefined, 4);
      const c = q.session(), e = q.engine, scene = c.scene, g = e.g;
      c.finish(true);
      const before = { lives: c.lives, wrong: c.wrong, progress: c.progress };
      const draw = () => {
        const frame = { paths: [], alert: false, live: false };
        window.guardianFrame = frame;
        g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
        scene.draw(g);
        window.guardianFrame = null;
        return frame;
      };
      let steps = 0;
      const tick = () => {
        c.tick(1 / 60);
        scene.update(1 / 60);
        c.fx.update(1 / 60);
        steps++;
        return draw();
      };
      let warning;
      for (let i = 0; i < 160; i++) {
        const frame = tick();
        if (frame.paths.length) { warning = frame; break; }
      }
      if (!warning || scene.realm().boss !== "Mantis de la Duda") throw Error("Nieve guardian did not open");
      const lethal = warning.paths.find(([x, y]) => x > 65 && x < 655 && y > 498 && y < 885);
      if (!lethal) throw Error("No reachable attack lane");
      const candidates = [490, 540, 620, 720, 810, 878].flatMap(
        y => [67, 159, 270, 360, 450, 561, 653].map(x => [x, y]));
      const safe = candidates.find(([x, y]) =>
        Math.hypot(x - lethal[0], y - lethal[1]) < 250 &&
        warning.paths.every(([px, py]) => Math.hypot(x - px, y - py) > 85));
      if (!safe) throw Error("No open position next to the attack lane");
      const box = e.canvas.getBoundingClientRect();
      const client = ([x, y]) => ({ x: box.left + x * box.width / 720, y: box.top + y * box.height / 1000 });
      let fired = false, over = false;
      window.advanceGuardian = ({ stopOnAlert, stopOnFire } = {}) => {
        let alert = false;
        while (!over && steps < 390) {
          const frame = tick();
          if (frame.live) fired = true;
          else if (fired) over = true;
          if (frame.alert) {
            alert = true;
            if (stopOnAlert) break;
          }
          if (stopOnFire && frame.live) break;
        }
        return { alert, fired, hit: before.lives - c.lives, wrong: c.wrong - before.wrong, credit: c.progress - before.progress };
      };
      return { lethal: client(lethal), safe: client(safe) };
    });
    const tap = async ({ x, y }) => {
      await page.waitForFunction(({ x, y }) => document.elementFromPoint(x, y) === __quest.engine.canvas, { x, y });
      await page.touchscreen.tap(x, y);
    };
    const baseline = process.env.BASELINE === "1";
    await page.getByRole("button", { name: "Escuchar", exact: true })
      .waitFor({ state: baseline ? "visible" : "hidden" });
    await tap(action === "safe" ? points.safe : points.lethal);
    const danger = await page.evaluate(baseline => advanceGuardian({
      stopOnAlert: !baseline, stopOnFire: baseline,
    }), baseline);
    if ((danger.alert || baseline) && action === "stay" && process.env.SHOT_DIR)
      await page.screenshot({ path: `${process.env.SHOT_DIR}/${type.name()}-${wide ? "wide" : "portrait"}-${action}.png` });
    if (action === "evade" && danger.alert) await tap(points.safe);
    const outcome = await page.evaluate(() => advanceGuardian());
    const expectAlert = !baseline && action !== "safe";
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ browser: type.name(), wide, action, danger, outcome }));
    assert.equal(danger.alert, expectAlert);
    if (expectAlert) assert.equal(danger.hit, 0);
    assert.equal(outcome.fired, true);
    assert.equal(outcome.hit, action === "safe" || (action === "evade" && !baseline) ? 0 : 1);
    assert.equal(outcome.wrong, 0);
    assert.equal(outcome.credit, 0);
  } finally {
    await page.close();
  }
}

(async () => {
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    try {
      for (const wide of [false, true])
        for (const action of ["safe", "stay", "evade"])
          await check(browser, type, wide, action);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
