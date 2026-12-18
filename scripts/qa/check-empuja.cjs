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
  q.play("empuja", undefined, undefined, level);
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

  tick(9);
  snap("start");
  const word = d().call.target.es;
  const key = (i) => {
    tap(60 + 120 * i, 924);
    tick(1);
  };
  if (mode === "delivery" || mode === "wrong") {
    // Walk the legal pushes discovered independently on this board.
    const banned = new Set();
    const go = (j) => {
      const { walls, gate, pads, wanted } = d();
      const decoy = j !== wanted;
      const wall = (x) => walls.includes(x) || x === gate;
      const star = pads[0];
      const q = [{ b: d().b, m: d().m, path: [] }],
        seen = new Set();
      for (let i = 0; i < q.length; i++) {
        const { b, m, path } = q[i];
        if (b[j] === star) {
          for (const k of path) {
            key(k);
            if (decoy ? c.wrong : c.progress) return;
            if (d().stuck) {
              const id = [...d().b, d().m].join("-");
              check(!banned.has(id), "loop");
              banned.add(id);
              key(5);
              return go(j);
            }
          }
          return false;
        }
        const id = [...b, m].join("-");
        if (seen.has(id) || banned.has(id)) continue;
        seen.add(id);
        const delta = [-1, -7, 7, 1];
        for (let k = 0; k < 4; k++) {
          const n = m + delta[k],
            u = b.indexOf(n),
            end = n + delta[k];

          if (
            wall(n) ||
            (u >= 0 &&
              (wall(end) || b.includes(end) || (u !== j && end === star)))
          )
            continue;
          const copy = b.slice();
          if (u >= 0) copy[u] = end;
          q.push({ b: copy, m: n, path: [...path, k] });
        }
      }
      return false;
    };
    if (mode === "wrong") {
      if (go(1 - d().wanted) === false) {
        check(
          banned.size > 0 &&
            !c.wrong &&
            !c.progress &&
            c.lives === 3 &&
            !d().history,
          "dead end before decoy",
        );
        check(d().call.target.es === word, "dead end changed order");
        calls.push("dead-end reset");
      } else {
        check(
          c.wrong === 1 && c.lives === 2 && !d().clear && !d().paid,
          "wrong",
        );
        snap("wrong");
        key(5);
        check(d().call.target.es === word, "retry");
      }
    }
    check(go(d().wanted) !== false, "delivery exists");
    check(c.progress === 1 && d().paid && d().open, "credit");
  } else {
    const initial = d().m;
    for (let i = 0; i < 4 && !d().history; i++) key(i);
    check(d().m !== initial && d().history === 1, "step");
    if (mode !== "move") {
      key(mode === "undo" ? 4 : 5);
      check(d().m === initial && !d().history, "restore");
    }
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
        process.env.MODES || "move,undo,reset,delivery,wrong"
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
