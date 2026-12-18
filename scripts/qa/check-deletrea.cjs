// Use browser pointer events against the actual canvas. Read the temple
// plan, but never call solve(), write lesson state or skip a room transition.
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
  let pack;
  if (mode === "small") {
    q.play("deletrea", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("deletrea", pack, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
  c.say = (t,side) => {
    heard.push(t);
    say(t,side);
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
  if (mode === "duo") {
    tap(100, 224);
    check(d().relay, "relay");
  }
  if (mode.startsWith("day")) {
    tap(356, 218);
    check(d().lobby, "lobby");
    tap(360, 800);
    check(d().daily, "daily");
    if (mode === "day") tick(121);
    else check(d().ghost > 0, "ghost");
  }
  if (mode === "keys") {
    const key = (key, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", {
          key,
          cancelable: true,
        }),
      );
    if (d().echo >= 0) tap(d().echo ? 535 : 150, 630);
    const x = d().p.x;
    key("ArrowLeft", true);
    tick(10);
    key("ArrowLeft", false);
    check(d().p.x < x - 15, "keyboard steer");
    key("ArrowUp", true);
    until(() => d().charge >= 0.8);
    key("ArrowUp", false);
    tick(15);
    check(d().p.vy < 0 && !d().p.ground, "keyboard charge");
    until(() => d().p.ground);
    if (d().p.stand < 0) {
      key(" ", true);
      key(" ", false);
      tick(3);
      check(d().p.vy < 0, "jump");
    } else {
      key(" ", true);
      key(" ", false);
      check(d().cargo >= 0, "lift");
    }
    check(c.progress === 0 && c.wrong === 0, "movement graded");
    return { shots, keys: true };
  }
  if (mode === "hazard") {
    if (d().echo >= 0) {
      until(() => d().invincible <= 0 && d().echoTime > 1.25);
      const side = d().echo;
      tap(side ? 151 : 531, 630);
      check(c.lives === 2 && d().echo === side, "wrong passage");
      tap(side ? 531 : 151, 630);
      check(d().echo === -1, "passage recovery");
    } else tap(360, 405);
    until(() => c.lives < 3);
    check(!c.wrong && !c.progress, "hazard graded");
    snap("collapse");
    return { shots, lives: c.lives, wrong: c.wrong };
  }
  let lifeBeforeMistake = 0;
  let miss = false,
    vault = false,
    rope = false,
    swaps = 0;
  const words = [],
    kinds = new Set();
  for (let f = 0; f < 10000; f++) {
    const a = d();
    if (c.over) break;
    if (a.exit > 0) {
      if (!words[a.stage]) words[a.stage] = a.word;
      check(c.progress === a.stage + 1 && c.correct === c.progress, "credit");
      if (a.boss) {
        snap("win");
        break;
      }
      const hard = mode === "vault" && a.vaultOpen && !vault;
      if (a.exit < 2.4) tap(hard ? 550 : 260, 684);
    } else if (a.wait <= 0 && a.rest <= 0 && a.launch <= 0) {
      check(c.progress === a.stage, "premature credit");
      if (a.vault) vault = true;
      for (const k of [
        "boss",
        "shaft",
        "water",
        "night",
        "bridge",
        "statues",
        "ice",
        "vault",
      ])
        if (a[k]) {
          kinds.add(k);
          snap(k);
        }
      if (a.echo >= 0) tap(a.echo ? 535 : 150, 630);
      else if (a.cargo >= 0) {
        if (!a.home) {
          if (mode === "vault" && !rope && a.stage > 0 && !a.boss) {
            tap(610, 428);
            rope = d().launch > 0;
          } else tap(360, 407);
        }
      } else if (a.target < 0) {
        const bad =
          (mode === "risk" && !miss && a.stage === 0) ||
          (mode === "heal" && !miss && a.boss && a.filled > a.start);
        const ch = a.word[a.filled];
        if (a.mistakes && !miss) {
          check(
            c.wrong === 1 && c.lives === lifeBeforeMistake - 1 && a.mimic >= 0,
            "reject",
          );
          if (mode === "heal") check(a.filled === a.start, "healing");
          miss = true;
          snap("reject");
          tap(96, 438);
          check(d().mimic < 0, "trash");
        } else if (
          a.relay &&
          Number(!"aeiouáéíóúü".includes(ch)) !== a.active
        ) {
          tap(99, 225);
          swaps++;
        } else {
          const i = a.tiles.findIndex(
              (t) => !t.used && (bad ? t.ch !== ch : t.ch === ch),
            ),
            t = a.tiles[i];
          check(!!t, "missing tile");
          if (bad) lifeBeforeMistake = c.lives;
          // Evade the aimed column while waiting for a hot platform.
          if (
            a.boss &&
            a.breathe > 1.65 &&
            Math.abs(a.aim - a.p.x) < 72 &&
            Math.abs(t.x - a.aim) < 72
          ) {
            tap(a.aim > 360 ? 95 : 625, 835);
            tick(12);
            continue;
          }
          if (!(
            t.spawn > 0 ||
            t.drop > 0 ||
            t.slide > 0 ||
            (!a.statues &&
              i === a.trapIndex &&
              a.hazard > 1.7 &&
              a.hazard < 3.55 &&
              a.boost <= 0)
          ))
            tap(t.x, t.y - (a.statues ? 22 : 39));
        }
      }
    }
    tick(6);
  }
  check(c.progress === c.goal && d().exit > 0 && d().boss, "completion");
  check(c.wrong === Number(miss), "wrong count");
  if (mode === "risk" || mode === "heal")
    check(miss, "failed to exercise error");
  if (mode === "duo") check(swaps > 0, "no swaps");
  if (mode === "dayReplay") check(d().best && d().blue, "reward");
  if (mode === "vault") check(vault && rope, "vault/rope");
  const result = {
    shots,
    words,
    swaps,
    rooms: [...kinds],
    time: d().time,
    ghost: d().ghost,
    blue: d().blue,
    wrong: c.wrong,
    progress: c.progress,
    goal: c.goal,
  };
  until(() => s.encounter(), 960);
  check(s.encounter(), "guardian transition");
  return result;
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
        process.env.MODES ||
        "clean,risk,duo,vault,day,dayReplay,heal,small,hazard,keys"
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
