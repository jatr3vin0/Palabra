// Touch inputs on an isolated page. No scene.solve or session writes during play.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, words }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play(
    "crucigrama",
    mode === "art-text" ? words : undefined,
    undefined,
    level,
  );
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c),
    round = c.round.bind(c),
    calls = [];
  c.round = (...args) => {
    const r = round(...args);
    calls.push(r.target.es);
    return r;
  };
  c.say = (t) => {
    heard.push(t);
    say(t);
  };
  const check = (b, msg) => {
    if (!b)
      throw Error(level + " " + mode + " " + msg + " " + JSON.stringify(d()));
  };
  g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
  s.draw(g);
  await new Promise((r) =>
    requestAnimationFrame(() => requestAnimationFrame(r)),
  );
  for (
    let t = 0;
    t < 60 &&
    document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== canvas;
    t++
  )
    await new Promise((r) => requestAnimationFrame(r));
  const box = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (![1, 6, 10].includes(level) || shots[id]) return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(fn, k = 7200) {
    for (let i = 0; i < k; i += 3) {
      if (fn()) return;
      tick(3);
    }
    check(fn(), "timeout");
  }
  function fire(type, x, y, id = 1) {
    const clientX = box.x + (x * box.width) / 720,
      clientY = box.y + (y * box.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "obstructed " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 80),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + type, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        buttons: type === "up" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function tap(x, y) {
    fire("down", x, y);
    fire("up", x, y);
  }

  tick(9);
  snap("start");
  const letter = (k) => {
    const i = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".indexOf(k);
    tap(51 + (i % 7) * 103, 645 + 101 * Math.floor(i / 7));
  };
  const visit = (i) => {
    const w = d().sites[i];
    tap(w.x, w.y);
    check(d().current === i && heard.includes(w.word), "visit");
  };
  if (mode === "visit") {
    visit(1);
    tick(140);
    check(d().tx > 75, "walk");
  } else if (mode === "shop") {
    tap(435, 184);
    check(d().money === 0 && d().cost === 3, "purchase");
  } else if (mode === "art" || mode === "art-text") {
    for (let board = 0; board < 3; board++) {
      check(d().board === board, "world order");
      const order = d().entries.map((_, i) => i);
      if (d().locked) order.push(order.shift());
      for (const i of order) {
        visit(i);
        tap(435, 927);
        check(d().open, "keyboard open");
        for (const k of d().entries[i].text) letter(k);
        check(d().sites[i].done, "site restored");
      }
      tap(619, 924);
      check(d().gate && d().sites.every((site) => site.done), "completed grid");
      tick(46);
      const captions = new Set(),
        exhibits = new Set();
      const fillText = g.fillText;
      const item = c.item;
      g.fillText = function (text, ...args) {
        captions.add(text);
        return fillText.call(this, text, ...args);
      };
      c.item = function (context, word, ...args) {
        exhibits.add(word.es);
        return item.call(this, context, word, ...args);
      };
      try {
        g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
        s.draw(g);
      } finally {
        g.fillText = fillText;
        c.item = item;
      }
      for (const site of d().sites) {
        check(captions.has(site.word), "Spanish site caption");
        if (mode === "art-text") {
          check(
            captions.has(words.find((word) => word.es === site.word).en),
            "physical sign meaning",
          );
        } else check(exhibits.has(site.word), "picture object");
      }
      snap("scene-" + board);
      until(() => c.over || d().board > board, 650);
    }
    until(() => !!s.encounter(), 120);
    check(c.progress === c.goal && !c.wrong, "guardian unlocked with full credit");
  } else if (mode === "gate") {
    for (let i = 0; i < d().entries.length; i++) {
      visit(i);
      tap(435, 927);
      check(d().open, "keys");
      for (const k of d().entries[i].text) letter(k);
      check(d().sites[i].done, "solve");
    }
    tap(619, 924);
    tick(60);
    check(d().gate, "gate");
    snap("open");
    until(() => d().board === 1, 600);
    check(!d().gate, "new map");
  } else {
    visit(0);
    tap(435, 927);
    const k = d().entries[0].text[0];
    if (mode === "write") {
      letter(k);
      check(d().entries[0].slots[0].letter === k, "letter");
    } else {
      letter(k === "X" ? "Z" : "X");
      check(d().entries[0].slots[0].bad, "crack");
      snap("bad");
      tick(360);
      check(!d().entries[0].slots[0].letter, "erode");
    }
  }
  snap("result");
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "visit,shop,write,crack,gate,art,art-text"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            words: [
              ["calma", "calm"],
              ["duda", "doubt"],
              ["suerte", "luck"],
              ["prisa", "hurry"],
              ["pena", "sorrow"],
              ["pausa", "pause"],
              ["ritmo", "rhythm"],
              ["ansia", "longing"],
              ["mitad", "half"],
              ["deseo", "desire"],
              ["inicio", "start"],
              ["apoyo", "support"],
            ].map(([es, en]) => ({ id: es, es, en, emoji: "", cat: "" })),
          });
          if (process.env.SHOTS)
            for (const [id, data] of Object.entries(shots)) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              fs.writeFileSync(
                process.env.SHOTS +
                  "/" +
                  [lib.name(), mode, level, id].join("-") +
                  ".jpg",
                Buffer.from(data, "base64"),
              );
            }
          assert.deepEqual(errors, []);
          console.log(
            JSON.stringify({ browser: lib.name(), level, mode, ...result }),
          );
        }
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
