// Run against the static build. Complete transmissions by reading the visible
// crate positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission(level) {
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
  if (level === 1) {
    tap(debug().radio, 922);
    check(debug().tuned, "tune");
    const bad = debug().crates.find((a) => a[2] !== "Abre");
    error(() => tap(bad[0], bad[1]));
  }
  let sabotage = 0,
    trap = false,
    evaded = false;
  for (let n = 0; n < 50 && c.progress < c.goal; n++) {
    const { order, op } = debug();
    seen.push(op);
    if (op === "clue") {
      tap(95, 406);
      check(debug().evaded, "answer diversion");
      evaded = true;
    }
    for (const w of order.split(" ")) {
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
    if (debug().stage === 1) {
      snap(op);
      if (op === "avoid" && !trap) {
        error(() => tap(354, 653));
        trap = true;
        continue;
      }
      // The tree moves, while switches, exits and shelter have physical locations.
      const k = ["ask", "treasure", "clue"].includes(op)
        ? (level - 1 + c.progress) % 3
        : op === "shelter"
          ? 0
          : ["avoid", "leave"].includes(op)
            ? 2
            : 1;
      tap([124, 354, 594][k], 651);
      until(() => debug().stage === 2);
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
  if (level === 2) check(trap, "negation");
  if (level === 5) check(evaded, "interrogation");
  if (level === 10) check(sabotage, "sabotage");
  return { snaps, seen, sabotage, trap, progress: c.progress, goal: c.goal };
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
  check(s.dbg().placed === 2 && s.dbg().stackCount === 1, "crane stack");
  tick(600);
  check(s.dbg().intercepted === false && s.dbg().alarm > 0, "alarm");
  const w = c.wrong;
  for (let i = 0; i < 2200 && c.lives === 3; i++) tick(1);
  check(c.wrong === w && c.lives === 2 && c.progress === 0, "patrol damage without grading");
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
