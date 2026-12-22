// Run against the static build. Complete transmissions by reading the visible
// crate positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission(input) {
  const pick = input >= 100 ? Math.floor(input / 100) - 1 : -1;
  const cardTest = pick >= 0;
  const rankTest = input < 0,
    earn = input === -11,
    level = earn ? 1 : Math.abs(input) % 100;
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
  function repairSlots() {
    const { repair, order } = debug();
    const length = order.split(" ").length;
    const pitch = Math.min(150, 656 / length);
    const x = 360 + (repair - (length - 1) / 2) * pitch;
    tap(x, 600);
    tap(x + pitch, 600);
    check(debug().repair < 0, "repair");
  }
  function error(action) {
    const { progress, lives, wrong } = c,
      { order } = debug();
    action();
    until(() => debug().stage === 3);
    check(
      c.progress === progress && c.lives === lives - 1 && c.wrong === wrong + 1,
      "single penalty",
    );
    if (debug().op === "redGate") {
      check(
        debug().alarmGate === [124, 354, 594][debug().marker],
        "wrong gate location",
      );
      delay(48);
      snap("door-alarm");
    }
    snap("alarm");
    until(() => debug().stage === 0);
    delay(36);
    check(debug().order === order && !debug().placed, "replay");
  }
  delay(30);
  snap("intro");
  const dirty = pick === 0 && level % 2 === 1;
  let queued = 0;
  let bonusCount = 0,
    keyboard = false;
  const awardBanner = c.fx.popup.bind(c.fx);
  c.fx.popup = (...args) => {
    if (args[2] === "+3   ◈ +1") bonusCount++;
    awardBanner(...args);
  };
  const assigned = ["redGate", "past", "danger", "ferry"][pick];
  if (cardTest) {
    const { order, alarm, verbs, armor } = debug();
    check(verbs.length === 4, "all four earned");
    tap(595, 221);
    check(debug().ledger, "codebook opens");
    snap("cards");
    delay(185);
    check(
      debug().alarm === alarm && debug().order === order && !c.progress,
      "briefing time",
    );
    const x = pick % 2 ? 522 : 190,
      y = pick < 2 ? 418 : 670;
    tap(x, y);
    check(debug().chosen === pick, "selection");
    snap("select");
    tap(x, y);
    check(debug().chosen === -1, "deselect");
    tap(x, y);
    const held = debug().reserve;
    queued = held;
    check(debug().armor === armor, "shield entered paused mission");
    tap(360, 914);
    check(
      debug().reserve === 0 && debug().armor === armor + held,
      "shield lost on resume",
    );
    check(
      !debug().ledger &&
        !debug().advancedReplay &&
        !c.progress &&
        debug().order === order,
      "back to order",
    );
  }
  if (rankTest) {
    check(
      earn ? debug().rankBest < 3 : debug().rankBest === 3,
      "stored command rank",
    );
    if (level <= 4 && !earn) {
      tap(542, 400);
      check(debug().advancedReplay, "replay gating");
      snap("briefing");
    }
  }
  let routeMiss = false;
  if (level === 1 && !rankTest && !cardTest) {
    tap(debug().radio, 922);
    check(debug().tuned, "tune");
    const bad = debug().crates.find((a) => a[2] !== "Abre");
    error(() => tap(bad[0], bad[1]));
  }
  let legs = 0,
    crashes = 0,
    bridgeReward = [];
  let sabotage = 0,
    wrongDoor = false,
    trap = false,
    evaded = false;
  for (let n = 0; n < 50 && c.progress < c.goal; n++) {
    const { order, op } = debug();
    if (cardTest && c.progress === debug().assignment)
      check(op === assigned, "selected order");
    seen.push(op);
    if (!rankTest && !cardTest && level === 1 && op === "lamp" && !routeMiss) {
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
        repairSlots();
        sabotage++;
      }
    }
    for (const w of sequence) {
      const a = debug().crates.find((u) => u[3] === -1 && u[2] === w);
      check(!!a, "missing crate");
      tap(a[0], a[1]);
      delay(32);
      if (debug().repair >= 0) {
        snap("swap");
        repairSlots();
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
        // Count independent festival shield awards between takeoff and landing.
        const before = c.lives + debug().armor,
          grants = debug().relayAwards;
        until(() => debug().chase.impact > 0);
        const awarded = debug().relayAwards - grants;
        check(
          c.lives + debug().armor === before + awarded - 1 &&
            c.progress === progress &&
            c.wrong === wrong,
          "crash costs exactly one shield or life",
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
      if (
        cardTest &&
        op === "redGate" &&
        c.progress === debug().assignment &&
        dirty &&
        !wrongDoor
      ) {
        const wrong = (debug().objective + 1) % 3;
        error(() => tap([124, 354, 594][wrong], 651));
        wrongDoor = true;
        continue;
      }
      // The tree moves, while switches, exits and shelter have physical locations.
      const dock = op === "redGate" || op === "ferry";
      const k = dock
        ? (2 * (level - 1) + c.progress + Number(op === "redGate")) % 3
        : ["ask", "treasure", "clue"].includes(op)
          ? (level - 1 + c.progress) % 3
          : op === "shelter" || op === "past"
            ? 0
            : ["avoid", "leave", "danger"].includes(op)
              ? 2
              : 1;
      const credit = c.progress;
      const selected = cardTest && credit === debug().assignment;
      const coins = c.extraCoins,
        shields = debug().armor;
      if (selected && level % 2 === 0) {
        function press(key) {
          for (const type of ["keydown", "keyup"])
            window.dispatchEvent(
              new KeyboardEvent(type, { key, bubbles: true, cancelable: true }),
            );
        }
        press("ArrowLeft");
        press("ArrowLeft");
        for (let i = 0; i < k; i++) press("ArrowRight");
        press(level % 4 === 0 ? "Enter" : "ArrowUp");
        check(debug().marker === k, "keyboard target");
        keyboard = true;
      } else tap([124, 354, 594][k], 651);
      if (dock) {
        until(() => debug().port.arrival > 0);
        check(
          c.progress === credit && debug().stage === 1,
          "early dock credit",
        );
        delay(19);
        snap(op + "-arrival");
      }
      until(() => debug().stage === 2);
      check(c.progress === credit + 1, "dock reward");
      if (cardTest && credit === debug().assignment) {
        check(debug().paid === !dirty, "assignment payout");
        check(bonusCount === Number(!dirty), "bonus count");
        if (!dirty)
          check(
            c.extraCoins >= coins + 3 && debug().armor >= shields + 1,
            "missing credit or armor",
          );
        snap("return");
      }
      if (op === "past" || op === "danger")
        check(!hits.some((h) => h[2] === 1), "direct route took damage");
    }
    check(debug().stage === 2, "execution");
    if (debug().newVerb >= 0) snap("earn" + debug().newVerb);
    if (op === "lamp") check(debug().light, "lamp");
    if (op === "jump" || op === "ferry" || op === "vault") snap(op);
    if (c.progress !== c.goal) until(() => debug().stage === 0);
  }
  check(
    c.progress === c.goal && debug().escaped === 5 && debug().bridge,
    "escape",
  );
  if (level === 1 && !rankTest && !cardTest)
    check(
      debug().rankText === "Agente" && debug().cleanRuns === c.goal - 3,
      "entry rank",
    );
  if (cardTest)
    check(seen.includes(assigned) && debug().paid === !dirty, "card finish");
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
    assigned,
    queued,
    bonusCount,
    keyboard,
    wrongDoor,
    paid: debug().paid,
    verbs: debug().verbs,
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
  const start = (level = 1) => {
    q.closeAll();
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.play("frases", undefined, undefined, level);
    return q.session();
  };
  let c, s, rx;
  function load(level = 1) {
    c = start(level);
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
  drag(593, 219);
  check(s.dbg().ledger, "locked book");
  drag(158, 411);
  check(s.dbg().chosen === -1 && !c.progress, "locked card");
  drag(360, 912);
  check(!s.dbg().ledger, "close book");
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
  load(2);
  const gateOrder = s.dbg().order;
  check(s.dbg().op === "redGate", "gate briefing");
  drag(590, 224);
  const armor = s.dbg().armor;
  for (let i = 0; i < 2; i++)
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Shift", bubbles: true }),
    );
  check(s.dbg().reserve === 1 && s.dbg().armor === armor, "queued shield once");
  drag(350, 906);
  check(
    !s.dbg().reserve &&
      s.dbg().armor === armor + 1 &&
      s.dbg().relayAwards === 1,
    "resume grants once",
  );
  const badGate = s.dbg().crates.find((a) => a[2] !== gateOrder.split(" ")[0]);
  drag(badGate[0], badGate[1]);
  tick(38);
  check(
    s.dbg().alarmGate === 354 && c.wrong === 1 && c.lives === 2 && !c.progress,
    "bad assembly opens wrong gate",
  );
  tick(250);
  check(
    s.dbg().order === gateOrder &&
      !s.dbg().placed &&
      s.dbg().stage === 0 &&
      c.wrong === 1,
    "wrong door retry",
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
  async function arm() {
    rx = undefined;
    drag(560, 915);
    check(!rx, "mic armed");
    const deadline = performance.now() + 8000;
    while (s.dbg().micSpeechBusy && performance.now() < deadline)
      await new Promise(requestAnimationFrame);
    check(!s.dbg().micSpeechBusy, "narrator released the channel");
    drag(560, 915);
    check(rx, "listen after the call");
  }
  function send(transcript) {
    rx.onresult({ results: [[{ transcript }]] });
    for (let i = 0; i < 240 && s.dbg().micState === "loading"; i++) tick(1);
  }
  load();
  await arm();
  send("ruido");
  check(c.progress === 0 && c.wrong === 0, "uncertain speech");
  drag(560, 915);
  send(s.dbg().order);
  check(c.progress === 1, "accepted voice");
  const daily = async () => {
    load();
    drag(360, 400);
    const { order, crates } = s.dbg();
    await arm();
    send(order);
    if (s.dbg().stage === 1) {
      check(c.progress === 0, "speech cannot skip the harbor");
      drag([124, 354, 594][s.dbg().port.goal], 651);
      for (let i = 0; i < 600 && s.dbg().stage === 1; i++) tick(1);
    }
    check(c.progress === 1 && s.dbg().dailyScore > 0, "daily");
    return JSON.stringify([order, crates, s.dbg().streak]);
  };
  const first = await daily();
  check(await daily() === first, "daily repeat");
  return "stack, patrol, simulated speech and daily replay passed";
}

async function duelChecks() {
  const q = window.__quest,
    e = q.engine;
  let c, s, spoken;
  const check = (ok, reason) => {
    if (!ok) throw new Error(reason + " " + JSON.stringify(s.dbg()));
  };
  function start(level) {
    q.closeAll();
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.play("frases", undefined, undefined, level);
    c = q.session();
    s = c.scene;
    spoken = [];
    const say = c.say.bind(c);
    c.say = (text, ...args) => {
      spoken.push([text, args[0]]);
      say(text, ...args);
    };
  }
  const dbg = () => s.dbg();
  function until(pred, limit = 1750) {
    for (let i = 0; i < limit; i++) {
      if (pred()) return;
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
    check(pred(), "condition did not resolve");
  }
  function tap(x, y) {
    const p = { x, y };
    Object.assign(c.ptr, p, { down: true });
    s.down(p);
    c.ptr.down = false;
    s.up(p);
  }
  function assemble() {
    const order = dbg().order.split(" ");
    for (let i = 0; i < order.length; i++) {
      const crate = dbg().crates.find((a) => a[3] < 0 && a[2] === order[i]);
      check(crate, "expected crate");
      until(() => {
        tap(crate[0], crate[1]);
        return dbg().placed === i + 1;
      }, 100);
    }
  }
  const results = [];
  const shots = {};
  function snapshot(name) {
    e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(e.g);
    shots[name] = e.canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  for (const level of [1, 4, 7, 10]) {
    start(level);
    const { order, orderBudget, replayCost } = dbg();
    const lives = c.lives;
    let frames = 0;
    until(() => frames++ === 60, 61);
    const tickCost = orderBudget - dbg().orderTime;
    check(tickCost > 0.5 * c.speed && tickCost < c.speed, "mission clock pace");
    let before = dbg().orderTime;
    tap(650, 930);
    check(
      Math.abs(before - dbg().orderTime - replayCost) < 0.00001,
      "replay debit",
    );
    check(
      spoken.at(-1)?.[0] === order,
      "replay calls the intercepted sentence",
    );
    before = dbg().orderTime;
    s.hint();
    check(
      Math.abs(before - dbg().orderTime - replayCost) < 0.00001,
      "hint replay debit",
    );
    for (let i = 0; i < 20 && dbg().stage === 0; i++) tap(650, 930);
    check(
      dbg().stage === 3 && c.lives === lives - 1 && !c.wrong && !c.progress,
      "deadline counts as a hazard",
    );
    if (level === 1) snapshot("deadline");
    until(() => dbg().stage === 0);
    check(
      dbg().order === order && !dbg().placed && dbg().orderTime === orderBudget,
      "same order receives a fresh clock",
    );
    results.push({ level, replayCost, budget: orderBudget });
  }

  for (const initial of [true, false]) {
    start(1);
    if (!initial) until(() => dbg().rivalPlaced === 1);
    const original = dbg().rivalWords.slice();
    snapshot(initial ? "duel-start" : "rival-placed");
    assemble();
    const { stolen, snatched, rivalPlaced, skipTimer } = dbg();
    check(
      stolen === 1 && dbg().duel === 1 && snatched === original[rivalPlaced],
      "take rival's actual next tile",
    );
    check(
      rivalPlaced === Number(!initial) && skipTimer === (initial ? 6 : 3.5),
      "stealing a verb blocks longer",
    );
    until(() => dbg().stage === 0);
    check(
      dbg().skipTimer === skipTimer &&
        dbg().rivalPlaced === rivalPlaced &&
        dbg().rivalWords.join() === original.join(),
      "unfinished rival board persists",
    );
    snapshot(initial ? "verb-stolen" : "tile-stolen");
    until(() => dbg().skipTimer === 0);
    check(dbg().rivalPlaced === rivalPlaced, "no progress with a missing tile");
    until(() => dbg().rivalPlaced > rivalPlaced);
  }

  start(1);
  until(() => dbg().duel === -1);
  // Voice finishes on the wall clock, while the test advances gameplay in steps.
  for (let i = 0; i < 250 && dbg().rivalVoice > 0; i++) {
    await new Promise((resolve) => setTimeout(resolve, 24));
    c.tick(1 / 60);
    s.update(1 / 60);
  }
  check(
    dbg().rivalPlaced === dbg().rivalWords.length &&
      dbg().hunt > 0 &&
      !c.progress,
    "rival sends a complete order and summons a patrol",
  );
  check(
    spoken.at(-1)?.[0] === dbg().rivalWords.join(" ") &&
      spoken.at(-1)?.[1] === 1,
    "right radio channel plays the rival’s own sentence",
  );
  snapshot("rival-transmitted");
  assemble();
  check(
    dbg().stolen === 0 && dbg().duel === -1,
    "a late transmission cannot steal a tile",
  );

  for (const repair of [false, true]) {
    start(10);
    const order = dbg().order;
    assemble();
    const scrambled = dbg();
    check(
      scrambled.stage === 0 &&
        scrambled.repair >= 0 &&
        scrambled.placed === order.split(" ").length &&
        scrambled.slots.join(" ") !== order &&
        !c.progress &&
        !c.wrong,
      "enemy swaps a fully built order before dispatch",
    );
    snapshot("full-sabotage");
    if (repair) {
      const middle = (scrambled.slots.length - 1) / 2;
      const pitch = Math.min(150, 656 / scrambled.slots.length);
      tap(360, 690);
      check(
        dbg().repair === scrambled.repair,
        "unrelated tap cannot fix the swap",
      );
      const x = (slot) => 360 + (slot - middle) * pitch;
      tap(x(scrambled.repair), 602);
      check(
        dbg().repairPick === scrambled.repair && dbg().stage === 0,
        "first word is a selection, not a repair",
      );
      tap(x(scrambled.repair === 0 ? 2 : 0), 602);
      check(
        dbg().repair === scrambled.repair && dbg().repairPick < 0 && !c.wrong,
        "wrong pair leaves the transmission locked",
      );
      tap(x(scrambled.repair), 602);
      tap(x(scrambled.repair + 1), 602);
      check(
        dbg().slots.join(" ") === order &&
          dbg().repair < 0 &&
          dbg().stage === 1 &&
          !c.progress &&
          !c.wrong,
        "repair transmits but the crew still has to act",
      );
      check(
        dbg().orderTime === scrambled.orderTime,
        "dispatch retains remaining mission time",
      );
      let fieldFrames = 0;
      until(() => fieldFrames++ === 60, 61);
      check(
        dbg().orderTime < scrambled.orderTime,
        "clock runs during field movement",
      );
      snapshot("repaired-transmission");
    } else {
      const lives = c.lives;
      until(() => dbg().stage === 3);
      check(
        c.lives === lives - 1 && !c.wrong && !c.progress,
        "unfixed sabotage hurts without grading Spanish",
      );
      until(() => dbg().stage === 0);
      check(dbg().order === order, "sabotaged order retries");
    }
  }
  return { results, shots };
}

async function harborRoute({ level, baseline }) {
  const q = window.__quest;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("frases", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    e = q.engine;
  const debug = () => s.dbg();
  const assertion = (value, text) => {
    if (!value)
      throw Error(
        text +
          " " +
          JSON.stringify({
            level,
            progress: c.progress,
            lives: c.lives,
            scene: debug(),
          }),
      );
  };
  const shots = {};
  const snap = (id) => {
    e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(e.g);
    shots[id] = e.canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
  };
  snap("desk");
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (
    let f = 0;
    f < 60 &&
    document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== e.canvas;
    f++
  )
    await new Promise((resolve) => requestAnimationFrame(resolve));
  e.canvas.setPointerCapture = () => {};
  const box = e.canvas.getBoundingClientRect();
  const tap = (x, y) => {
    const clientX = box.x + (x * box.width) / 720,
      clientY = box.y + (y * box.height) / 1000;
    assertion(
      document.elementFromPoint(clientX, clientY) === e.canvas,
      "canvas receives touch",
    );
    for (const type of ["pointerdown", "pointerup"])
      e.canvas.dispatchEvent(
        new PointerEvent(type, {
          clientX,
          clientY,
          pointerId: 1,
          pointerType: "touch",
          buttons: Number(type === "pointerdown"),
          bubbles: true,
        }),
      );
  };
  const tick = (n = 1) => {
    for (let f = 0; f < n; f++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  };
  const until = (predicate, text) => {
    for (let f = 0; f < 480 && !predicate(); f++) tick();
    assertion(predicate(), text);
  };
  const send = () => {
    tap(debug().radio, 921);
    for (const word of debug().order.split(" ")) {
      const crate = debug().crates.find(
        (item) => item[3] < 0 && item[2] === word,
      );
      tap(crate[0], crate[1]);
      tick(34);
      if (debug().repair >= 0) {
        const { repair, order } = debug();
        const n = order.split(" ").length;
        const pitch = Math.min(150, 656 / n);
        const x = 360 + (repair - (n - 1) / 2) * pitch;
        tap(x, 600);
        tap(x + pitch, 600);
      }
    }
  };
  for (let i = 0; i < 6 && debug().stage !== 1; i++) {
    send();
    if (debug().stage === 2) until(() => debug().stage === 0, "next intercept");
  }
  assertion(
    debug().stage === 1 && debug().objective >= 0,
    "harbor is reachable",
  );
  snap("harbor");
  if (baseline) return { shots };
  const port = debug().port;
  const progress = c.progress;
  let favorCount = 0;
  const visualReward = c.fx.popup.bind(c.fx);
  c.fx.popup = (...args) => {
    if (args[1] === 555) favorCount++;
    visualReward(...args);
  };
  tap(port.beacon, 827);
  until(() => debug().port.signal, "beacon responds");
  assertion(
    c.progress === progress && !debug().dispatchFavor && favorCount === 0,
    "beacon gives no grade or favor",
  );
  const target = [124, 354, 594][port.goal];
  tap(target, 651);
  until(() => debug().port.y < 755, "cross the bridge by touch");
  assertion(
    c.progress === progress && debug().port.bridge >= 0,
    "still crossing",
  );
  snap("crossing");
  until(() => debug().stage === 2, "execute order");
  assertion(
    c.progress === progress + 1 && debug().dispatchFavor && favorCount === 1,
    "correct objective pays once",
  );
  snap("reward");
  return { shots, route: port.name, progress: c.progress, favorCount };
}

(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch(),
      faults = [];
    try {
      const p = await b.newPage({
        viewport: process.env.WIDE
          ? { width: 844, height: 390 }
          : { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      p.on("pageerror", (e) => faults.push(e.message));
      await p.goto(process.env.URL || "http://127.0.0.1:8123/");
      if (process.env.URL) await p.locator("#play").tap();
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => cancelAnimationFrame(__quest.engine.raf));
      if (process.env.ROUTE) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(harborRoute, {
            level,
            baseline: !!process.env.URL,
          });
          if (process.env.SHOTS) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            for (const [key, jpeg] of Object.entries(shots)) {
              fs.writeFileSync(
                `${process.env.SHOTS}/${lib.name()}-${level}-${key}.jpg`,
                Buffer.from(jpeg, "base64"),
              );
            }
          }
          console.log(lib.name(), level, JSON.stringify(result));
        }
        assert.deepEqual(faults, []);
        continue;
      }
      if (process.env.DUEL) {
        const { shots, results } = await p.evaluate(duelChecks);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [name, jpeg] of Object.entries(shots))
            fs.writeFileSync(
              `${process.env.SHOTS}/${lib.name()}-${name}.jpg`,
              Buffer.from(jpeg, "base64"),
            );
        }
        assert.deepEqual(faults, []);
        console.log(lib.name(), JSON.stringify(results));
        continue;
      }
      // Check unarmored damage on fresh storage before the shared festival can award armor.
      console.log(lib.name(), await p.evaluate(interactions));
      for (const level of process.env.CARDS
        ? [
            1,
            4,
            5,
            ...Array.from(
              { length: 40 },
              (_, i) => 100 * (1 + Math.floor(i / 10)) + 1 + (i % 10),
            ),
          ]
        : process.env.RANK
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
