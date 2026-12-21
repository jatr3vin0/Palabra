// Touch inputs on an isolated page. No scene.solve or session writes during play.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("pompas", undefined, undefined, level);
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
  c.say = (t, ...options) => {
    heard.push(t);
    say(t, ...options);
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
  function controlEvent(node, type, direction = 0) {
    const rect = node.getBoundingClientRect();
    const clientX = rect.left + rect.width * (0.5 + direction * 0.39);
    const clientY = rect.top + rect.height / 2;
    check(document.elementFromPoint(clientX, clientY)?.closest("#pal-thumbs") === widePad,
      "wide control is visible");
    node.dispatchEvent(new PointerEvent("pointer" + type, {
      pointerId: 2, pointerType: "touch", clientX, clientY,
      buttons: type === "up" ? 0 : 1, bubbles: true, cancelable: true,
    }));
  }
  const widePad = document.querySelector("#pal-thumbs.wide");
  if (widePad)
    for (const node of widePad.querySelectorAll("button, #pal-stick")) node.setPointerCapture = () => {};
  function button(label, x) {
    if (!widePad) return tap(x, 925);
    const node = [...widePad.querySelectorAll("button")].find((item) => item.textContent === label);
    check(node, "wide " + label + " button");
    controlEvent(node, "down");
    controlEvent(node, "up");
  }
  function steer(direction, frames) {
    if (widePad) {
      const stick = widePad.querySelector("#pal-stick");
      controlEvent(stick, "down", direction);
      tick(frames);
      controlEvent(stick, "up", direction);
    } else {
      const x = direction < 0 ? 65 : 210;
      fire("down", x, 925);
      tick(frames);
      fire("up", x, 925);
    }
  }

  tick(9);
  snap("start");
  check(d().signal.target.es, "missing order");
  if (mode === "intro") {
    tick(32);
    check(heard.filter((line) => line === "La luna").length === 1, "opening spelling cue");
    tick(120);
    check(heard.filter((line) => line === "La luna").length === 1, "once per room");
    check(!c.progress && !c.wrong && d().letters === 0, "bonus does not grade the opening");
    snap("spelling");
  } else if (mode === "left" || mode === "right") {
    steer(mode === "left" ? -1 : 1, 18);
    check(mode === "left" ? d().hero.x < 340 : d().hero.x > 380, "direction");
  } else if (mode === "jump") {
    button("Jump", 495);
    tick(14);
    check(d().hero.y < 820, "jump");
  } else if (mode === "recover") {
    const word = d().signal.target;
    until(() => c.lives === 2, 1600);
    snap("hit");
    check(d().hazard && !c.wrong && !c.progress, "the hazard costs a heart without grading");
    tick(110);
    check(d().signal.target === word && d().room === 1 && c.lives === 2, "the same prisoner remains");
    const x = d().hero.x;
    steer(x < 360 ? 1 : -1, 12);
    check(Math.abs(d().hero.x - x) > 10 && c.lives === 2, "resume movement from the mooring");
    snap("mooring");
  } else {
    button("Blow", 632);
    tick(2);
    check(
      d().bubbles.some((b) => b.moon),
      "moon",
    );
    if (mode === "rune") {
      tick(40);
      button("Blow", 632);
      tick(2);
      check(
        d().bubbles.some((b) => b.rune === 0),
        "letter",
      );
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
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "jump,fire,left,right,rune,intro,recover"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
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
