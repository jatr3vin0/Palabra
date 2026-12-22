// Phone inputs never use solve. The separate chapters probe follows the solver through all waves.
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
  q.play("tuberias", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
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
    if ((mode !== "routes" && ![1, 6, 10].includes(level)) || shots[id]) return;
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

  const key = (key, on) =>
    window.dispatchEvent(
      new KeyboardEvent(on ? "keydown" : "keyup", {
        key,
        bubbles: true,
        cancelable: true,
      }),
    );
  const press = (k) => {
    key(k, true);
    key(k, false);
  };

  const stick = document.querySelector("#pal-stick"),
    btn = document.querySelector("#pal-thumbs button");
  check(stick && btn, "pad");
  stick.setPointerCapture = btn.setPointerCapture = () => {};
  function pad(el, x, y, on = true) {
    const r = el.getBoundingClientRect();
    el.dispatchEvent(
      new PointerEvent(on ? "pointerdown" : "pointerup", {
        pointerId: el === btn ? 98 : 99,
        clientX: r.left + r.width * (0.5 + x * 0.45),
        clientY: r.top + r.height * (0.5 + y * 0.45),
        pointerType: "touch",
        buttons: on ? 1 : 0,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  const jump = () => {
    pad(btn, 0, 0);
    pad(btn, 0, 0, false);
  };
  function walk(x) {
    const side = Math.sign(x - d().x);
    pad(stick, side, 0);
    try {
      until(() => side * (x - d().x) < 12, 310);
    } finally {
      pad(stick, 0, 0, false);
    }
  }
  function climbFromLeft() {
    const edge = d().decks[1][0][0];
    const ground = d().rule === 2 ? 868 : 914;
    pad(stick, -1, 0);
    until(() => d().x <= 27.1, 240);
    pad(stick, 0, 0, false);
    tick(4);
    jump();
    // Begin moving near the top so the pilot enters the side of the
    // opening without hitting the underside.
    until(() => d().y < ground - 74, 100);
    pad(stick, 1, 0);
    until(() => d().x >= edge + 8, 100);
    pad(stick, 0, 0, false);
    until(() => d().y === 752, 72);
    check(d().x > edge, "land above the split");
  }
  tick(15);
  snap("pipes");
  if (mode === "recovery") {
    climbFromLeft();
    until(() => d().en.every((e) => e.delay <= 0), 680);
    const start = heard.length;
    tap(475, 306);
    const ordinary = () =>
      d().en.filter((e) => e.w !== d().target && e.marked && !e.dead);
    check(
      ordinary().length >= 1 && ordinary().every((e) => e.stun > 4),
      "quake flips non-target foes",
    );
    until(() => heard.slice(start).includes("¡Se levanta!"), 850);
    check(
      ordinary().every((e) => e.stun > 0 && e.stun <= 0.65),
      "warning before contact resumes",
    );
    check(
      heard.slice(start).filter((t) => t === "¡Se levanta!").length === 1,
      "shared stand-up cue",
    );
    const numbers = heard.slice(start).filter((t) => /^(tres|dos)$/i.test(t));
    check(numbers.join().toLowerCase() === "tres,dos", "shared three and two");
    snap("stand-up");
    until(() => ordinary().every((e) => e.angry && !e.stun), 180);
    check(c.progress === 0 && c.wrong === 0, "hazard did not grade a word");
  } else if (mode === "chapters") {
    const labels = [],
      seen = new Set();
    let windy = false;
    for (
      let frame = 0;
      frame < 14500 && !c.over && !s.encounter();
      frame += 4
    ) {
      s.solve();
      tick(4);
      const a = d();
      if (a.phase > labels.length) {
        const ch = Math.floor(((a.phase - 1) * 6) / c.goal);
        check(a.chapter === ch, "chapter order");
        check(
          ch === 5 ? a.storm : a.en.some((e) => e.kind === ch),
          "featured creature",
        );
        check(!a.en.some((e) => e.marked && e.kind === 3), "unsafe choice");
        labels.push(a.waveLabel);
        seen.add(ch);
      }
      if (a.storm && a.gust > 0 && !windy) {
        check(heard.includes("¡Viento!"), "no warning before gust");
        windy = true;
        snap("storm");
      }
    }
    check(
      seen.size === 6 &&
        new Set(labels).size === c.goal &&
        c.progress === c.goal &&
        !c.wrong,
      "campaign",
    );
    check(windy, "missing storm");
    return {
      shots,
      heard,
      labels,
      windy,
      progress: c.progress,
      wrong: c.wrong,
    };
  } else if (mode === "partner") {
    tap(607, 315);
    check(d().pal.on && d().pal.hold, "ally on");
    jump();
    tick(5);
    check(d().pal.thrown > 0, "throw");
    snap("throw");
    tap(607, 315);
    check(!d().pal.on, "ally off");
    walk(455);
    check(d().x > 430, "joystick");
  } else if (mode === "routes") {
    climbFromLeft();
    snap("middle-deck");
    const stock = d().charges;
    pad(stick, 0, 1);
    tick(2);
    pad(stick, 0, 0, false);
    check(d().y > 752, "down drops through the deck");
    check(
      d().charges === stock && c.progress === 0 && c.wrong === 0,
      "no debit or word credit",
    );
  } else if (mode === "valve") {
    const choose = () => d().en.find(o => o.marked && o.w === d().target);
    const side = d().valve.side;
    until(() => {
      const o = choose();
      return o.delay <= 0 && o.x > 119 && o.x < 601;
    }, 840);
    const aligned = () => {
      const o = choose();
      const ahead = (o.x - d().x) * side;
      return o.delay <= 0 && ahead >= 76 && ahead <= 119;
    };
    for (let j = 0; j < 280 && !aligned() && !c.over; j++) {
      const wanted = Math.max(27, Math.min(693, choose().x - side * 96));
      const step = Math.sign(wanted - d().x);
      pad(stick, step, 0);
      tick(3);
      pad(stick, 0, 0, false);
    }
    check(aligned(), "get behind the named shell");
    tap(475, 306);
    const o = choose();
    check(o.stun > 4 && !d().valveSpent && !c.progress, "only a flip so far");
    until(() => choose().tier === 0, 230);
    snap("valve-marked");
    pad(stick, side, 0);
    try {
      until(() => c.progress === 1 || c.wrong > 0, 150);
    } finally {
      pad(stick, 0, 0, false);
    }
    check(c.progress === 1 && !c.wrong && d().valveShell, "named shell travels from the kick");
    until(() => d().valveSpent, 160);
    check(d().valveFlash > 0 && c.progress === 1, "physical valve strike pays no extra learning credit");
    snap("valve-hit");
  } else if (mode === "weather") {
    // Dodge active ground hazards rather than treating one safe spot in
    // the previous layout as permanent cover.
    climbFromLeft();
    until(() => d().age > 6.45);
    snap("wave");
    until(() => d().age > 11.8);
    snap("element");
    check(heard.length > 0, "radio");
  } else {
    tap(475, 306);
    check(d().charges === 3, "no spend before spawn");
    const correct = mode === "right";
    const choice = () =>
      d().en.find((o) => o.marked && (o.w === d().target) === correct);
    check(choice(), "marked choice");
    const initial = d().target;
    walk(choice().x);
    until(() => choice().delay <= 0, 760);
    tap(correct ? 475 : 275, 310);
    check(
      correct ? d().slow > 0 && d().charges === 0 : d().charges === 2,
      "charge",
    );
    snap("quake");
    for (let i = 0; i < 80 && !c.progress && !c.wrong; i++) {
      const dx = choice().x - d().x;
      if (Math.abs(dx) > 18) pad(stick, Math.sign(dx), 0);
      tick(3);
      pad(stick, 0, 0, false);
    }
    check(c.progress || c.wrong, "contact");
    if (correct) {
      check(c.progress === 1 && !c.wrong && d().shield, "correct");
      check(
        d().phase === 1 && !d().en.some((o) => o.marked),
        "physical cleanup",
      );
      snap("kick");
      // Follow the kick with active play until the next wave.
      for (let i = 0; i < 480 && d().phase === 1 && !c.over; i++) {
        const a = d(),
          o = a.en
            .filter((x) => !x.dead)
            .sort((a, b) => b.stun - a.stun || a.delay - b.delay)[0];
        if (!o) {
          tick(4);
          continue;
        }
        const dx = o.x - a.x;
        if (o.delay <= 0 && !o.stun && a.charges && Math.abs(dx) < 146)
          tap(274, 313);
        if ((a.y === 752 || a.y === 590) && o.y + 37 > a.y + 8) {
          pad(stick, 0, 1);
          pad(stick, 0, 0, false);
        }
        if (
          o.delay <= 0 &&
          !o.stun &&
          o.tier !== 2 &&
          Math.abs(dx) < 70 &&
          (o.tier === 0
            ? a.y > 840
            : a.y > 840 &&
              a.decks[1].some(
                ([l, r]) => a.x >= l && a.x <= r && o.x >= l && o.x <= r,
              ))
        )
          jump();
        const dir = Math.sign(dx);
        if (Math.abs(dx) > 15) pad(stick, dir, 0);
        tick(4);
        pad(stick, 0, 0, false);
      }
      check(d().phase === 2 && c.progress === 1 && !c.wrong, "cleanup");
      snap("second");
    } else {
      check(
        c.wrong === 1 && c.lives === 2 && !c.progress && d().target === initial,
        "wrong retained",
      );
      snap("retry");
      const t = () => d().en.find((o) => o.marked && o.w === initial);
      for (let i = 0; i < 260 && !c.progress && !c.over; i++) {
        const o = t(),
          dx = o.x - d().x;
        if (o.delay <= 0 && !o.stun && Math.abs(dx) < 145 && d().charges)
          tap(275, 310);
        if (Math.abs(dx) > 12) pad(stick, Math.sign(dx), 0);
        tick(3);
        pad(stick, 0, 0, false);
      }
      check(c.progress === 1 && c.wrong === 1, "same word");
    }
  }
  return {
    shots,
    heard,
    phase: d().phase,
    rule: d().rule,
    wrong: c.wrong,
    lives: c.lives,
    progress: c.progress,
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
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "partner,weather,right,retry,recovery,valve"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          // Test the held quake on the first three distinct floor layouts.
          // Reverse-valve layouts are verified by the chapter and model probes.
          if (mode === "recovery" && ![1, 3, 5].includes(level)) continue;
          if (mode === "valve" && level > 4) continue;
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
