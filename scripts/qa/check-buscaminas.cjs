// Touch inputs on an isolated page. No scene.solve or session writes during play.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, longTheme }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("buscaminas", undefined, undefined, level);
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
    if ((!mode.startsWith("relay") && ![1, 6, 10].includes(level)) || shots[id])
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

  let missLives,
    totalChords = 0;
  tick(9);
  snap("start");
  const point = (i) => [95 + (i % 6) * 106, 343 + Math.floor(i / 6) * 94];
  function pick(i) {
    tap(...point(i));
    tick(1);
  }
  function flag(i) {
    fire("down", ...point(i));
    tick(33);
    check(
      d().hold === -1 && d().visible[i] === 2,
      "hold failed before release " + i + " speed " + c.speed,
    );
    fire("up", ...point(i));
    tick(1);
  }
  if (mode === "route" || mode === "route-long") {
    for (let board = 0; board < 4; board++) {
      check(d().board === board, "board number");
      if (board === 3) snap("daily-start");
      pick(d().first);
      for (let move = 0; move < 80 && !d().clear; move++) {
        const a = d();
        check(!a.retry, "unexpected reset");
        if (a.due) {
          if (!a.report) {
            tick(15);
            continue;
          }
          pick(a.markers[a.report.options.indexOf(a.report.target)]);
          continue;
        }
        let moved = false;
        for (let i = 0; i < 36 && !moved; i++)
          if (a.visible[i] === 1) {
            const hidden = [];
            let remaining = a.clue[i];
            for (let j = 0; j < 36; j++)
              if (
                Math.abs((i % 6) - (j % 6)) <= 1 &&
                Math.abs(Math.floor(i / 6) - Math.floor(j / 6)) <= 1
              ) {
                if (a.visible[j] === 2) remaining--;
                if (!a.visible[j]) hidden.push(j);
              }
            if (!hidden.length) continue;
            if (remaining === hidden.length) {
              flag(hidden[0]);
              moved = true;
            } else if (remaining === 0) {
              if (a.clue[i]) {
                pick(i);
                totalChords++;
              } else pick(hidden[0]);
              moved = true;
            }
          }
        check(moved, "no deduction");
      }
      check(d().clear && c.lives === 3 && !c.wrong, "clear");
      if (board === 2 && mode === "route-long") {
        const originalPool = c.pool.bind(c);
        // Constrain just the daily selection. Other radio rounds use the usual pool.
        c.pool = () => {
          c.pool = originalPool;
          return [longTheme];
        };
      }
      if (board !== 3) until(() => d().board > board, 360);
    }
    until(() => d().clear < 1.6, 360);
    snap("daily-end");
    const spelling = d()
      .theme.normalize("NFC")
      .toUpperCase()
      .match(/\p{L}/gu)
      .join("");
    check(
      d()
        .mineSpelling.map(({ letter }) => letter)
        .join("") === spelling,
      "complete mine spelling",
    );
    if (mode === "route-long")
      check(
        d().theme === longTheme.es && spelling.length >= 16,
        "long restricted vocabulary",
      );
    check(
      c.progress === c.goal && heard.at(-1) === d().theme,
      "theme and progress",
    );
  } else if (mode.startsWith("relay")) {
    const start = d().first;
    pick(start);
    check(d().clue[start] === 0 && d().visible[start] === 1, "safe start");
    until(() => !!d().report, 240);
    const a = d();
    let earned = 0;
    const popup = c.fx.popup.bind(c.fx);
    c.fx.popup = (...args) => {
      if (
        /^(Reloj|Eco|Paga|Lámpara|Escudo|Sonda|Tregua|Barrido|Reserva|Sello)/u.test(
          args[2],
        )
      )
        earned++;
      popup(...args);
    };
    check(a.visible[a.relay] === 1, "relay is reachable from the opening");
    pick(a.relay);
    check(
      !c.progress && d().armed && !d().favorPaid && !earned,
      "relay only arms",
    );
    snap("armed");
    if (mode === "relay-retry") {
      pick(a.markers.find((i) => i !== a.target));
      check(
        c.wrong === 1 && c.lives === 2 && !c.progress && d().armed && !earned,
        "wrong word keeps the relay",
      );
      snap("retry");
    }
    pick(a.target);
    check(
      c.progress === 1 && d().favorPaid && !d().armed && earned === 1,
      "correct word pays once",
    );
    snap("earned");
    if (d().ward) {
      const b = d();
      const hazard = b.clue.findIndex(
        (v, i) => v < 0 && !b.visible[i] && i !== b.chest && i !== b.smoke,
      );
      const lives = c.lives;
      pick(hazard);
      check(
        c.lives === lives && !d().ward && d().visible[hazard] === 2,
        "shield absorbs one real mine",
      );
      snap("ward");
    }
    if (d().freeze > 0) {
      const left = d().left;
      tick(60);
      check(d().left === left && d().freeze > 0, "clock stays frozen");
    }
    pick(a.relay);
    check(
      !d().armed && earned === 1 && c.progress === 1,
      "used relay cannot pay again",
    );
  } else if (mode === "idle") {
    tick(1200);
    check(!d().started && c.lives === 3, "idle");
  } else {
    pick(14);
    until(() => !!d().report, 240);
    const a = d();
    snap("signal");
    check(a.clue[14] === 0 && a.visible[14] === 1, "start");
    if (mode === "treasure") {
      flag(a.chest);
      check(d().visible[a.chest] === 2, "flag");
      const prev = d().left;
      pick(a.chest);
      check(d().dug === a.chest && d().left > prev + 14, "treasure");
    } else if (mode === "smoke") {
      pick(a.smoke);
      check(d().mist > 4 && !d().retry && c.lives === 3, "smoke");
      snap("smoke");
      tick(570);
      check(d().mist <= 0, "clear smoke");
    } else {
      if (mode === "retry") {
        pick(a.markers.find((i) => i !== a.target));
        check(
          c.wrong === 1 &&
            c.lives === 2 &&
            c.progress === 0 &&
            d().report.target.es === a.report.target.es,
          "one miss",
        );
        missLives = c.lives;
        snap("miss");
      }
      const prev = d().left;
      pick(a.target);
      check(c.progress === 1 && d().left > prev + 17, "beacon");
    }
  }
  tick(9);
  snap("result");

  return {
    shots,
    missLives,
    totalChords,
    goal: c.goal,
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
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "idle,treasure,smoke,beacon,retry,route,route-long"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            longTheme:
              level % 2
                ? {
                    id: "electrodomestico",
                    es: "electrodoméstico",
                    en: "household appliance",
                    emoji: "",
                  }
                : {
                    id: "la_responsabilidad",
                    es: "la responsabilidad",
                    en: "the responsibility",
                    emoji: "",
                  },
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
