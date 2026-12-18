// Run against the static build. Complete transmissions by reading the visible
// crate positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission(input) {
  const rankTest = input < 0,
    earn = input === -11,
    level = earn ? 1 : Math.abs(input);
  const q = window.__quest;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("frases", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    g = q.engine.g,
    canvas = q.engine.canvas,
    debug = () => s.dbg(),
    snaps = {},
    seen = [];
  const hits = [],
    hurt = c.hurt.bind(c);
  c.hurt = (x, y) => {
    hits.push([x, y, debug().stage, debug().hunt, c.lives]);
    hurt(x, y);
  };
  const check = (v, name) => {
    if (!v)
      throw Error(
        name +
          " " +
          JSON.stringify({
            hits,
            over: c.over,
            lives: c.lives,
            debug: debug(),
          }),
      );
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
  function error(action) {
    const { progress, lives, wrong } = c,
      { order } = debug();
    action();
    until(() => debug().stage === 3);
    check(
      c.progress === progress && c.lives === lives - 1 && c.wrong === wrong + 1,
      "single penalty",
    );
    snap("alarm");
    until(() => debug().stage === 0);
    delay(36);
    check(debug().order === order && !debug().placed, "replay");
  }
  delay(30);
  snap("intro");
  if (rankTest) {
    check(
      earn ? debug().rankBest < 3 : debug().rankBest === 3,
      "stored command rank",
    );
    if (level <= 4 && !earn) {
      tap(542, 344);
      check(debug().advancedReplay, "replay gating");
      snap("briefing");
    }
  }
  let routeMiss = false;
  if (level === 1 && !rankTest) {
    tap(debug().radio, 922);
    check(debug().tuned, "tune");
    const bad = debug().crates.find((a) => a[2] !== "Abre");
    error(() => tap(bad[0], bad[1]));
  }
  let legs = 0,
    crashes = 0,
    bridgeReward = [];
  let sabotage = 0,
    trap = false,
    evaded = false;
  for (let n = 0; n < 50 && c.progress < c.goal; n++) {
    const { order, op } = debug();
    seen.push(op);
    if (!rankTest && level === 1 && op === "lamp" && !routeMiss) {
      const wrong = debug().crates.find((a) => a[2] !== order.split(" ")[0]);
      error(() => tap(wrong[0], wrong[1]));
      routeMiss = true;
    }
    if (op === "clue") {
      tap(95, 406);
      check(debug().evaded, "answer diversion");
      evaded = true;
    }
    const sequence = order.split(" ");
    if (n === 0 && sequence.length >= 2 && sequence[0] !== sequence[1]) {
      const [start, end] = sequence.map((w) =>
        debug().crates.find((a) => a[2] === w),
      );
      const from = { x: start[0], y: start[1] },
        to = { x: end[0], y: end[1] };
      Object.assign(c.ptr, from, { down: true });
      s.down(from);
      s.move(to);
      c.ptr.down = false;
      s.up(to);
      delay(35);
      check(debug().lifting && !debug().placed, "suspended pair");
      snap("crane");
      until(() => !debug().lifting);
      check(debug().placed === 2 && debug().stackCount === 1, "delivered pair");
      delay(32);
      sequence.splice(0, 2);
      if (debug().repair >= 0) {
        const index = debug().repair;
        tap(
          360 +
            (index - (sequence.length + 1) / 2) *
              Math.min(150, 656 / (sequence.length + 2)),
          600,
        );
        sabotage++;
      }
    }
    for (const w of sequence) {
      const a = debug().crates.find((u) => u[3] === -1 && u[2] === w);
      check(!!a, "missing crate");
      tap(a[0], a[1]);
      delay(32);
      if (debug().repair >= 0) {
        const { repair } = debug(),
          len = order.split(" ").length;
        snap("swap");
        tap(360 + (repair - (len - 1) / 2) * Math.min(150, 656 / len), 600);
        check(debug().repair === -1, "repair");
        sabotage++;
      }
    }
    if (debug().chase) {
      const progress = c.progress,
        wrong = c.wrong;
      check(
        debug().chase.command === op && progress === c.goal - 5 + legs,
        "driving credit held",
      );
      if (op === "jump" && !rankTest) {
        const before = c.lives + debug().armor;
        until(() => debug().chase.impact > 0);
        check(
          c.lives + debug().armor === before - 1 &&
            c.progress === progress &&
            c.wrong === wrong,
          "crash costs protection only",
        );
        snap("collision");
        crashes++;
        until(() => !debug().chase.impact);
        check(
          debug().order === order && debug().chase.index === 0,
          "retry checkpoint",
        );
      }
      // The expedition can also grant coins on the final answer.
      // Observe individual awards without supplying or changing their values.
      const awards = [];
      let balance = c.extraCoins;
      let banners = 0;
      const popup = c.fx.popup.bind(c.fx);
      if (op === "bridge") {
        Object.defineProperty(c, "extraCoins", {
          configurable: true,
          get: () => balance,
          set(value) {
            awards.push(value - balance);
            balance = value;
          },
        });
        c.fx.popup = (...args) => {
          if (args[2] === "Luego ×2   +4") banners++;
          popup(...args);
        };
      }
      for (let n = 0; n < 4 && debug().chase; n++) {
        const a = debug().chase;
        until(() => debug().chase.remaining < 0.68);
        const dir =
          op === "bridge"
            ? a.required
            : n > 0
              ? 0
              : order.includes("derecha")
                ? 1
                : order.includes("izquierda")
                  ? -1
                  : 0;
        if (level % 2) tap(360 + 237 * dir, 910);
        else if (dir) s.dir(dir < 0 ? "left" : "right");
        else s.act();
        delay(10);
        snap("convoy-" + op + "-" + n);
        until(
          () =>
            !debug().chase ||
            debug().chase.index !== a.index ||
            debug().chase.impact > 0,
        );
        check(!debug().chase?.impact, "missed steering");
      }
      check(
        c.progress === progress + 1 && c.wrong === wrong,
        "single successful delivery",
      );
      if (op === "bridge") {
        Object.defineProperty(c, "extraCoins", {
          value: balance,
          writable: true,
        });
        c.fx.popup = popup;
        check(
          awards[0] === 2 && awards.includes(4) && banners === 1,
          "bridge awards",
        );
        bridgeReward = awards;
        check(order.startsWith("Luego ") && debug().chain >= 2, "linked order");
      }
      legs++;
    } else if (debug().stage === 1) {
      snap(op);
      if (
        rankTest &&
        !earn &&
        !routeMiss &&
        (op === "past" || op === "danger")
      ) {
        const before = c.progress;
        error(() => tap(op === "past" ? 594 : 124, 651));
        check(before === c.progress, "route held");
        routeMiss = true;
        continue;
      }
      if (op === "avoid" && !trap && !rankTest) {
        error(() => tap(354, 653));
        trap = true;
        continue;
      }
      // The tree moves, while switches, exits and shelter have physical locations.
      const k = ["ask", "treasure", "clue"].includes(op)
        ? (level - 1 + c.progress) % 3
        : op === "shelter" || op === "past"
          ? 0
          : ["avoid", "leave", "danger"].includes(op)
            ? 2
            : 1;
      tap([124, 354, 594][k], 651);
      until(() => debug().stage === 2);
      if (op === "past" || op === "danger")
        check(!hits.some((h) => h[2] === 1), "direct route took damage");
    }
    check(debug().stage === 2, "execution");
    if (op === "lamp") check(debug().light, "lamp");
    if (op === "jump" || op === "ferry" || op === "vault") snap(op);
    if (c.progress !== c.goal) until(() => debug().stage === 0);
  }
  check(
    c.progress === c.goal && debug().escaped === 5 && debug().bridge,
    "escape",
  );
  if (level === 1 && !rankTest)
    check(
      debug().rankText === "Agente" && debug().cleanRuns === c.goal - 3,
      "entry rank",
    );
  if (level === 2 && !rankTest) check(trap, "negation");
  if (level === 5) check(evaded, "interrogation");
  if (level === 10) check(sabotage, "sabotage");
  check(legs === 5 && crashes === Number(!rankTest), "all five driving orders");
  if (rankTest) {
    check(debug().rankBest === 3, "promotion saved");
    if (earn)
      check(
        debug().rankText === "Comandante" && debug().cleanRuns === c.goal,
        "flawless",
      );
    else
      check(
        routeMiss &&
          seen.includes(level % 2 ? "danger" : "past") &&
          debug().rankText === "Capitán",
        "advanced retry",
      );
    snap("grade");
  }
  return {
    snaps,
    seen,
    rankText: debug().rankText,
    routeMiss,
    sabotage,
    trap,
    legs,
    crashes,
    bridgeReward,
    progress: c.progress,
    goal: c.goal,
  };
}
async function interactions() {
  const q = __quest;
  const start = () => {
    q.closeAll();
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.play("frases", undefined, undefined, 1);
    return q.session();
  };
  let c, s, rx;
  function load() {
    c = start();
    s = c.scene;
  }
  function drag(x, y, tx = x, ty = y) {
    const a = { x, y },
      b = { x: tx, y: ty };
    Object.assign(c.ptr, a, { down: true });
    s.down(a);
    s.move(b);
    c.ptr.down = false;
    s.up(b);
  }
  const tick = (n) => {
    for (let i = 0; i < n; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  };
  const check = (ok, tag) => {
    if (!ok) throw Error(tag + " " + JSON.stringify(s.dbg()));
  };
  load();
  const [a, b] = s
    .dbg()
    .order.split(" ")
    .map((w) => s.dbg().crates.find((t) => t[2] === w));
  drag(a[0], a[1], b[0], b[1]);
  tick(30);
  check(
    s.dbg().lifting && !s.dbg().placed && !s.solve(),
    "hold until crane lands",
  );
  drag(a[0], a[1]);
  drag(300, 342);
  check(
    s.dbg().lifting && !s.dbg().placed && !c.wrong,
    "ignore taps in flight",
  );
  s.draw(q.engine.g);
  for (let i = 0; i < 120 && s.dbg().lifting; i++) tick(1);
  check(
    !s.dbg().lifting && s.dbg().placed === 2 && s.dbg().stackCount === 1,
    "crane stack",
  );
  tick(600);
  check(s.dbg().intercepted === false && s.dbg().alarm > 0, "alarm");
  const w = c.wrong;
  for (let i = 0; i < 2200 && c.lives === 3; i++) tick(1);
  check(
    c.wrong === w && c.lives === 2 && c.progress === 0,
    "patrol damage without grading",
  );
  load();
  const sentence = s.dbg().order;
  const [firstBox, secondBox] = sentence
    .split(" ")
    .map((w) => s.dbg().crates.find((t) => t[2] === w));
  drag(firstBox[0], firstBox[1], 510, 599);
  check(
    s.dbg().jammed && c.wrong === 1 && c.lives === 2 && !c.progress,
    "first word in last slot",
  );
  tick(210);
  check(
    s.dbg().order === sentence && !s.dbg().jammed && !s.dbg().placed,
    "unjam same order",
  );
  const coins = c.extraCoins;
  drag(firstBox[0], firstBox[1], secondBox[0], secondBox[1]);
  tick(20);
  drag(s.dbg().radio, 922);
  check(
    s.dbg().lifting && s.dbg().tuned && c.extraCoins === coins,
    "tune in flight",
  );
  tick(120);
  check(
    c.extraCoins === coins + 1 &&
      !c.progress &&
      c.wrong === 1 &&
      s.dbg().placed === 2,
    "one landing bonus without phrase credit",
  );
  // Stub recognition callbacks, with no user microphone or external recognition service.
  Object.defineProperty(window, "SpeechRecognition", {
    configurable: true,
    value: class {
      start() {
        rx = this;
      }
      abort() {}
    },
  });
  load();
  drag(560, 915);
  check(!rx, "mic armed");
  drag(560, 915);
  const send = (transcript) => rx.onresult({ results: [[{ transcript }]] });
  send("ruido");
  check(c.progress === 0 && c.wrong === 0, "uncertain speech");
  drag(560, 915);
  send(s.dbg().order);
  check(c.progress === 1, "accepted voice");
  const daily = () => {
    load();
    drag(360, 342);
    const { order, crates } = s.dbg();
    drag(560, 915);
    drag(560, 915);
    send(order);
    if (s.dbg().stage === 1) {
      check(c.progress === 0, "speech cannot skip the harbor");
      drag([124, 354, 594][s.dbg().port.goal], 651);
      for (let i = 0; i < 600 && s.dbg().stage === 1; i++) tick(1);
    }
    check(c.progress === 1 && s.dbg().dailyScore > 0, "daily");
    return JSON.stringify([order, crates, s.dbg().streak]);
  };
  const first = daily();
  check(daily() === first, "daily repeat");
  return "stack, patrol, simulated speech and daily replay passed";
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
      // Check unarmored damage on fresh storage before the shared festival can award armor.
      console.log(lib.name(), await p.evaluate(interactions));
      for (const level of process.env.RANK
        ? [-11, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10]
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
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
