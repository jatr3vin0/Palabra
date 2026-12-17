// Run against the static build. Complete sets by reading the visible
// card positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission(level) {
  const q = window.__quest;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("parejas", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    g = q.engine.g,
    canvas = q.engine.canvas,
    debug = () => s.dbg(),
    snaps = {},
    seen = [];
  const check = (v, name) => {
    if (!v) throw Error(name + " " + JSON.stringify(debug()));
  };
  function snap(k) {
    if (snaps[k] || !level) return;
    g.setTransform(
      q.engine.scale * q.engine.dpr,
      0,
      0,
      q.engine.scale * q.engine.dpr,
      0,
      0,
    );
    s.draw(g);
    snaps[k] = canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
  }
  const tick = () => {
    c.tick(1 / 60);
    s.update(1 / 60);
    c.fx.update(1 / 60);
  };
  function until(fn, max = 600) {
    for (let n = 0; n < max; n++) {
      if (fn()) return;
      tick();
    }
    check(fn(), "timeout");
  }
  function tap(x, y) {
    const p = { x, y };
    Object.assign(c.ptr, p, { down: true });
    s.down(p);
    c.ptr.down = false;
    s.up(p);
  }
  const delay = (frames = 32) => {
    while (frames-- > 0 && !c.over) tick();
  };
  const heard = [];
  const say = c.say.bind(c);
  c.say = (text) => {
    heard.push(text);
    say(text);
  };
  snap("intro");
  const ready = () =>
    until(() => debug().preview <= 0 && debug().lock <= 0 && !debug().slide);
  const pick = (id, kind) => {
    ready();
    const card = debug().cards.find((a) => a.id === id && a.kind === kind);
    tap(card.x, card.y);
    if (card.hazard === 1) tap(card.x, card.y);
    if (kind === "sound") {
      check(debug().listening === id && heard.at(-1) === card.es, "audition");
      snap("listen");
    }
    return card;
  };
  ready();
  const triple = level >= 7;
  check(debug().triple === triple, "size");
  // Use a distractor to avoid the engine's first-exposure grace rule.
  const first = debug().cards.find((a) => a.id !== c.cur?.id).id;
  const other = debug().cards.find((a) => a.id !== first).id;
  pick(first, "word");
  if (triple) pick(first, "picture");
  if (triple) {
    const a = pick(other, "sound");
    check(!c.progress && c.lives === 3, "free audition");
    ready();
    tap(a.x, a.y);
  } else pick(other, "picture");
  check(c.wrong === 1 && c.progress === 0 && c.lives === 2, "retry");
  for (let i = 0; i < c.goal; i++) {
    ready();
    const health = c.lives;
    const id = debug().cards.find((a) => !a.done).id;
    pick(id, "word");
    pick(id, "picture");
    if (triple) {
      check(c.progress === i, "two insufficient");
      pick(
        debug().cards.find((a) => !a.done && a.id !== id)?.id ?? id,
        "sound",
      );
      ready();
      if (debug().listening !== id) pick(id, "sound");
      ready();
      check(c.progress === i && c.lives === health, "probe");
      const a = debug().cards.find((a) => a.id === id && a.kind === "sound");
      tap(a.x, a.y);
    }
    check(
      c.progress === i + 1 && c.lives >= health && c.wrong === 1,
      "one credit",
    );
    if (!i) snap("banked");
  }
  return {
    snaps,
    goal: c.goal,
    progress: c.progress,
    triples: triple,
    loot: debug().loot,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch(),
      faults = [];
    try {
      const p = await b.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      p.on("pageerror", (e) => faults.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => cancelAnimationFrame(__quest.engine.raf));

      for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
        const { snaps, ...r } = await p.evaluate(mission, level);
        if (process.env.SHOTS)
          for (const [key, data] of Object.entries(snaps)) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            fs.writeFileSync(
              process.env.SHOTS +
                "/" +
                lib.name() +
                "-" +
                level +
                "-" +
                key +
                ".jpg",
              Buffer.from(data, "base64"),
            );
          }
        console.log(lib.name(), level, JSON.stringify(r));
      }
      assert.deepEqual(faults, []);
    } finally {
      await b.close();
    }
  }
})();
