// Pacific Squadron on the iPhone viewport. No arrows, gamepad, help, solver
// or position writes. Run physics at 60 Hz, using a single canvas contact.
const { webkit } = require("playwright");
const assert = require("node:assert/strict");
async function fly({ level, drag, miss }) {
  const q = window.__quest,
    engine = q.engine;
  q.play("aviones", undefined, undefined, level);
  const c = q.session(),
    scene = c.scene,
    g = engine.g;
  await new Promise((resolve) => setTimeout(resolve, 180));
  engine.gate = null;
  const requests = [],
    answers = [],
    speech = [];
  let target,
    alternative,
    frame = 0;
  const ask = c.round,
    answer = c.answer,
    item = c.item,
    say = c.say;
  c.round = function (...args) {
    if (this.cruising || requests.length !== answers.length) throw Error("Overlapping requests");
    const r = ask.apply(this, args);
    requests.push(c.t);
    target = alternative = undefined;
    return r;
  };
  c.answer = function (...args) {
    answers.push(c.t);
    return answer.apply(this, args);
  };
  c.say = function (line) {
    if (line === c.cur?.es) speech.push(c.t);
    return say.apply(this, arguments);
  };
  c.item = function (ctx, w, mode, x, y) {
    if (w === this.cur) target = { x, y };
    else alternative = { x, y };
    return item.apply(this, arguments);
  };
  const draw = () => {
    g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
    scene.draw(g);
  };
  draw();
  const a = engine.toL({ clientX: 0, clientY: 0 }),
    b = engine.toL({ clientX: 1, clientY: 1 });
  const contact = (kind, x, y) => {
    const clientX = (x - a.x) / (b.x - a.x),
      clientY = (y - a.y) / (b.y - a.y);
    if (clientX < 0 || clientX >= innerWidth || clientY < 0 || clientY >= innerHeight)
      throw Error("Unreachable contact");
    engine.canvas.dispatchEvent(
      new PointerEvent("pointer" + kind, {
        pointerId: 45,
        pointerType: "touch",
        bubbles: true,
        buttons: kind === "up" ? 0 : 1,
        clientX,
        clientY,
      }),
    );
  };
  let lastTap = 0,
    idle = false;
  while (!c.over && frame++ < 60 * 160) {
    if (c.correcting) {
      c.advanceCorrection(1 / 60);
      continue;
    }
    const s = scene.dbg();
    if (frame === 1 || frame % 15 === 0 || ((s.drop || s.deck) && !target)) draw();
    if (!drag && s.deck && c.t - requests.at(-1) < 15) {
      // The aircraft carrier sweeps past a stationary pilot. A crossing
      // must not count as docking, even after the old timeout.
      if (c.progress !== 7 || c.wrong !== +miss) throw Error("Automatic landing");
    } else if (s.drop || s.deck) {
      if (!target || !alternative) throw Error("Missing visible option");
      const pos = miss && !answers.length ? alternative : target;
      if (!drag && !answers.length && s.read < 7) {
        // Waiting to listen cannot score a stationary plane or cost a heart.
        if (c.lives !== c.maxLives) throw Error("Listening cost a life");
        idle = true;
      } else if (drag) {
        if (frame % 4 === 0) contact("move", s.deck ? s.carrier : pos.x, pos.y + 48);
      } else if (lastTap < requests.length) {
        contact("down", pos.x, pos.y);
        contact("up", pos.x, pos.y);
        lastTap = requests.length;
      }
    } else if (frame === 1 || frame % 6 === 0) {
      const x =
        s.t >= s.finalTime
          ? 360 + 193 * Math.sin((s.t - s.finalTime + 0.18) * 1.18)
          : 360 + 184 * Math.sin(s.t * 1.8);
      contact(c.ptr.down ? "move" : "down", x, 782);
      if (!drag) contact("up", x, 782);
    }
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  if (c.ptr.down) contact("up", 360, 730);
  const gaps = requests.flatMap((time, i) =>
    i > 0 && i % 3 === 0 ? [+(time - answers[i - 1]).toFixed(2)] : [],
  );
  return {
    level,
    drag,
    miss,
    win: c.endWin,
    progress: c.progress,
    wrong: c.wrong,
    count: requests.length,
    answers: answers.length,
    spoken: speech.length,
    dockWait: +(answers.at(-1) - requests.at(-1)).toFixed(2),
    idle,
    gaps,
    seconds: Math.round(c.t),
  };
}
(async () => {
  const browser = await require("./browser.cjs").launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 393, height: 668 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
    await page.waitForFunction(() => window.__quest);
    await page.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      q.save().gender = "boy";
      q.learn(0);
      q.play("aviones");
      cancelAnimationFrame(q.engine.raf);
    });
    let failures = 0;
    for (const wide of [false, true]) {
      await page.setViewportSize(wide ? { width: 741, height: 323 } : { width: 393, height: 668 });
      for (const drag of [true, false])
        for (let level = 1; level <= 10; level++) {
          const miss = !drag && [1, 5, 10].includes(level);
          const v = await page.evaluate(fly, { level, drag, miss });
          const pass =
            v.win &&
            v.progress === 8 &&
            v.wrong === +miss &&
            v.count === 8 + +miss &&
            v.answers === v.count &&
            v.spoken === v.count &&
            (drag || (v.idle && v.dockWait >= 15)) &&
            v.gaps.length === 2 &&
            v.gaps.every((t) => t >= 10);
          if (!pass) failures++;
          console.log(JSON.stringify({ wide, pass, ...v }));
        }
    }
    assert.deepEqual(errors, []);
    assert.equal(failures, 0);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
