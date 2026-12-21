// Profile static gameplay on desktop Chromium or phone-sized landscape WebKit.
// PROFILE=landscape MODE=paint node scripts/qa/audit-frame-budget.cjs [game ...]
// Paint mode counts hot-path allocations. Live mode observes animation frames.
const { chromium, webkit } = require("playwright");

async function measure({ id, level, frames, mode, phase }) {
  const q = window.__quest;
  q.closeAll();
  Object.assign(q.save(), { stage: 2, gender: "boy", muted: true });
  if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
  else q.play(id, undefined, undefined, level);
  const c = q.session();
  const engine = q.engine;
  if (c.scene.realm().level !== level) throw Error("Wrong stage");
  if (c.scene.panelOpen?.()) c.scene.down({ x: 360, y: 968 });
  if (phase === "guardian" || phase === "final") {
    // Start the encounter beneath the same session wrapper as a cleared
    // mission, then advance to the first moving attack before sampling.
    c.finish(true);
    const step = () => {
      c.tick(1 / 60);
      c.scene.update(1 / 60);
      c.fx.update(1 / 60);
    };
    for (let i = 0; i < 180; i++) step();
    if (phase === "final") {
      if (level !== 10) throw Error("Final-phase sampling requires LEVELS=10");
      for (let i = 0; i < 7200 && c.scene.realm().phase < 2 && !c.over; i++) {
        if (i % 8 === 0) {
          const point = c.scene.solve();
          if (point) {
            c.scene.down(point);
            if (point.to) c.scene.move(point.to);
            c.scene.up(point.to || point);
          }
        }
        step();
      }
      for (let i = 0; i < 111; i++) step();
      if (c.scene.realm().phase !== 2) throw Error("Final phase did not open");
    }
    if (!c.scene.encounter()) throw Error("Guardian encounter did not open");
  }
  function wait(n) {
    return new Promise((resolve) => {
      const next = () => --n > 0 ? requestAnimationFrame(next) : resolve();
      requestAnimationFrame(next);
    });
  }
  const stats = (values) => {
    values.sort((a, b) => a - b);
    const nth = (fraction) => Number(values[Math.ceil(values.length * fraction) - 1].toFixed(3));
    return { median: nth(0.5), p95: nth(0.95), max: nth(1) };
  };
  // Exercise overlapping particle and blast effects through the real scene.
  const loadEffects = () => {
    for (let i = 0; i < 8; i++)
      c.fx.burst(134 + (i % 4) * 148, i < 4 ? 425 : 690, "#ff8840", 24);
  };
  await wait(4);
  loadEffects();
  if (mode !== "paint") {
    const times = [];
    let prior = performance.now();
    for (let i = 0; i < frames; i++) {
      await wait(1);
      const now = performance.now();
      times.push(now - prior);
      prior = now;
    }
    return { frames, interval: stats(times), over20ms: times.filter((ms) => ms > 20).length };
  }
  cancelAnimationFrame(engine.raf);
  const paint = () => {
    const g = engine.g, scale = engine.scale * engine.dpr;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    c.scene.draw(g);
    c.fx.draw(g);
  };
  try {
    paint();
    const allocations = window.paintAllocations;
    for (const key of Object.keys(allocations)) allocations[key] = 0;
    const times = [];
    for (let i = 0; i < frames; i++) {
      const start = performance.now();
      paint();
      times.push(performance.now() - start);
    }
    return { frames, paint: stats(times), allocations: { ...allocations } };
  } finally {
    engine.raf = 0;
    engine.start();
  }
}

(async () => {
  const touch = process.env.PROFILE === "landscape";
  const frames = Math.max(4, Number(process.env.FRAMES) || 24);
  const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number);
  const mode = process.env.MODE || "live";
  const phase = process.env.PHASE || "native";
  const browser = await (touch ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 840 },
      hasTouch: touch,
      isMobile: touch,
    });
    if (mode === "paint") await page.addInitScript(() => {
      const context = CanvasRenderingContext2D.prototype;
      const counts = { createLinearGradient: 0, createRadialGradient: 0, getTransform: 0 };
      window.paintAllocations = counts;
      for (const name of Object.keys(counts)) {
        const original = context[name];
        context[name] = function (...args) {
          counts[name]++;
          return original.apply(this, args);
        };
      }
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const games = await page.evaluate(() => window.__quest.games);
    for (const id of process.argv.length > 2 ? process.argv.slice(2) : games) {
      if (!games.includes(id)) throw Error("Unknown game " + id);
      for (const level of levels) {
        const result = await page.evaluate(measure, { id, level, frames, mode, phase });
        console.log(JSON.stringify({ id, level, touch, mode, phase, ...result }));
      }
    }
    if (errors.length) throw Error(errors.join("\n"));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
