// JOBS=1 LEVELS=1-10 VIEW=pl node scripts/qa/finger-check.cjs [game ...]
// Redirect stdout to JSONL. Use finger-results.cjs to check matrix completeness.
// Run in WebKit on the production frame loop. No solve(), direct scene input,
// position writes, virtual time or suppressed loading/voice. Each row records
// one real-time interaction sample. This does not test full level wins.
const { letters, playLetters } = require("./touch-letters.cjs");
const { webkit } = require("playwright");
const { watchLabels, observe } = require("./touch-observe.cjs");
const { roster } = require("./game-contract.cjs");
const fs = require("node:fs");
const url = process.env.QUEST_URL || "http://127.0.0.1:8169/";
const shots = process.env.SHOTS;
// A case list allows a long run to resume after a browser process exits.
// It never turns a missing row into a pass.
const cases = process.env.CASES && JSON.parse(fs.readFileSync(process.env.CASES, "utf8"));
const ids = process.argv.length > 2 ? process.argv.slice(2) : roster;
const levels = (process.env.LEVELS || "1-10").split(",").flatMap((range) => {
  const [lo, hi = lo] = range.split("-").map(Number);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
});
function measure() {
  const c = __quest.session(),
    e = __quest.engine;
  const times = [],
    touches = [];
  const started = performance.now();
  let last = 0,
    start = 0,
    worst = 0,
    native = 0;
  const w = W;
  function sample(t) {
    if (w !== window.W || c !== e.session) return;
    if (!e.gate && c.t > 0) {
      if (!start) start = t;
      if (last) times.push(t - last);
      last = t;
      if (w.inputAt) {
        worst = Math.max(worst, performance.now() - w.inputAt);
        w.inputAt = 0;
      }
    }
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
  const listen = (ev) => {
    if (!w.inputAt) w.inputAt = performance.now();
    if (ev.isTrusted && ev.type === "pointerdown") native++;
    touches.push(ev.type);
  };
  const types = ["pointerdown", "pointermove", "pointercancel", "pointerup"];
  for (const t of types) addEventListener(t, listen, true);
  w.needsTap = () => !native;
  w.metrics = () => {
    for (const t of types) removeEventListener(t, listen, true);
    const dt = times.slice().sort((a, b) => a - b);
    const quantile = (q) => Math.round(dt[Math.floor((dt.length - 1) * q)] || 0);
    const result = {
      load: Math.round(start - started),
      seconds: +c.t.toFixed(2),
      answers: w.ans,
      progress: c.progress,
      lives: c.lives,
      frames: times.length,
      p50: quantile(0.5),
      p95: quantile(0.95),
      max: quantile(1),
      stalls: times.filter((t) => t > 100).length,
      latency: Math.round(worst),
      travel: w.travel,
      native,
      downs: touches.filter((x) => x === "pointerdown").length,
      moves: touches.filter((x) => x === "pointermove").length,
      stuck: c.ptr.down || !!document.querySelector("#arcade-controls [data-held]"),
    };
    return result;
  };
  w.at = (x, y) => {
    const a = e.toL({ clientX: 0, clientY: 0 }),
      b = e.toL({ clientX: 1, clientY: 1 });
    return [(x - a.x) / (b.x - a.x), (y - a.y) / (b.y - a.y)];
  };
}
async function gesture({ from, to, back = false, cancel = false, steer }) {
  const e = __quest.engine;
  const hit = document.elementFromPoint(...from);
  if (hit !== e.canvas)
    throw Error("Covered contact " + JSON.stringify([from, hit?.tagName, hit?.parentElement?.id]));
  const send = (kind, x, y) => {
    hit.dispatchEvent(
      new PointerEvent("pointer" + kind, {
        pointerType: "touch",
        pointerId: 73,
        clientX: x,
        clientY: y,
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        buttons: /up|cancel/.test(kind) ? 0 : 1,
      }),
    );
  };
  send("down", ...from);
  if (!e.ptr.down) throw Error("Finger missed the canvas");
  const frames = back ? [0.25, 0.5, 0.8, 1, 0.65, 0.4, 0] : [0.2, 0.4, 0.65, 0.86, 1];
  const path = steer ? Array.from({ length: 54 }, (_, i) => Math.sin((i * 2 * Math.PI) / 54)) : frames;
  const positions = [];
  for (const part of path) {
    await new Promise(requestAnimationFrame);
    if (steer) {
      const s = __quest.session().scene.dbg();
      const val =
        steer === "meteoros"
          ? s.desired
          : steer === "tunel"
            ? s.lane
            : (s.tx ?? s.dest?.x ?? s.aim ?? s.ship?.x ?? s.x);
      positions.push(val);
    }
    send("move", from[0] + part * (to[0] - from[0]), from[1] + part * (to[1] - from[1]));
  }
  send(cancel ? "cancel" : "up", ...(back ? from : to));
  if (e.ptr.down) throw Error("Stuck contact");
  if (steer) {
    W.travel = +(Math.max(...positions) - Math.min(...positions)).toFixed(2);
    const min = steer === "meteoros" ? 0.12 : steer === "tunel" ? 1 : 48;
    if (!(W.travel >= min)) throw Error("Steering failed: " + W.travel);
    if (W.ans.length) throw Error("Steering selected a word");
  }
}
async function sample(p, spec) {
  const { id, level, view } = spec;
  const wait = (fn, arg, timeout = 12000) => p.waitForFunction(fn, arg, { timeout });
  const at = (x, y) => p.evaluate(([x, y]) => W.at(x, y), [x, y]);
  const tap = async (pt) => p.touchscreen.tap(...pt);
  const drag = (from, to, back = false, cancel = false) =>
    p.evaluate(gesture, { from, to, back, cancel });
  const now = () => p.evaluate(() => W.ans.length);
  const ready = async () => {
    const h = await wait((id) => {
      const n = __quest.session().scene.dbg?.();
      if (id === "simon" && (!W.sequence?.length || n?.phase !== "echo")) return;
      if (id === "bandejas" && n.arm > 0) return;
      const a = W.pos[W.sequence?.length ? W.sequence[W.index] : W.t];
      return a && performance.now() - a.at < 300 && [a.x, a.y];
    }, id);
    return h.jsonValue();
  };
  await p.evaluate(observe, { ...spec, gender: "boy" });
  await p.evaluate(measure);
  await wait(() => !__quest.engine.gate && __quest.session().t > 0.1, null, 35000);
  const btn = (d) => p.locator('#arcade-controls [data-dir="' + d + '"]').tap({ timeout: 2200 });
  if (id !== "invasores" && (await p.locator("#arcade-controls[data-demo]").count()))
    await tap(await at(360, 610));
  if (id === "buscaminas") await tap(view === "p" ? [165, 267] : [340, 120]);
  if (id === "vuelo") await tap(await at(360, 672));
  if (id === "escalada") await btn("up");
  if (id === "defensor") await tap(view === "p" ? [82, 444] : [282, 279]);
  if (id === "aventura") await p.touchscreen.tap(...(await at(520, 600)));
  if (
    [
      "aviones",
      "capsulas",
      "escuadron",
      "modulo",
      "campanas",
      "tunel",
      "ciempies",
      "meteoros",
      "neon",
      "invasores",
      "zona",
    ].includes(id)
  ) {
    await p.waitForTimeout(290);
    await p.evaluate(gesture, {
      from: await at(335, 723),
      to: await at(518, 672),
      back: true,
      cancel: true,
      steer: id,
    });
    if (id === "invasores") {
      // The same contact dismissed the demo and crossed the first call.
      // Cancellation over a bay must not finish parking on its own.
      await p.waitForTimeout(1450);
      if (await now()) throw Error("Cancelled drag picked a shelter");
    }
    await tap(await ready());
  } else if (["bloques", "columnas", "pildoras", "gemas"].includes(id)) {
    await btn("up");
    if (await now()) throw Error("Rotate picked an answer");
    await tap(await ready());
    await wait(() => __quest.session().scene.dbg().charged);
    const piece = await p.evaluate(() => __quest.session().scene.dbg().pid);
    await drag(await at(360, 500), await at(505, 510));
    await wait((k) => __quest.session().scene.dbg().pid > k, piece);
  } else if (letters.includes(id)) {
    await wait((id) => (id === "deletrea" ? W.board : W.sentence), id);
    await p.waitForTimeout(480);
    let first = true;
    await playLetters(p, id, async (x, y) => {
      if (first) {
        first = false;
        await drag([x, y], [x + 8, y + 3], true);
      } else await tap([x, y]);
    });
  } else if (id === "parejas") {
    const pair = await p.evaluate(() => {
      const { cards, W: width, H, preview } = __quest.session().scene.dbg();
      if (!preview) throw Error("Missing preview");
      return cards
        .filter((c) => c.w.id === cards[0].w.id)
        .map((c) => W.at(c.x + width / 2, c.y + H / 2));
    });
    await tap(pair[0]);
    await p.waitForTimeout(220);
    await drag(pair[1], [pair[1][0] + 12, pair[1][1] + 6], true);
  } else if (id === "simon") {
    await tap(await ready());
    await wait(() => W.ans.length > 0);
    const a = await ready();
    await drag(a, [a[0] + 12, a[1]], true);
    await wait(() => W.ans.length > 1);
  } else {
    const a = await ready();
    if (id === "rayo" || id === "escalada") await drag(await at(360, 740), a);
    else if (id === "bandejas") {
      const j = await p.evaluate(() => __quest.session().scene.dbg().active);
      await drag(a, await at(120 + j * 240, 325));
    } else if (id === "burbujas") {
      await drag(a, await at(360, 430));
    } else if (id === "conecta") {
      await drag(a, [a[0] + 8, a[1] + 3], true);
      for (let i = 0; i < 10 && !(await now()); i++) {
        await p.waitForTimeout(180);
        if (!(await now())) await tap(await ready());
      }
    } else await drag(a, [a[0] + (a[0] > 200 ? -18 : 18), a[1] + 4], true);
  }
  if (id === "calle") {
    await wait(() => __quest.session().scene.dbg().berthed);
    const x = await p.evaluate(() => __quest.session().scene.dbg().p.x);
    await tap(await at(x, 428));
  }
  await wait(() => W.ans.length > 0, null, 13500);
  if (id === "burbujas") {
    await wait(() => {
      const s = __quest.session().scene.dbg();
      return s.phase === "aim" && s.charge && s.reload <= 0;
    });
    await tap(await at(390, 330));
    await wait(() => !__quest.session().scene.dbg().charge && W.index === 0);
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "piedras") {
    // Continue paddling through all three beats with one moving finger.
    await wait(() => __quest.session().scene.dbg().ride > 0);
    await p.evaluate(async () => {
      const e = __quest.engine,
        c = __quest.session(),
        scene = c.scene;
      const send = (kind, x) => {
        const [clientX, clientY] = W.at(x, 653);
        if (kind === "down" && document.elementFromPoint(clientX, clientY) !== e.canvas)
          throw Error("Covered raft");
        e.canvas.dispatchEvent(
          new PointerEvent("pointer" + kind, {
            pointerType: "touch",
            pointerId: 81,
            clientX,
            clientY,
            buttons: kind === "up" ? 0 : 1,
            bubbles: true,
          }),
        );
      };
      const lives = c.lives,
        deadline = performance.now() + 18000;
      let x = 360,
        beats = new Set();
      send("down", x);
      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        const s = scene.dbg();
        if (!s.ride || c.over) break;
        const target = 140 + 220 * s.pearl;
        x += Math.min(25, Math.max(-25, target - x));
        send("move", x);
        if (scene.dbg().lane === s.pearl) beats.add(Math.floor(s.ride));
      }
      send("up", x);
      if (beats.size !== 3 || c.lives < lives) throw Error("Raft missed steering beats " + [...beats]);
    });
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "selva") {
    // Run with one continuous contact. Flick up at the pit, then let go
    // when the next supply appears. Never press the arrow buttons here.
    await p.evaluate(async () => {
      const e = __quest.engine,
        scene = __quest.session().scene;
      let x = 315,
        y = 655;
      const send = (kind) => {
        const [clientX, clientY] = W.at(x, y);
        if (kind === "down" && document.elementFromPoint(clientX, clientY) !== e.canvas)
          throw Error("Covered run");
        e.canvas.dispatchEvent(
          new PointerEvent("pointer" + kind, {
            pointerType: "touch",
            pointerId: 81,
            clientX,
            clientY,
            buttons: kind === "up" ? 0 : 1,
            bubbles: true,
          }),
        );
      };
      const start = scene.dbg().hero.x,
        deadline = performance.now() + 11000;
      let jumped = false;
      send("down");
      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        const s = scene.dbg();
        if (s.signal) break;
        if (s.ground > 0 && s.pits.some((a) => a.x - s.hero.x < 48 && a.x >= s.hero.x)) {
          y -= 64;
          jumped = true;
        }
        x = Math.min(485, x + 7);
        send("move");
      }
      send("up");
      const s = scene.dbg();
      if (s.hero.x - start < 300 || !s.signal || !jumped) throw Error("Run or jump missed: " + s.hero.x);
    });
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "empuja") {
    // Follow the board's next-move hint with real taps. The hint itself
    // cannot move the player or open the next dock.
    for (let n = 0; n < 85; n++) {
      const d = await p.evaluate(() => {
        const scene = __quest.session().scene,
          s = scene.dbg();
        return s.dock ? "next" : s.clear ? null : scene.next();
      });
      if (d === "next") break;
      if (d === 6) await tap(await at(360, 779));
      else if (d != null) await btn(["left", "up", "down", "right"][d]);
      await p.waitForTimeout(182);
    }
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "pompas" || id === "nieve") {
    // First supply may complete the room's word quota. Pop the trapped
    // creatures or launch the rolled snow to open the next room.
    const deadline = Date.now() + 32000;
    while (Date.now() < deadline) {
      const aim = await p.evaluate(
        ({ id, view }) => {
          const s = __quest.session().scene.dbg(),
            wide = view === "l";
          if (s.signal || s.supply) return "next";
          const points =
            id === "pompas"
              ? [
                  ...s.bubbles.filter((b) => b.caught && !b.gone),
                  ...s.beasts.filter((a) => !a.gone && !a.trapped),
                ].map((a) =>
                  W.at(
                    a.x,
                    wide
                      ? 206 + 0.65 * a.y
                      : 206 - Math.min(93, Math.max(0, s.hero.y - 310) * 0.17) + 0.76 * a.y,
                  ),
                )
              : s.foes
                  .filter((a) => !a.gone)
                  .sort((a, b) => b.snow - a.snow)
                  .map((a) => W.at(a.x, (wide ? 119 : 65) + (wide ? 0.77 : 0.89) * (a.ice.y - 33)));
          return points.find((pt) => document.elementFromPoint(...pt) === __quest.engine.canvas);
        },
        { id, view },
      );
      if (aim === "next") break;
      if (aim) await tap(aim);
      await p.waitForTimeout(240);
    }
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "justa") {
    // The next gate requires actual hunting. Tap the gold-ringed rivals
    // while powered up and collect the eggs before they hatch.
    const deadline = Date.now() + 24500;
    while (Date.now() < deadline) {
      const aim = await p.evaluate(() => {
        const s = __quest.session().scene.dbg();
        if (s.target >= 0) return "next";
        const visible = (r) => document.elementFromPoint(...W.at(r.x, r.y)) === __quest.engine.canvas;
        const victim = s.rivals.find((r) => r.safe < 0.65 && visible(r));
        const egg = s.eggs.find(visible);
        const focus = (s.power > 0 && victim) || egg;
        if (focus) return W.at(focus.x, focus.y);
        if (victim && s.hero.y > victim.y - 86 && s.hero.vy > -100) return W.at(victim.x, 400);
        return null;
      });
      if (aim === "next") break;
      if (aim) await tap(aim);
      await p.waitForTimeout(180);
    }
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  if (id === "arcoiris") {
    // Ride the arc and climb to the next named shelf. Waiting for
    // another picture down at the waterline is not playing the level.
    const deadline = Date.now() + 22000;
    while (Date.now() < deadline) {
      const next = await p.evaluate(() => {
        const s = __quest.session().scene.dbg();
        if (s.cache) return "next";
        const ledge = s.land[s.stone + 1];
        if (s.stone < 0 || !ledge) return null;
        const target = W.at((ledge.left + ledge.right) / 2, 756 + s.camera - ledge.h);
        return document.elementFromPoint(...target) === __quest.engine.canvas ? target : null;
      });
      if (next === "next") break;
      if (next) await tap(next);
      await p.waitForTimeout(320);
    }
    await tap(await ready());
    await wait(() => W.ans.length > 1);
  }
  // After picking with a sliding finger, use a separate native tap too.
  if (id === "conecta" || (await p.evaluate(() => W.ans[0] && W.needsTap?.()))) {
    await wait((id) => {
      const c = __quest.session();
      // Conecta advances to another endpoint on the same board. Read
      // the currently displayed prompt even if its voice is queued.
      if (id === "conecta") {
        const card = W.cards.find((w) => w.es === c.displayed);
        if (!card) return;
        W.t = card.id;
      }
      return (
        (W.index === 0 || id === "bandejas" || id === "conecta") &&
        W.t &&
        W.pos[W.t] &&
        performance.now() - W.pos[W.t].at < 200 &&
        !c.correcting
      );
    }, id);
    await tap(await ready());
    if (id === "conecta") {
      // A tap advances to the next bend, not always the entire wire.
      // Require two completed routes even when the first itself took taps.
      for (let i = 0; i < 10 && (await now()) === 1; i++) {
        await p.waitForTimeout(200);
        if ((await now()) === 1) await tap(await ready());
      }
    }
    await wait(() => W.ans.length > 1, null, 13500);
  }
  await p.waitForTimeout(160);
}
async function worker(b, queue) {
  let p,
    errors = [];
  let previous;
  try {
    while (queue.length) {
      if (!b.isConnected()) throw Error("Browser stopped before all cases ran");
      let slot = queue.findIndex((a) => previous === a.id + a.view);
      const spec = queue.splice(Math.max(0, slot), 1)[0],
        { id, level, view } = spec;
      let data = {},
        fail;
      try {
        const tag = id + view;
        if (!p || previous !== tag) {
          if (p) await p.close();
          p = await b.newPage({
            viewport: view === "p" ? { width: 393, height: 668 } : { width: 741, height: 323 },
            deviceScaleFactor: 1,
            isMobile: true,
            hasTouch: true,
            serviceWorkers: "block",
          });
          if (process.env.NO_SKY) await p.route("**/hero/bg/*", (r) => r.abort());
          p.on("pageerror", (e) => errors.push(e.message));
          if (id === "ahorcado" || id === "frases") await p.addInitScript(watchLabels);
          await p.goto(url);
          await p.waitForFunction(() => window.__quest);
          previous = tag;
        }
        await sample(p, spec);
      } catch (e) {
        fail = e.message.split("\n")[0];
        previous = null;
      }
      try {
        data = await p.evaluate(() => window.W?.metrics?.() ?? {});
      } catch {}
      if (fail && p) {
        data.debug = await p
          .evaluate(() => {
            const c = __quest.session(),
              s = c?.scene?.dbg?.();
            return {
              index: W.index,
              phase: s?.phase,
              live: s?.live,
              request: s?.request,
              ready: s?.ready,
              called: !!W.t,
              painted: !!W.pos[W.t],
              displayed: W.cards?.findIndex((w) => w.es === c.displayed),
            };
          })
          .catch(() => null);
      }
      const pass = !!(
        !fail &&
        !errors.length &&
        data.answers?.length &&
        data.answers.every(Boolean) &&
        data.native > 0 &&
        data.moves >= 5 &&
        !data.stuck &&
        data.frames > 0
      );
      if (!pass) {
        process.exitCode = 1;
        previous = null;
      }
      if (shots && (!pass || [1, 5, 10].includes(level)))
        await p
          ?.screenshot({ path: shots + "/" + id + level + view + ".jpg", timeout: 4000 })
          .catch(() => {});
      console.log(JSON.stringify({ ...spec, pass, ...data, fail, errors }));
      errors = [];
    }
  } finally {
    await p?.close();
  }
}
(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const b = await require("./browser.cjs").launch();
  try {
    const queue =
      cases ||
      ids.flatMap((id) =>
        levels.flatMap((level) =>
          (process.env.VIEW || "pl").split("").map((view) => ({ id, level, view })),
        ),
      );
    await Promise.all(
      Array.from({ length: Math.min(Number(process.env.JOBS || 1), 4) }, () => worker(b, queue)),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
