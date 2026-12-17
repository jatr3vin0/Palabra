// Run against the static build. Complete sets by reading the visible
// card positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission({ level, palace }) {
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
  if (palace) {
    tap(104, 211);
    check(debug().palace && heard.includes("cocina"), "house entry");
    const { cards } = debug();
    for (const id of new Set(cards.map((a) => a.id))) {
      const group = cards.filter((a) => a.id === id);
      check(new Set(group.map((a) => a.room)).size === group.length, "spread");
    }
  }
  snap("intro");
  if (level === 2) {
    check(
      debug().album.best === 3 && debug().album.size > 0,
      "album persisted",
    );
    tap(470, 212);
    tap(365, 855);
    check(debug().album.hard, "Noche unlock");
    tap(352, 940);
  }
  const ready = () =>
    until(
      () =>
        debug().preview <= 0 &&
        debug().lock <= 0 &&
        !debug().slide &&
        !debug().house.walking,
    );
  const pick = (id, kind) => {
    ready();
    const card = debug().cards.find((a) => a.id === id && a.kind === kind);
    if (palace && card.room !== debug().house.room) {
      tap(122 + 234 * card.room, 928);
      check(debug().house.walking, "walking");
      until(() => debug().house.room === card.room);
      snap("walk" + card.room);
      ready();
    }
    tap(card.x, card.y);
    until(() => !debug().house.walking);
    if (card.hazard === 1) {
      tap(card.x, card.y);
      until(() => !debug().house.walking);
    }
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
    until(() => !debug().house.walking);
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
      until(() => !debug().house.walking);
    }
    check(
      c.progress === i + 1 && c.lives >= health && c.wrong === 1,
      "one credit",
    );
    if (!i) {
      snap("banked");
      tap(470, 211);
      check(debug().album.open && debug().album.size > 0, "earned word");
      const n = heard.length;
      tap(112, 409);
      check(
        heard.length === n + 1 &&
          heard.at(-1) === debug().cards.find((a) => a.id === id).es,
        "review playback",
      );
      snap("album");
      const book = debug().album;
      if (book.coins >= 12 && !book.jade) {
        tap(590, 760);
        check(
          debug().album.coins === book.coins - 12 && debug().album.theme === 2,
          "buy Jade",
        );
        tap(590, 760);
        check(debug().album.coins === book.coins - 12, "no double charge");
      }
      if (book.size >= 6) {
        tap(349, 765);
        check(debug().album.theme === 1, "collection unlock");
      }
      tap(352, 940);
      check(!debug().album.open && c.progress === 1, "resume");
      check(
        debug()
          .cards.filter((a) => a.id === id)
          .every((a) => a.done),
        "shelf",
      );
    }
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
        const { snaps, ...r } = await p.evaluate(mission, {
          level,
          palace: !!process.env.HOUSE,
        });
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
