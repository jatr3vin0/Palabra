// Exercise the climb, transfers, pickups and escape without solve. Run against a fresh static build.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, thumb }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("barriles", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
  c.say = (t, ...args) => {
    heard.push(t);
    say(t, ...args);
  };
  const check = (b, msg) => {
    if (!b)
      throw Error(
        level +
          " " +
          mode +
          " " +
          msg +
          " " +
          JSON.stringify({ ...d(), lives: c.lives, over: c.over }),
      );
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
    if ((mode !== "run" && ![1, 6, 10].includes(level)) || shots[id]) return;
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

  const stick = document.querySelector("#pal-stick");
  const jumpBtn = document.querySelector("#pal-thumbs button");
  if (thumb) {
    check(stick && jumpBtn, "touch controls");
    stick.setPointerCapture = jumpBtn.setPointerCapture = () => {};
  }
  const key = (key, on) => {
    if (!thumb) {
      window.dispatchEvent(
        new KeyboardEvent(on ? "keydown" : "keyup", {
          key,
          bubbles: true,
          cancelable: true,
        }),
      );
      return;
    }
    const el = key === " " ? jumpBtn : stick;
    const x = Number(key === "ArrowRight") - Number(key === "ArrowLeft");
    const y = Number(key === "ArrowDown") - Number(key === "ArrowUp");
    const rect = el.getBoundingClientRect();
    el.dispatchEvent(
      new PointerEvent(on ? "pointerdown" : "pointerup", {
        clientX: rect.left + rect.width * (0.5 + 0.43 * x),
        clientY: rect.top + rect.height * (0.5 + 0.43 * y),
        pointerType: "touch",
        pointerId: el === stick ? 7 : 8,
        buttons: on ? 1 : 0,
        bubbles: true,
        cancelable: true,
      }),
    );
  };
  const press = (k) => {
    key(k, true);
    key(k, false);
  };
  tick(141);
  const move = (k, predicate) => {
    key(k, true);
    try {
      until(predicate, 240);
    } finally {
      key(k, false);
    }
  };
  function walk(x, evacuating = false) {
    const floor = d().L;
    let left = 320;
    while (
      Math.abs(d().x - x) > 16 &&
      left > 0 &&
      (!evacuating || (d().L === floor && !d().inter))
    ) {
      const dir = d().x > x ? "ArrowLeft" : "ArrowRight";
      const a = d(),
        before = a.x,
        sign = dir === "ArrowLeft" ? -1 : 1;
      check(!c.over, "life loss at " + x);
      const near = a.danger.some(([z, v, h]) => {
        const t = (z - a.x) / (315 * sign - v);
        return t > 0 && t < 0.24 && h < 40;
      });
      if (
        !a.height &&
        ((a.grace < 0.18 && near) ||
          (a.crack > 0 &&
            (a.crack - a.x) * sign > 0 &&
            (a.crack - a.x) * sign < 80))
      )
        press(" ");
      key(dir, true);
      tick(3);
      key(dir, false);
      left -= 3;
      if ((d().x - before) * (dir === "ArrowLeft" ? -1 : 1) < 1 && d().rung < 0)
        press(" ");
    }
    check(left > 0, "walk " + x);
  }
  function reach(L, x) {
    for (let j = 0; j < 6 && d().L !== L; j++) {
      const a = d(),
        up = a.L < L;
      if (a.stage % 2 && up && a.L > 0) {
        for (let j = 0; j < 2; j++)
          if (!d().bolts[(a.L - 1) * 2 + j]) {
            walk(j ? 535 : 185);
            until(() => !d().height);
            tick(1);
          }
      }
      const lift = up && a.L === 2 && a.stage >= 2 && !a.passed;
      const target = () =>
        lift ? d().liftsX[d().lift < 0.5 ? 0 : 1] : d().lad[up ? a.L : a.L - 1];
      const climb = up ? "ArrowUp" : "ArrowDown";
      for (let frame = 0; frame < 360 && d().L === a.L; frame += 3) {
        const now = d();
        const dx = target() - now.x;
        if (now.ride >= 0 || now.rung >= 0) {
          move(climb, () => d().L !== a.L);
          break;
        }
        // Retarget while the ladder swings, including during a landing.
        const dir =
          Math.abs(dx) > 23
            ? dx > 0
              ? "ArrowRight"
              : "ArrowLeft"
            : now.height > 14
              ? ""
              : climb;
        if (dir) key(dir, true);
        tick(3);
        if (dir) key(dir, false);
      }
      check(d().L !== a.L, "climb did not board the moving route");
      if (lift) check(d().passed, "transfer");
    }
    check(d().L === L, "floor");
    walk(x);
  }
  function word(right) {
    const a = d(),
      p = a.prizes.find((t) => (t[2] === a.target) === right);
    check(p, "word");
    reach(p[0], p[1]);
    tap(p[1], a.levels[p[0]] - 60);
    tick(2);
  }
  snap("start");
  let stages = 0,
    removed = 0,
    lifts = 0,
    drops = 0;
  if (mode === "tools") {
    tap(213, 303);
    press(" ");
    tick(6);
    check(d().tool === 1 && d().y > 900, "hammer");
    snap("hammer");
    tap(300, 303);
    tick(18);
    check(d().tool === 2 && d().y < 885, "boots");
    tick(60);
    snap("boots");
  } else if (mode === "ladder") {
    tap(83, 303);
    press(" ");
    tick(7);
    check(d().y > 900, "carry");
    walk(267);
    tap(83, 303);
    move("ArrowUp", () => d().L === 1);
    snap("placed");
  } else if (mode === "retry") {
    const original = d().target;
    word(false);
    check(
      c.wrong === 1 &&
        c.progress === 0 &&
        c.lives === 2 &&
        d().target === original,
      "penalty",
    );
    snap("retry");
    word(true);
    check(c.progress === 1 && c.wrong === 1, "recover");
  } else {
    for (let stage = 0; stage < 4; stage++) {
      until(() => d().stage === stage && d().prizes.length);
      snap("stage" + stage);
      while (c.progress < Math.ceil((c.goal * (stage + 1)) / 4)) {
        until(() => d().prizes.length);
        word(true);
        check(!c.over, "failed climbing");
      }
      if (stage % 2) {
        for (let L = 1; L <= 4; L++) {
          for (let j = 0; j < 2; j++) {
            const i = (L - 1) * 2 + j;
            if (!d().bolts[i]) {
              reach(L, j ? 535 : 185);
              until(() => !d().height);
              tick(2);
              check(d().bolts[i], "bolt");
            }
          }
        }
        removed += d().earned;
      }
      reach(4, 541);
      move("ArrowRight", () => d().inter > 0 || d().escape);
      if (stage >= 2 && d().passed) lifts++;
      if (stage === 3) {
        check(d().escape, "evacuate");
        snap("collapse");
        for (let L = 4; L > 0; L--) {
          walk(d().escapeX, true);
          if (d().L === L) press(" ");
          until(() => d().L === L - 1, 100);
          drops++;
        }
        if (!d().inter) {
          walk(d().escapeX, true);
          until(() => d().inter > 0, 80);
        }
      }
      check(d().inter > 0, "stage clear");
      snap("badges" + stage);
      stages++;
    }
    check(
      c.progress === c.goal &&
        lifts === 2 &&
        removed === 16 &&
        drops === 4 &&
        !c.wrong,
      "complete",
    );
  }
  return {
    shots,
    heard,
    stages,
    removed,
    lifts,
    drops,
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
      for (const mode of (process.env.MODES || "retry,tools,ladder,run").split(
        ",",
      )) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            thumb: !!process.env.THUMB,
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
