// Direct controls for opening, patrol and timeout. Full race sweeps use the solver to reach guardian entry.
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
  const w = Math.floor((level - 1) / 4),
    n = (level - 1) % 4;
  q.save().lv = { [w + "-3"]: 1 };
  localStorage.removeItem("pal.road.hammer");
  q.pickLevel(w, n);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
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
    if (
      (!["entrance", "gap", "gap-retry"].includes(mode) && ![1, 4, 6, 10, 24].includes(level)) ||
      shots[id]
    )
      return;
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
  check(
    d().level.startsWith("Mundo " + (w + 1) + "-" + (n + 1) + " "),
    "physical stage",
  );
  const road = d().road;
  check(road.unlocked, "remixes");
  const race = ["race", "timed", "clean", "rush"].indexOf(mode);
  const i =
    race >= 0
      ? race
      : mode === "timeout"
        ? 1
        : mode === "patrol"
          ? 2
          : mode === "coins"
            ? 3
            : 0;
  if (i) tap(i % 2 ? 445 : 275, i < 2 ? 808 : 898);
  check(d().road.mode === i, "mode");
  snap("map");
  tap(360 + (mode === "patrol" ? 1 : -1) * road.short * 192, 493);
  if (race >= 0) {
    until(() => !d().navigating);
    check(d().remix === race, "race mode");
    for (let f = 0; f < 12000 && !c.over && !s.encounter(); f += 6) {
      s.solve();
      tick(6);
      if ([1, 4, 6, 10, 24].includes(level)) {
        if (d().chasing && d().chase.index === 2 && !shots.chase) snap("chase");
        if (d().midway && !shots.midway) snap("midway");
        if (d().chest > 0 && !shots.life) snap("life");
        if (d().guardWindow > 0 && !shots.shield) snap("shield");
        if (d().gi === 1 && !shots.reward) snap("reward");
        if (d().win > 0 && !shots.result) snap("result");
      }
    }
    const v = d();
    const raw = localStorage.getItem("pal.road.2." + w + "-" + n + "-" + i);
    const saved = raw && JSON.parse(raw);
    if (s.encounter()) {
      check(
        saved && saved.podium.length >= 1 && saved.podium.length <= 3,
        "podium",
      );
      check(n !== 3 || saved.x.some((x) => x < 0), "pursuit ghost");
      check(v.midway, "flag skipped");
      check(
        v.timePoints === Math.max(0, v.budget - Math.floor(v.elapsed)) * 10,
        "time award",
      );
      check(v.gi === v.gates && !c.wrong, "words");
      check(v.placement > 0 || v.record, "missing result");
      check(race !== 1 || v.timeBonus === v.gates * 2, "time bonus");
      check(race !== 2 || !v.misses, "damage");
      check(race !== 3 || v.total >= v.coinGoal, "collection");
    }
    return {
      shots,
      midway: v.midway,
      timePoints: v.timePoints,
      streakCoins: v.streakCoins,
      podium: saved?.podium?.length,
      blocks: v.blocks,
      source: v.damageSource,
      rushTaken: v.rushTaken,
      coinGoal: v.coinGoal,
      timeBonus: v.timeBonus,
      placement: v.placement,
      record: v.record,
      elapsed: v.elapsed,
      budget: v.budget,
      coins: v.total,
      hits: v.misses,
      won: !!s.encounter(),
      goals: v.gates,
      done: v.gi,
      lives: c.lives,
      wrong: c.wrong,
      x: v.x,
    };
  }
  if (mode === "patrol") {
    until(() => d().road.patrol);
    snap("ambush");
    until(() => d().road.hits > 0);
    check(!c.wrong && c.lives < 3, "hazard graded");
  } else {
    until(() => !d().navigating);
    check(d().road.key && d().remix === i, "key");
    if (mode === "timeout") {
      until(() => c.over, 18000);
      check(!c.progress && !c.wrong, "timeout graded");
    } else if (["entrance", "gap", "gap-retry"].includes(mode)) {
      const stick = document.querySelector("#pal-stick");
      const buttons = document.querySelectorAll("#pal-thumbs button");
      const jump = buttons[0];
      const run = buttons[2];
      check(stick && jump && run, "thumb controls");
      stick.setPointerCapture =
        jump.setPointerCapture =
        run.setPointerCapture =
          () => {};
      function thumb(el, id, on, x = 0) {
        const box = el.getBoundingClientRect();
        el.dispatchEvent(
          new PointerEvent(on ? "pointerdown" : "pointerup", {
            pointerId: id,
            pointerType: "touch",
            buttons: on ? 1 : 0,
            clientX: box.left + box.width * (0.5 + x * 0.45),
            clientY: box.top + box.height / 2,
            cancelable: true,
            bubbles: true,
          }),
        );
      }
      const a = d();
      const gap = mode === "entrance" ? undefined : a.crossings.find(x => !x.bridge && x.bank < a.entryEnd);
      check(mode === "entrance" || gap, "an open crossing lies inside the approach");
      const upTo = gap ? gap.bank + 46 : a.entryEnd - 40;
      const map = a.entryTiles;
      const get = (x, y) =>
        map[Math.floor(x / 64) * 12 + Math.floor((y - 232) / 64)];
      let held = 0,
        jumps = 0,
        took = false;
      thumb(stick, 7, true, 1);
      thumb(run, 9, true);
      snap("workshop");
      const lives = c.lives;
      if (mode === "gap-retry") {
        thumb(run, 9, false);
        until(() => d().x >= gap.lip + 34, 700);
        thumb(stick, 7, false);
        until(() => c.lives < lives, 120);
        check(c.lives === lives - 1 && !c.wrong && !c.progress &&
          d().damageSource === "pit", "walking into the pit costs one physical life");
        snap("miss");
        thumb(stick, 7, true, 1);
        thumb(run, 9, true);
      }
      const remaining = c.lives;
      for (let frame = 0; frame < 1800; frame += 2) {
        const now = d();
        if (now.x >= upTo || c.over) break;
        if (now.x > 1670 && !took) {
          snap("approach");
          took = true;
        }
        if (held > 0 && (held -= 2) <= 0) thumb(jump, 8, false);
        if (now.on && held <= 0 && now.x > 1500) {
          const wall =
            get(now.x + 62, now.y - 18) || get(now.x + 29, now.y - 18);
          const edge = gap && Math.abs(now.y - 744) < 4
            ? now.x >= gap.lip - 40 && now.x < gap.lip
            : !get(now.x + 83, now.y + 8);
          if (wall || edge) {
            thumb(jump, 8, true);
            held = 27;
            jumps++;
            if (jumps === 1) snap("jump");
          }
        }
        tick(2);
      }
      thumb(stick, 7, false);
      thumb(run, 9, false);
      thumb(jump, 8, false);
      check(
        d().x >= upTo && c.lives > 0 && (!gap || c.lives === remaining) && !c.progress && !c.wrong,
        "thumb traversal of " +
          a.entryRoute.join(" + ") +
          " (" +
          jumps +
          " jumps)",
      );
      snap("arrival");
    } else if (mode === "alto" || mode === "skip" || mode === "life") {
      key("ArrowRight", true);
      until(() => d().x >= 1350);
      key("ArrowRight", false);
      tick(12);
      key("ArrowDown", true);
      key("ArrowDown", false);
      check(d().practice === 8, "spring yard " + d().x);
      let wait = 0,
        left = false,
        right = false;
      for (let j = 0; j < 900 && d().chain < 5; j++) {
        const delta = d().practiceX - d().x;
        if (left !== delta < -18) key("ArrowLeft", (left = delta < -18));
        if (right !== delta > 18) key("ArrowRight", (right = delta > 18));
        if (d().highCue && ++wait === 10) {
          snap("cue");
          if (mode === "alto") tap(368, 329);
        }
        tick(1);
      }
      key("ArrowLeft", false);
      key("ArrowRight", false);
      check(
        d().chain === 5 && wait >= 12 && heard.includes("¡Alto!"),
        "five " + d().chain + " " + d().x + " " + wait,
      );
      check(!!d().sky === (mode === "alto"), "sky state");
      if (mode === "life") {
        left = right = false;
        const before = c.lives;
        for (let f = 0; f < 650 && d().chain < 8; f++) {
          const dx = d().practiceX - d().x;
          if (left !== dx < -18) key("ArrowLeft", (left = dx < -18));
          if (right !== dx > 18) key("ArrowRight", (right = dx > 18));
          tick(1);
        }
        key("ArrowLeft", false);
        key("ArrowRight", false);
        check(d().chain === 8 && c.lives >= before + 1, "eight");
        tick(32);
        snap("eighth");
        const start = d().total;
        for (
          let f = 0;
          f < 12000 && !c.over && !s.encounter() && d().total < 100;
          f += 3
        ) {
          s.solve();
          tick(3);
        }
        check(
          heard.includes("¡Cincuenta!") &&
            d().total >= 100 &&
            heard.includes("¡Cien!") &&
            d().chest > 0,
          "hundred " + start + " " + d().total,
        );
        tick(39);
        snap("life");
      }
      if (mode === "alto") {
        key("ArrowRight", true);
        until(() => d().skyTaken >= 3, 130);
        snap("sky");
        until(() => d().skyTaken >= 11, 240);
        const before = d().points;
        until(() => d().skyTaken === 12, 60);
        check(d().points >= before + 1200, "sky combo award");
        key("ArrowRight", false);
        check(d().airCoins >= 10, "airborne multiplier");
        snap("reward");
      }
    } else if (mode === "coins") {
      key("ArrowRight", true);
      key("Shift", true);
      until(() => d().x > 925);
      key("Shift", false);
      key("ArrowRight", false);
      check(d().total > 0 && d().gust > 0, "wind or coins");
      snap("wind");
      tick(30);
      tap(235, 868);
      check(d().shop, "shop");
      snap("shop");
      const total = d().coins;
      tap(451, 514);
      check(
        d().quote === 1 &&
          heard.at(-1) === "Cinco monedas" &&
          d().coins === total &&
          !d().chart,
        "quote before purchase",
      );
      snap("price");
      tap(451, 514);
      check(d().chart === total >= 5, "map received");
      check(
        total < 5 ? d().coins === total : d().coins === total - 5,
        "map cost",
      );
    } else {
      key("ArrowRight", true);
      until(() => d().x >= 440);
      key("ArrowDown", true);
      key("ArrowDown", false);
      until(() => d().loop > 0);
      snap("loop");
      key("ArrowRight", false);
      until(() => d().loop === 0);
      check(d().vy < 0, "launch");
    }
  }
  check(
    !c.wrong && (mode === "life" ? c.progress === d().gi : !c.progress),
    "unearned credit",
  );
  return {
    shots,
    heard,
    skyTaken: d().skyTaken,
    chart: d().chart,
    chain: d().chain,
    x: d().x,
    hits: d().road.hits,
    remix: d().remix,
    total: d().total,
    stage: d().level,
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
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "loop,coins,patrol,timeout"
      ).split(",")) {
        for (let level = 1; level <= 32; level++) {
          if (
            process.env.LEVELS &&
            !process.env.LEVELS.split(",").includes(String(level))
          )
            continue;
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
