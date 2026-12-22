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
  const random = Math.random;
  if (mode.startsWith("mecha")) {
    let seed = 713 * 31 + level * 427 + "bombas".length;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  q.play("bombas", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    cueTimes = [],
    say = c.say.bind(c),
    round = c.round.bind(c),
    calls = [];
  c.round = (...args) => {
    const r = round(...args);
    calls.push(r.target.es);
    return r;
  };
  c.say = (t, ...args) => {
    heard.push(t);
    const active = s.realm().mecha;
    if (mode === "mechaAudio" && active && typeof args[2] === "function") {
      const played = args[0],
        started = args[2];
      const cue = { word: t, version: active.callVersion, start: -1, end: -1 };
      cueTimes.push(cue);
      args[2] = () => {
        cue.start = performance.now();
        started();
      };
      args[0] = () => {
        cue.end = performance.now();
        played();
      };
    }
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
          JSON.stringify(s.realm().mecha ?? d()),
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
    if ((!mode.startsWith("tool") && ![1, 6, 10].includes(level)) || shots[id])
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

  tick(9);
  snap("start");
  if (mode.startsWith("mecha")) {
    const arena = () => s.realm().mecha;
    for (let frame = 0; frame < 18500 && !c.over && !arena(); frame += 8) {
      const input = s.solve();
      if (input) tap(input.x, input.y);
      tick(8);
    }
    Math.random = random;
    check(
      arena()?.phase === 0 && c.progress === c.goal && !c.wrong,
      "native escape enters the boss at " +
        c.progress +
        "/" +
        c.goal +
        " with " +
        c.lives +
        " hearts",
    );
    const credit = c.progress;
    const go = (tile, timeout = 620) => {
      tap(64 + (tile % 9) * 74, 298 + Math.floor(tile / 9) * 65);
      until(() => arena().pos === tile, timeout);
      tick(15);
    };
    const tool = async () => {
      if (mode === "mechaAudio") {
        for (let i = 0; i < 150; i++) {
          tick(3);
          const version = arena().callVersion;
          if (
            arena().refill <= 0 &&
            cueTimes.some(
              (cue) => cue.version === version && cue.end > cue.start,
            )
          )
            break;
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        const version = arena().callVersion;
        check(
          cueTimes.some(
            (cue) =>
              cue.version === version && cue.start >= 0 && cue.end > cue.start,
          ),
          "the current word recording completed",
        );
      }
      until(() => arena().refill <= 0 && arena().callWait === 0, 390);
      go(arena().cards[arena().word]);
      until(() => arena().charged, 180);
    };
    const spark = () => tap(634, 925);
    tick(128);
    snap("fuse-room");
    if (mode === "mechaWrong") {
      const before = { lives: c.lives, word: arena().words[arena().word] };
      const miss = (arena().word + 1) % 3;
      until(() => arena().callWait === 0, 390);
      go(arena().cards[miss]);
      check(
        c.lives === before.lives - 1 &&
          arena().bad === 1 &&
          arena().words[arena().word] === before.word &&
          !arena().charged &&
          c.progress === credit &&
          !c.wrong,
        "wrong tool takes one heart and keeps the word",
      );
      snap("decoy");
      await tool();
      check(
        arena().charged && c.progress === credit,
        "the real tool recovers the chamber",
      );
    } else if (mode === "mechaBlast") {
      go(58);
      const shield = arena().shield,
        lives = c.lives;
      spark();
      until(() => arena().shots > 0, 310);
      check(
        (arena().shield < shield || c.lives < lives) &&
          arena().phase === 0 &&
          arena().gates === 0 &&
          c.progress === credit &&
          !c.wrong,
        "own spark can hurt and an uncharged fuse does not open",
      );
      snap("blast-damage");
    } else {
      await tool();
      go(58);
      spark();
      go(68);
      until(() => arena().phase === 1, 300);
      check(arena().gates === 1, "a spark blast opens the armed fuse");
      tick(100);
      snap("twin-relays");
      await tool();
      go(52);
      spark();
      go(47);
      spark();
      tick(20);
      tap(385, 923);
      tick(6);
      spark();
      check(
        arena().thrown === 1 &&
          arena().sparks.some((s) => s.thrown && s.cell === 49),
        "throw crosses the nonwalkable post",
      );
      snap("throw");
      go(55);
      until(() => arena().phase === 2, 380);
      check(
        arena().chains > 0 && arena().gates === 2,
        "the linked blasts opened both relays",
      );
      tick(100);
      for (const [i, at, safe] of [
        [0, 47, 55],
        [1, 51, 61],
        [2, 40, 50],
      ]) {
        await tool();
        for (let attempt = 0; arena().hits <= i && attempt < 3; attempt++) {
          go(safe);
          until(() => {
            const room = arena();
            const timing = (room.time + 1.86 + i * 1.14) % 5.8;
            const lane = (cell) =>
              room.beamAxis ? Math.floor(cell / 9) : cell % 9;
            return (
              timing > 0.28 &&
              timing < 2.28 &&
              (!room.beamTime ||
                (lane(at) !== room.beamLine && lane(safe) !== room.beamLine))
            );
          }, 1000);
          go(at);
          if (arena().pos !== at) continue;
          spark();
          check(
            arena().sparks.some((s) => s.cell === at),
            "planted at the selected shutter approach",
          );
          go(safe);
          until(() => arena().sparks.every((s) => s.cell < 0), 350);
        }
        check(arena().hits === i + 1, "timed blast hit the selected shutter");
        snap("shutter-" + i);
      }
      check(
        arena().escapeStart >= 0 && !c.over,
        "boss collapse starts a real escape",
      );
      go(80);
      until(() => c.over, 200);
      check(
        c.endWin && c.progress === credit && !c.wrong,
        "walk through the exit to win",
      );
      snap("escaped");
    }
    if (mode === "mechaAudio")
      check(
        cueTimes.length === 5 &&
          cueTimes.every(
            (cue, i) =>
              cue.start >= 0 &&
              cue.end > cue.start &&
              (!i || cue.start >= cueTimes[i - 1].end),
          ),
        "five requested word recordings played in order without overlap",
      );
    return {
      ...arena(),
      sparksFired: arena().shots,
      shots,
      cueTimes,
      credit,
      progress: c.progress,
      lives: c.lives,
      won: c.endWin,
    };
  } else if (mode === "plant" || mode === "blast") {
    tap(635, 926);
    tick(3);
    check(d().seeds.length === 1, "plant");
    if (mode === "blast") {
      until(() => !d().seeds.length, 300);
      check(
        c.lives === 2 && !c.wrong && !c.progress,
        "a spark costs health without grading Spanish",
      );
      snap("blast");
    }
  } else if (mode.startsWith("tool")) {
    const controls = [70, 213, 355, 497];
    function walkTo(target, forbidden) {
      for (let n = 0; d().pos !== target && n < 60; n++) {
        const state = d();
        const q = [state.pos];
        const route = new Map([[state.pos, -1]]);
        for (let j = 0; j < q.length && !route.has(target); j++) {
          const p = q[j],
            col = p % 9;
          const neighbors = [
            col ? p - 1 : -1,
            p - 9,
            p + 9,
            col < 8 ? p + 1 : -1,
          ];
          for (let dir = 0; dir < 4; dir++) {
            const next = neighbors[dir];
            if (
              next < 0 ||
              next >= 81 ||
              state.wall[next] ||
              route.has(next) ||
              next === forbidden
            )
              continue;
            route.set(next, j ? route.get(p) : dir);
            q.push(next);
          }
        }
        check(route.has(target), "connected path to the tool");
        tap(controls[route.get(target)], 926);
        tick(3);
        until(() => !d().walk, 120);
      }
      check(d().pos === target, "arrive on tool tile");
    }
    const state = d();
    const i = state.call.options.indexOf(state.call.target);
    if (mode === "tool-retry") {
      walkTo(state.slots[1 - i], state.slots[i]);
      check(
        c.wrong === 1 && c.lives === 2 && !c.progress && !d().favor,
        "wrong pickup costs one life",
      );
      check(
        d().call.target.id === state.call.target.id,
        "same word after miss",
      );
      tick(45);
      check(c.lives === 2 && c.wrong === 1, "one debit while standing still");
      snap("retry");
    }
    walkTo(state.slots[i], state.slots[1 - i]);
    check(
      c.progress === 1 && d().kick && d().capacity >= 2 && d().favor,
      "correct tool grants favor",
    );
    snap("earned");
  } else {
    if (mode === "board") tap(196, 257);
    else tap(mode === "right" ? 502 : 356, 923);
    tick(8);
    check(d().pos === (mode === "down" ? 9 : 1), "walk");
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
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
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
      await p.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await p.waitForFunction(() => window.__quest, null, { timeout: 60000 });
      if (process.env.PLAY_URL) await p.tap("#play");
      else if (process.env.MODES?.includes("mechaAudio"))
        await p.tap("canvas", { force: true });
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "right,down,board,plant,tool"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          if (mode.startsWith("mecha") && level !== 10) continue;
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
