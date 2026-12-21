// Drive the route quickly, then run the real audio clock during the flag tally.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium, webkit } = require("playwright");

const numbers = [
  "diez",
  "nueve",
  "ocho",
  "siete",
  "seis",
  "cinco",
  "cuatro",
  "tres",
  "dos",
  "uno",
  "cero",
];

async function check(browser, engine, level) {
  const wide = !!process.env.WIDE;
  const p = await browser.newPage({
    viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    const preview = process.env.PLAY_URL ? new URL(process.env.PLAY_URL) : null;
    if (preview) {
      preview.searchParams.set("game", "aventura");
      preview.searchParams.set("level", String(level));
    }
    await p.goto(preview?.href || "http://127.0.0.1:8123/");
    await p.waitForFunction(() => window.__quest?.hasClip("cero"));
    if (preview) await p.tap("#play");
    else await p.tap("canvas", { force: true });
    const data = await p.evaluate(
      async ({ level, preview, numbers }) => {
        const q = __quest;
        cancelAnimationFrame(q.engine.raf);
        Object.assign(q.save(), { gender: "boy", stage: 2 });
        if (!preview) q.pickLevel((level - 1) >> 2, (level - 1) % 4);
        const c = q.session(),
          s = c.scene,
          d = () => s.dbg();
        const events = [],
          requests = [],
          steps = [],
          images = {},
          say = c.say.bind(c);
        c.say = (text, ...args) => {
          if (d().win && typeof args[0] === "function") {
            const done = args[0],
              start = args[2],
              unavailable = args[4],
              isCount = numbers.includes(text);
            requests.push({ text, at: d().win });
            args[0] = () => {
              if (isCount)
                events.push({ text, event: "end", points: d().finishEarned });
              done();
            };
            args[2] = () => {
              if (isCount)
                events.push({ text, event: "start", points: d().finishEarned });
              start?.();
            };
            args[4] = () => {
              requests.push({ text, at: d().win, missing: true });
              unavailable?.();
            };
          }
          say(text, ...args);
        };
        const tick = () => {
          c.tick(1 / 60);
          s.update(1 / 60);
          c.fx.update(1 / 60);
        };
        const snap = (key) => {
          const e = q.engine;
          e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
          s.draw(e.g);
          images[key] = e.canvas.toDataURL("image/jpeg").split(",")[1];
        };
        for (let n = 0; n < 12600 && !d().win && !c.over; n++) {
          if (n % 6 === 0) s.solve();
          tick();
          if (!images.stomp && d().stompTime > 0 && d().stompTime < 0.42)
            snap("stomp");
        }
        const opening = d();
        snap("flag");
        const cutoff = performance.now() + 22000;
        let last = opening.finishEarned;
        while (!s.encounter() && !c.over && performance.now() < cutoff) {
          await new Promise(requestAnimationFrame);
          tick();
          const now = d();
          if (last !== now.finishEarned) {
            last = now.finishEarned;
            steps.push([now.finishLeft, now.finishEarned]);
            if (!images.count && now.finishLeft <= 5 && now.finishLeft >= 1)
              snap("count");
          }
        }
        snap("total");
        return {
          images,
          events,
          requests,
          steps,
          left: d().finishLeft,
          budget: opening.timePoints,
          elapsed: opening.elapsed,
          final: d().finishEarned,
          initial: opening.finishEarned,
          won: !!s.encounter() || (c.over && c.endWin),
          right: c.progress,
          goal: c.goal,
          wrong: c.wrong,
        };
      },
      { level, preview: !!preview, numbers },
    );
    const { images, ...result } = data;
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      for (const [name, jpeg] of Object.entries(images))
        fs.writeFileSync(
          process.env.SHOTS +
            "/" +
            [engine, level, wide, name].join("-") +
            ".jpg",
          Buffer.from(jpeg, "base64"),
        );
    }
    console.log(JSON.stringify({ engine, level, wide, ...result }));
    assert.deepEqual(errors, []);
    assert(data.won && data.initial === 0 && data.left === 0);
    assert.equal(data.right, data.goal);
    assert.equal(data.wrong, 0);
    assert.equal(data.final, data.budget);
    assert(data.steps.length > 1);
    const sequence = numbers.slice(Math.max(0, 10 - data.budget / 10));
    assert.deepEqual(
      data.events.map((a) => [a.text, a.event]),
      sequence.flatMap((n) => [
        [n, "start"],
        [n, "end"],
      ]),
    );
    for (let i = 1; i < data.events.length; i += 2) {
      assert.equal(data.events[i - 1].points, data.events[i].points);
      if (i + 1 < data.events.length)
        assert.equal(data.events[i + 1].points - data.events[i].points, 10);
    }
  } finally {
    await p.close();
  }
}

(async () => {
  for (const browserType of [chromium, webkit]) {
    const browser = await browserType.launch();
    try {
      for (const level of (process.env.LEVELS || "1,10,32")
        .split(",")
        .map(Number))
        await check(browser, browserType.name(), level);
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
