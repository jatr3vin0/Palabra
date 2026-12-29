// Controlled 60 Hz controller input, using the project's in-page diagnostic
// surface. Board geometry comes from the current scene. No solver or auto-hit.
// Debug coordinates replace vision. Language determines intention only.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const dest = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
function trial({ id, level, skill, knows, seed, lag, explicit }) {
  const q = __quest;
  q.closeAll();
  q.fresh(0);
  const names = ["derecha", "izquierda", "salta", "abre", "casa", "pan", "rojo", "la manzana"];
  const pool = names.map((es) => q.words.find((w) => w.es === es));
  if (pool.some((w) => !w?.emoji)) throw Error("bad pool");
  for (const w of pool) {
    q.study(w.id);
    q.study(w.id);
  }
  const before = q.save().coins;
  const generator = (n) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const random = generator(seed + 4567),
    react = generator(seed + 6333);
  Math.random = generator(seed);
  const pack = q.backpack(pool, 8);
  // One clean earlier picture check per item. Same initial history in all cells.
  // This isolates the effect of one play on the same words. No retry or hints.
  q.launch(id, pool, undefined, level, true, true, pack);
  const c = q.session(),
    s = c.scene,
    dt = 1 / 60;
  for (const w of pool) pack.practice(w, true, 5);
  const hurt = c.hurt.bind(c),
    answer = c.answer.bind(c);
  let untouched = 0,
    untouchedWrong = 0,
    steered = false;
  let hurts = 0,
    events = [],
    firstLabel = "",
    firstIntent = "",
    late = 0,
    slides = 0;
  c.hurt = (...x) => {
    hurts++;
    return hurt(...x);
  };
  c.answer = (ok, x, y, w, ...more) => {
    if (id === "carrera" && !steered) {
      untouched++;
      untouchedWrong += +!ok;
    }
    if (!c.correcting && !c.over) events.push([+c.t.toFixed(2), (w || c.cur)?.es, +ok]);
    return answer(ok, x, y, w, ...more);
  };
  // Weak Spanish chooses a random visible position, without receiving a target,
  // and can copy an explicitly corrected order in the market.
  const blind = (n) => Math.floor(random() * n);
  let board,
    choice,
    at = 0,
    press = -1,
    order = -1,
    previous = -1,
    revealed = false,
    paid = -1;
  let cues=0, tapped=0;
  let frames = 0,
    correctFrames = 0,
    driving = 0;
  const draw = () => {
    const g = q.engine.g;
    g.resetTransform();
    s.draw(g);
  };
  const pictures = new Map(),
    item = c.item;
  c.item = function (g, w, mode, x, y, ...args) {
    pictures.set(w, { x, y });
    return item.call(c, g, w, mode, x, y, ...args);
  };
  draw();
  for (; frames < 60 * (id === "bandejas" ? 400 : 260) && !c.over; frames++) {
    if (c.correcting) {
      c.advanceCorrection(dt);
      correctFrames++;
      continue;
    }
    const state = s.dbg(),
      next = c.boards.get(c.cur);
    if (board !== next) {
      board = next;
      at = c.t;
      press = -1;
      steered = false;
      driving = 0;
      previous = -1;
      revealed = false;
      if (!firstLabel) firstLabel = c.cur.es;
      // The target can be inferred by someone who understands the spoken cue
      // and recognizes all the visible pictures. Never expose it to blind().
      if (id !== "bandejas") {
        const shown = id === "carrera" ? state.fuelLanes : board.options;
        choice = knows ? shown.findIndex((w) => w.es === c.cur.es) : blind(3);
        if (!firstIntent) firstIntent = shown[choice].es;
      }
      if (frames) draw();
    }
    if (id === "flipper") {
      if (skill === "tap" || (skill === "cue" && (state.tapCue || cues))) {
        // A flip by hand takes the tapped picture back (the player changed the plan). The game then shows the tapping finger
        // again, and the player taps again. Without this line one seed in a few runs went on flipping too late for ever (29 Dec 2026: first the player "cue", then "tap").
        if (driving && state.tapCue && c.t - tapped >= 2.5) driving = 0;
        if (!driving && c.t - at >= lag) {
          tapped = c.t;
          draw();
          cues++;
          const pt = pictures.get(board.options[choice]);
          if (!pt) throw Error("missing picture");
          s.down(pt);
          s.up?.(pt);
          driving = 1;
        }
      } else if (state.ready) s.act();
      if (state.mode === "roll" && !state.burn) {
        // The highlighted tunnel physically under the ring. Shift moves the pictures.
        if (press < 0 && state.lock === (choice + state.shift) % 3 && state.clear)
          press = c.t + lag + (skill === "jitter" ? 0.6 * react() - 0.3 : 0);
        if (press >= 0 && c.t >= press) {
          if (state.lock !== (choice + state.shift) % 3) late++;
          s.dir(state.side ? "right" : "left");
          press = -1;
        }
      } else press = -1;
    } else if (id === "carrera") {
      if (state.gap <= 0 && !state.finish) {
        // A neutral touch outside any pictured answer begins the race.
        if (!driving) {
          s.down({ x: 360, y: 970 });
          s.up?.({ x: 360, y: 970 });
          driving = 1;
        }
        if (c.t - at >= lag) {
          steered = true;
          let lane = choice;
          if (skill === "fast" && state.barY < 776 && state.y < 667) {
            if (lane === state.block || lane === state.second)
              lane = [0, 1, 2].find((i) => i !== state.block && i !== state.second) ?? lane;
          }
          if (lane !== state.aim) s.dir(lane > state.aim ? "right" : "left");
          else if (explicit && !state.steered) s.dir("down");
        }
      }
    } else if (id === "bandejas") {
      if (state.arm <= 0 && state.active >= 0) {
        if (previous !== state.active || paid !== events.length) {
          revealed = paid >= 0 && previous === state.active && events.at(-1)?.[2] === 0;
          // A corrected order is highlighted; otherwise a blind player chooses
          // a shelf position. The customer is visible to both controllers.
          previous = state.active;
          paid = events.length;
          at = c.t;
          order = knows || revealed ? state.order[state.active] : blind(state.order.length);
          if (!firstIntent) firstIntent = "shelf " + order;
        }
        if (c.t - at >= lag) {
          const goal = skill === "slip" && random() < 0.25 ? (order + 1) % state.order.length : order;
          slides += +(goal !== order);
          while (s.dbg().cursor !== goal) s.dir("right");
          s.act();
          s.act();
          at = c.t;
        }
      }
    }
    c.tick(dt);
    s.update(dt);
    c.fx.update(dt);
  }
  const over = c.over,
    win = over && c.endWin;
  if (over) c.tick(2);
  return {
    id,
    level,
    skill,
    knows: +knows,
    seed,
    lag,
    win: +win,
    over: +over,
    correct: c.correct,
    wrong: c.wrong,
    hurts,
    untouched,
    untouchedWrong,
    cues,
    correctionSeconds: +(correctFrames/60).toFixed(2),
    uniqueTargets: new Set(events.map(e=>e[1])).size,
    longestPlay: Math.max(...events.map((e,i)=>e[0]-(events[i-1]?.[0]||0)),0),
    recovery:events.filter((e,i)=>i>0&&e[2]&&!events[i-1][2]).length,
    late,
    slides,
    sec: +(c.t - (over ? 2 : 0)).toFixed(1),
    coins: q.save().coins - before,
    score: c.score,
    lostBox: pool.filter((w) => q.card(w.id).box === 0).length,
    errors: pool.reduce((n, w) => n + q.card(w.id).wrong, 0),
    firstLabel,
    firstIntent,
    example: seed === 101 ? events.slice(0, 3) : undefined,
  };
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined) });
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, isMobile: true, hasTouch: true });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
    await p.waitForFunction(() => window.__quest?.engine);
    await p.waitForTimeout(1100);
    const rows = [];
    const N = +(process.argv[2] || 6);
    const follow = process.argv.includes("--jitter"), explicit = process.argv.includes("--explicit");
    for (const [id, levels, speeds] of explicit ? [
        ["flipper", [1,6,10], {cue:1.1,tap:1.1}],
        ["carrera", [1,6,10], {fast:.45,steady:1.5,late:6.4}],
        ["bandejas",[10],{fast:1,slip:1}]] : follow
      ? [["flipper", [1, 6], { jitter: 1.1 }]]
      : [
          ["flipper", [1, 6], { fast: 0.08, medium: 0.55, slow: 1.1, tap: 1.1, late: 1.48 }],
          ["carrera", [1, 6], { fast: 0.45, slow: 4.4, steady: 1.5, late: 6.4 }],
          ["bandejas", [1, 6], { fast: 1, slow: 18, slip: 1 }],
        ]) {
      for (const level of levels)
        for (const knows of [true, false])
          for (const [skill, lag] of Object.entries(speeds)) {
            if (process.env.CELLS && !new RegExp(process.env.CELLS).test([id,level,+knows,skill].join("/"))) continue;
            if (!knows && follow) continue;
            if (!knows && ["late", "tap"].includes(skill)) continue;
            if (
              !knows &&
              (skill === "steady" || skill === "medium" || (id === "bandejas" && skill === "slow"))
            )
              continue;
            for (let i = 0; i < N; i++)
              rows.push(await p.evaluate(trial, { id, level, knows, skill, lag, explicit, seed: +(process.env.SEED||101) + i * 31 }));
            console.log(
              id,
              level,
              +knows,
              skill,
              rows
                .slice(-N)
                .map((r) => [r.correct, r.wrong, r.hurts, r.win, r.over].join("/"))
                .join(" "),
            );
          }
    }
    if (N > 1) fs.writeFileSync(dest + (process.env.RECEIPT || (explicit ? "explicit.json" : follow ? "jitter.json" : "motor.json")), JSON.stringify(rows) + "\n");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
