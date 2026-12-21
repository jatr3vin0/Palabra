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
  q.play("hamburguesa", undefined, undefined, level);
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
    if ((mode !== "pantry" && ![1, 6, 10].includes(level)) || shots[id]) return;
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
  if (mode === "pantry" || mode === "gap") {
    const read = d();
    const controls = [65, 195, 325, 455];
    const next = (p, dir) => {
      const col = p % 13,
        row = Math.floor(p / 13);
      if (dir === 0) return col && read.gaps[row] !== col - 1 ? p - 1 : -1;
      if (dir === 3) return col < 12 && read.gaps[row] !== col ? p + 1 : -1;
      if (dir === 1) return read.ladders[row - 1]?.includes(col) ? p - 13 : -1;
      return read.ladders[row]?.includes(col) ? p + 13 : -1;
    };
    function visit(goal) {
      for (let i = 0; d().player.at !== goal && i < 85; i++) {
        const start = d().player.at;
        const path = new Map([[start, -1]]);
        const nodes = [start];
        for (let j = 0; j < nodes.length && !path.has(goal); j++)
          for (let dir = 0; dir < 4; dir++) {
            const p = next(nodes[j], dir);
            if (p < 0 || path.has(p)) continue;
            path.set(p, j ? path.get(nodes[j]) : dir);
            nodes.push(p);
          }
        const dir = path.get(goal);
        check(dir >= 0, "connected route");
        if (
          d().foes.some((foe) => {
            const delta = Math.abs((foe.at % 13) - (start % 13));
            return (
              Math.floor(foe.at / 13) === Math.floor(start / 13) &&
              delta < 3 &&
              foe.stun <= 0
            );
          })
        )
          tap(628, 930);
        tap(controls[dir], 930);
        tick(3);
        until(() => !d().player.phase, 50);
        check(!d().retry && !c.over, "approach is playable");
      }
      check(d().player.at === goal, "reach tile");
    }
    if (mode === "gap") {
      const row = read.gaps.findIndex((col) => col >= 0);
      const edge = 13 * row + read.gaps[row];
      visit(edge);
      tap(455, 930);
      tick(4);
      check(
        d().player.at === edge && !d().player.phase,
        "walkway gap blocks horizontal movement",
      );
      visit(edge + 1);
      check(!c.over && c.wrong === 0, "ladder detour reaches the other side");
      return { shots, progress: c.progress, lives: c.lives };
    }
    let rewardCount = 0;
    const popup = c.fx.popup.bind(c.fx);
    c.fx.popup = (...args) => {
      if (args[1] === 825) rewardCount++;
      popup(...args);
    };
    const [row, col] = read.pantry;
    const pantry = row * 13 + col;
    visit(pantry);
    check(d().stocked && !d().favorPaid && rewardCount === 0, "stock only");
    snap("stocked");
    for (let i = 0; i < 10 && !d().favorPaid; i++) {
      until(() => !!d().call, 230);
      const state = d();
      const col = 2 + 4 * state.requested;
      const layer = state.layers.find(
        (layer) =>
          layer.stack === state.requested && layer.row < 5 && !layer.fall,
      );
      if (!layer) {
        tick(50);
        continue;
      }
      const left = layer.row * 13 + col - 1;
      visit(left);
      if (layer.fall || d().favorPaid) continue;
      visit(left + 1);
      visit(left + 2);
    }
    check(
      d().favorPaid &&
        !d().stocked &&
        rewardCount === 1 &&
        c.progress > 0 &&
        c.wrong === 0,
      "named order claims the venue perk",
    );
    snap("earned");
  } else if (mode === "pepper") {
    tap(628, 930);
    check(d().pepper === 2 && d().burst > 0, "pepper");
  } else if (mode === "left") {
    tap(65, 930);
    tick(24);
    check(d().player.at === 0, "edge");
  } else {
    fire("down", 453, 935);
    if (mode === "right") {
      tick(6);
      check(d().player.at === 1, "walk");
    } else if (mode === "teeter") {
      until(() => d().layers[0].mask === 1, 90);
      check(!d().layers[0].fall, "partial");
    } else {
      until(() => d().layers[0].warning > 0, 120);
      snap("warning");
      check(d().layers[0].fall > 0, "fall");
    }
    fire("up", 453, 935);
  }
  snap("result");
  return {
    order: d().earned,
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
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "pepper,right,left,teeter,release"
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
