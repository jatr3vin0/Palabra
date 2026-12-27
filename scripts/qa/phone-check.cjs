/**
 * iPhone check for every game: finds the faults the owner hit by hand. Real time, phone-sized, touch, iOS audio rule.
 *   node scripts/qa/phone-check.cjs [ids…]      env: QUEST_URL, SHOTS (folder), JOBS (default 4), SECS (default 24), LEVELS (default 1; e.g. 1,5,10 or 1-10)
 * Prints one JSON line per game and level, then a summary; exits 1 if anything failed.
 * For each game: SOUND  every called word with a recorded clip is really heard under iOS rules;
 *                LATE   all answers are on screen, ≥34 px, within 1.5 s of the word being called;
 *                COVER  no answer sits under a button or outside the screen;
 *                TEXT   words that have a picture are not shown as writing on the first stations;
 *                END    no game control is left on the results screen;   ERROR  no page errors;
 *                ENGLISH no English instructions drawn on the board or on buttons (a word's own meaning is fine).
 * It cannot judge fun, looks or sound quality: also LOOK at the screenshots (-0 start, -1 question, -2 results).
 */
const { chromium, webkit, devices } = require("playwright");
const browser = process.env.BROWSER === "webkit" ? webkit : chromium;
const URL = process.env.QUEST_URL || "http://127.0.0.1:8123/",
  SHOTS = process.env.SHOTS,
  SECS = +(process.env.SECS || 24);
function iosAudio() {
  let g = false;
  for (const e of ["touchend", "pointerup", "click"])
    window.addEventListener(
      e,
      () => {
        g = true;
        setTimeout(() => (g = false), 0);
      },
      true,
    );
  const ok = new WeakSet(),
    play = HTMLMediaElement.prototype.play;
  window.PL = [];
  HTMLMediaElement.prototype.play = function () {
    if (g) ok.add(this);
    if (!ok.has(this)) return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    if (!this.src.startsWith("data:"))
      this.addEventListener("playing", () => PL.push(performance.now()), { once: true });
    return play.call(this);
  };
}
const EN =
  /\b(the|your|you|and|with|shoot|jump|flap|dive|wait|ready|wave|score|shield|match|matching|grab|hit|needed|repeat|listen|chain|equip|launch|swap|charge|rivals|enemy|level|lives|time|start|stop|above|below|follow|find|catch|break|open|close|hold|press|fire|left|right|bonus|super|solve|clear|ghost|bomb|boost|turbo ready|gate|core|boss|rescue|pump|nudge|save|dock|reload|speed|combo|stage|round|lap|win|lost)\b/i;
function watch([id, level, src]) {
  const EN = new RegExp(src, "i"),
    eng = (window.ENG = new Set()),
    fill = window.fill0_ || CanvasRenderingContext2D.prototype.fillText;
  let tiles;
  const tiled = id === "frases" || id === "deletrea";
  let chipWidth, chipToken;
  let own = false; // inside item(): a word's own label
  CanvasRenderingContext2D.prototype.fillText = function (t) {
    if (
      own &&
      chipToken &&
      !(" " + chipToken + " ").includes(" " + t + " ") &&
      !W.covered.includes("Broken word: " + chipToken)
    )
      W.covered.push("Broken word: " + chipToken);
    if (own && chipWidth && this.measureText(t).width * this.getTransform().a > chipWidth + 0.5) W.covered.push("Text wider than cell: " + t);
    if (tiles && this.canvas.isConnected) {
      const m = this.getTransform(),
        p = m.transformPoint({ x: arguments[1], y: arguments[2] }),
        b = this.canvas.getBoundingClientRect();
      const x = b.left + (p.x * b.width) / this.canvas.width,
        y = b.top + (p.y * b.height) / this.canvas.height;
      if (x > 16 && x < innerWidth - 16 && y > 16 && y < innerHeight - 16) tiles.push({ t: String(t), x, y });
    }
    if (!own && EN.test(t) && !(window.W?.mean ?? []).some((m) => String(t).toLowerCase().trim() === m))
      eng.add(String(t));
    return fill.apply(this, arguments);
  };
  const q = window.__quest;
  // Session attaches to the engine before def.make. Observe that assignment so
  // opening rounds drawn synchronously by the game count in the audit.
  const W = (window.W = { mean: [], ask: [], rounds: [], cover: {}, text: {} });
  function observe(s) {
    const say = s.say,
      round = s.round,
      item = s.item,
      answer = s.answer;
    // Some games install a radio during setup. Follow that replacement too.
    let dispatch = say;
    Object.defineProperty(s, "say", {
      configurable: true,
      get() {
        return dispatch;
      },
      set(fn) {
        dispatch = function (t) {
          W.ask.push({ t: performance.now(), w: t, clip: q.hasClip ? q.hasClip(t) : true });
          return fn.apply(this, arguments);
        };
      },
    });
    s.say = say;
    s.round = function () {
      const z = round.apply(this, arguments);
      for (const o of z.options) {
        const en = o.en.toLowerCase();
        W.mean.push(en);
        const short = en.split(/[,;(]|(?<!\s)\/(?!\s)/)[0].trim();
        if (short) W.mean.push(short);
      }
      W.rounds.push({
        t: performance.now(),
        w: z.target.es,
        ids: z.options.map((o) => o.id),
        pics: z.options.every((o) => o.emoji),
        mode: z.mode,
        seen: {},
      });
      return z;
    };
    s.answer = function (ok) {
      const r = W.rounds.at(-1);
      if (r && !r.done) {
        r.done = performance.now();
        r.ok = ok;
        if ((id === "comando" || id === "barriles" || id === "arcoiris" || id === "nieve" || id === "selva" || id === "comecocos" || id === "laberinto" || id === "excava" || id === "bombas" || id === "serpiente" || id === "empuja" || id === "buscaminas") && W.rounds.length === 1) W.rescue = ok && s.lives === W.initialLives;
      }
      return answer.apply(this, arguments);
    };
    let boxes = [];
    // Check the actual composite too. A later canvas layer can paint over an
    // item even when every DOM button is safely out of the way.
    const samples = [];
    W.covered = [];
    W.inspect = () => {
      for (const { g, x, y, snapshot, w } of samples) {
        const pixels = g.getImageData(x, y, 7, 7).data;
        let changed = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (
            Math.abs(pixels[i] - snapshot[i]) +
              Math.abs(pixels[i + 1] - snapshot[i + 1]) +
              Math.abs(pixels[i + 2] - snapshot[i + 2]) >
            100
          )
            changed++;
        if (changed > 40) W.covered.push(w);
      }
      samples.length = 0;
    };
    setInterval(() => {
      boxes = [
        ...document.querySelectorAll(
          "#arcade-controls button, #pal-thumbs button, #pal-help, #pal-power, [aria-label=Escuchar], [aria-label=Pista], [aria-label=Salir]",
        ),
      ]
        .filter(
          (e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed" || e.closest("#arcade-controls"),
        )
        .map((e) => ({ r: e.getBoundingClientRect(), n: e.id || e.getAttribute("aria-label") || e.dataset.dir }));
      const pads = [...document.querySelectorAll("#arcade-controls button,#pal-power")]
        .filter((b) => b.getClientRects().length)
        .map((b) => b.getBoundingClientRect());
      for (const [i, a] of pads.entries()) {
        if (
          a.left < 0 ||
          a.top < 0 ||
          a.right > innerWidth ||
          a.bottom > innerHeight ||
          pads.slice(i + 1).some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
        ) {
          if (!W.covered.includes("Thumb controls overlap or clipped"))
            W.covered.push("Thumb controls overlap or clipped");
        }
      }
    }, 500);
    s.item = function (g, w, mode, x, y, size) {
      if (id === "bandejas" && level === 1 && y < 400 && mode !== "w2p") W.text[w.es] = mode;
      const r = W.rounds.at(-1),
        cv = g.canvas;
      if (r && !r.done && r.ids.includes(w.id) && cv && cv.isConnected) {
        const m = g.getTransform(),
          b = cv.getBoundingClientRect(),
          kx = b.width / cv.width,
          ky = b.height / cv.height;
        const X = b.left + (m.a * x + m.c * y + m.e) * kx,
          Y = b.top + (m.b * x + m.d * y + m.f) * ky,
          px = size * Math.hypot(m.a, m.b) * kx;
        const inside = X > 4 && X < innerWidth - 4 && Y > 4 && Y < innerHeight - 4;
        // Defensor shows each port on the terrain and in the dispatch row.
        // Use the fixed row, independent of camera position.
        // Touch the winch, leaving manual ladder traversal to contracts A and E.
        // Enter casts in Arcoíris or locks a crate in Nieve. Touch the intended picture first.
        if ((id === "barriles" || id === "arcoiris" || id === "nieve" || id === "selva" || id === "comecocos" || id === "laberinto" || id === "excava" || id === "bombas" || id === "serpiente" || id === "empuja" || id === "buscaminas") && inside && w.es === r.w) r.port = { x: X, y: Y };
        if (id === "defensor" && inside && w.es === r.w && y === 373) r.port = { x: X, y: Y };
        if (px >= 34 && inside) r.seen[w.id] ??= performance.now();
        // Check the full badge near thumb controls, not only its center.
        const radius = ["justa", "meteoros"].includes(id)
          ? px * 0.7
          : ["comando", "excava", "bombas", "buscaminas", "comecocos"].includes(id) ? px * 0.56 : 0;
        const n = boxes.find(
          ({ r: b }) => X + radius > b.left && X - radius < b.right && Y + radius > b.top && Y - radius < b.bottom,
        )?.n;
        if (n) W.cover[n] = (W.cover[n] || 0) + 1;
        if (w.emoji && mode === "w2e") W.text[w.es] = mode;
      }
      // Compare actual glyph widths with the grid cell, independent of the card renderer.
      // The deck width varies from 154 to 260 and the renderer transforms
      // the type independently of the card. Compare both in canvas pixels.
      const cell = id === "parejas" ? s.scene.dbg().W - 12
        : id === "conecta" ? 640 / s.scene.dbg().size : 0;
      chipWidth = mode !== "w2p" ? cell * g.getTransform().a : 0;
      const token = mode === "w2e" ? w.en : w.es;
      chipToken = chipWidth ? token.trim().replace(/\s+/g, " ") : undefined;
      own = true;
      try {
        const value = item.apply(this, arguments);
        if (id === "zona" && r && !r.done && performance.now() - r.t > 650 && !r.sampled && r.ids.includes(w.id)) {
          const p = g.getTransform().transformPoint({ x, y }),
            a = Math.round(p.x) - 3,
            b = Math.round(p.y) - 3;
          samples.push({ g, x: a, y: b, snapshot: g.getImageData(a, b, 7, 7).data, w: w.es });
          if (samples.length === r.ids.length) r.sampled = true;
        }
        return value;
      } finally {
        own = false;
      }
    };
  }
  const engine = q.engine;
  let session = engine.session;
  Object.defineProperty(engine, "session", {
    configurable: true,
    get() {
      return session;
    },
    set(next) {
      session = next;
      if (next) observe(next);
    },
  });
  try {
    if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
    else q.play(id, undefined, undefined, level);
    if (session?.def.id !== id || session.level !== level) throw Error("Wrong session for " + id);
    W.initialLives = session.lives;
    const draw = session.scene.draw;
    session.scene.draw = function (g) {
      // These games render letter or phrase fragments, not their source
      // words. Verify every physical tile at its actual drawn location.
      const r = W.rounds.at(-1);
      const inspect = tiled && r && !r.done && !r.tilesAt;
      if (inspect) tiles = [];
      draw.call(this, g);
      if (inspect) {
        const state = this.dbg(),
          b = g.canvas.getBoundingClientRect(),
          m = g.getTransform();
        const visible = state.tiles.every((a) => {
          const p = m.transformPoint(a),
            x = b.left + (p.x * b.width) / g.canvas.width,
            y = b.top + (p.y * b.height) / g.canvas.height;
          const el = document.elementFromPoint(x, y);
          if (el?.closest("button")) return false;
          return tiles.some((z) => z.t === (a.ch ?? a.s) && Math.hypot(x - z.x, y - z.y) < 15);
        });
        const expected = id === "frases" ? state.words : state.word;
        const remaining = state.tiles.map((a) => a.ch ?? a.s);
        if (
          visible &&
          remaining.length >= 2 &&
          expected.every((k) => {
            const i = remaining.indexOf(k);
            if (i < 0) return false;
            remaining.splice(i, 1);
            return true;
          })
        )
          r.tilesAt = performance.now();
        r.tiles = true;
        tiles = undefined;
      }
      W.inspect();
    };
  } finally {
    Object.defineProperty(engine, "session", { configurable: true, writable: true, value: session });
  }
}
async function check(b, id, level) {
  const p = await (
      await b.newContext({ ...devices["iPhone 14 Pro"], defaultBrowserType: undefined, deviceScaleFactor: 1 })
    ).newPage(),
    er = [];
  p.on("pageerror", (e) => er.push(e.message));
  await p.addInitScript(iosAudio);
  // The engine keeps its own copy of fillText from the start: from the first line on, every call goes through one door that watch() can listen at.
  await p.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype,
      f = (window.fill0_ = P.fillText);
    let now = f;
    const door = function (...a) {
      return now.apply(this, a);
    };
    Object.defineProperty(P, "fillText", { configurable: true, get: () => door, set: (v) => (now = v) });
  });
  await p.goto(URL);
  await p.waitForFunction(() => window.__quest, null, { timeout: 40000 });
  await p.evaluate(() => {
    const q = window.__quest;
    Object.assign(q.save(), { gender: "boy", stage: 2 });
    q.closeAll();
    for (let i = 0; i < 3; i++) q.learn(i);
  });
  await p.touchscreen.tap(8, 700);
  await p.waitForTimeout(300);
  await p.evaluate(watch, [id, level, EN.source]);
  await p.waitForTimeout(1200);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/${id}${level > 1 ? "-L" + level : ""}-0.png` });
  const t0 = Date.now();
  let shot = 0;
  while (Date.now() - t0 < SECS * 1000) {
    const pt = await p
      .evaluate(() => {
        const s = window.__quest.session();
        if (!s || s.over) return "over";
        const call = W.rounds.at(-1);
        if (call?.port && !call.done) {
          if (call.sent || performance.now() - call.t < 800) return null;
          call.sent = true;
          return { ...call.port, touch: true };
        }
        // Navigation-only solvers change the heading without dispatching a
        // pointer event. Commit the heading with the player's Enter control.
        if (s.scene.listening?.()) {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
          window.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
        }
        const v = window.__quest.solve();
        if (!v) return null;
        const c = document.querySelector("canvas").getBoundingClientRect(),
          f = (o) => ({ x: c.left + (o.x / 720) * c.width, y: c.top + (o.y / 1000) * c.height });
        return { ...f(v), to: v.to && f(v.to) };
      })
      .catch(() => null);
    if (pt === "over") break;
    if (pt?.touch) await p.touchscreen.tap(pt.x, pt.y);
    else if (pt) {
      await p.mouse.move(pt.x, pt.y);
      await p.mouse.down();
      if (pt.to) await p.mouse.move(pt.to.x, pt.to.y, { steps: 4 });
      await p.mouse.up();
    }
    if (SHOTS && !(shot & 2) && (await p.evaluate(() => W.rounds.some((r) => r.ok)))) {
      shot |= 2;
      // A pointer handler can score before WebKit repaints the loaded cannon.
      if (id === "burbujas" || (id === "bloques" || id === "columnas" || id === "pildoras" || id === "gemas")) await p.waitForTimeout(320);
      await p.screenshot({ path: `${SHOTS}/${id}-L${level}-right.png` });
    }
    // Check that the second streak leaves the player and hazards visible.
    if (SHOTS && (id === "modulo" || id === "comando" || id === "aventura" || id === "barriles") && !(shot & 4) && (await p.evaluate(() => {
      const second = W.rounds.filter((r) => r.ok)[1];
      return second && performance.now() - second.done >= 410;
    }))) {
      shot |= 4;
      await p.screenshot({ path: `${SHOTS}/${id}-L${level}-streak.png` });
    }
    if (
      SHOTS &&
      !(shot & 1) &&
      (await p.evaluate(() => {
        const r = W.rounds.at(-1);
        return !document.querySelector("#arcade-controls[data-demo]") && r && !r.done && performance.now() - r.t > 700;
      }))
    ) {
      shot |= 1;
      await p.screenshot({ path: `${SHOTS}/${id}${level > 1 ? "-L" + level : ""}-1.png` });
    }
    await p.waitForTimeout(110);
  }
  const r = await p.evaluate((en) => {
    const asked = W.ask.filter((a) => a.clip && performance.now() - a.t > 1500),
      mute = asked.filter((a) => !PL.some((x) => x >= a.t - 20 && x < a.t + 1800));
    const rounds = W.rounds.filter((r) => (r.done || performance.now()) - r.t > 1500);
    const late = rounds.filter((r) =>
      r.tiles ? !r.tilesAt || r.tilesAt - r.t > 1500 : r.ids.some((i) => !r.seen[i] || r.seen[i] - r.t > 1500),
    );
    return {
      rescue: W.rescue,
      covered: W.covered,
      rounds: W.rounds.length,
      right: W.rounds.filter((r) => r.ok).length,
      called: asked.length,
      mute: mute.map((a) => a.w),
      noclip: [...new Set(W.ask.filter((a) => !a.clip).map((a) => a.w))],
      late: late.length,
      judged: rounds.length,
      cover: W.cover,
      text: Object.keys(W.text).length,
      eng: [
        ...ENG,
        ...[...document.querySelectorAll("body > button, #pal-thumbs button, #arcade-controls button")]
          .map((e) => e.textContent)
          .filter((t) => new RegExp(en, "i").test(t)),
      ],
    };
  }, EN.source);
  await p.evaluate(() => {
    const s = window.__quest.session();
    if (s && !s.over) s.finish(false);
  });
  await p.waitForTimeout(1900);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/${id}${level > 1 ? "-L" + level : ""}-2.png` });
  if (await p.getByText(/Almost there!|Mission complete!|Coins buy armor|Almost! this many more/).count())
    r.eng.push("result");
  r.end = await p.evaluate(() =>
    ["#arcade-controls", "#pal-power", "#pal-help", "#pal-thumbs", "#pal-coach"].filter((q) =>
      [...document.querySelectorAll(q)].some((e) => getComputedStyle(e).display !== "none"),
    ),
  );
  const bad = [];
  if ((id === "comando" || id === "barriles" || id === "arcoiris" || id === "nieve" || id === "selva" || id === "comecocos" || id === "laberinto" || id === "excava" || id === "bombas" || id === "serpiente" || id === "empuja" || id === "buscaminas") && SECS >= 10 && !r.rescue) bad.push("FIRST RESCUE missing, wrong or took damage");
  if (r.covered.length) bad.push("OVERPAINT " + r.covered.join(", "));
  if (r.mute.length) bad.push("SOUND " + r.mute.length + "/" + r.called + " " + r.mute.join(", "));
  if (r.late) bad.push(`LATE ${r.late}/${r.judged}`);
  if (Object.values(r.cover).some((n) => n > 20)) bad.push("COVER " + Object.keys(r.cover));
  if (r.text) bad.push("TEXT " + r.text);
  if (r.end.length) bad.push("END " + r.end);
  if (er.length) bad.push("ERROR " + er[0].slice(0, 80));
  if (r.eng.length) bad.push("ENGLISH " + r.eng.slice(0, 4).join(" | "));
  if (level === 1 && SECS >= 24 && r.rounds && !r.right) bad.push("NO-ANSWER in " + SECS + " s");
  if (!r.rounds) bad.push("NO-WORD no word asked in " + SECS + " s");
  console.log(
    JSON.stringify({ id, level, ok: !bad.length, bad, rounds: r.rounds, right: r.right, noclip: r.noclip.length }),
  );
  await p.context().close();
  return !bad.length;
}
(async () => {
  const manifest = await (await fetch(new globalThis.URL("voice-clips/manifest.json", URL))).json();
  // any sheet of word pictures that exists in this build (the numbers change when pictures are painted again)
  const sheet = require("fs").readdirSync(require("path").join(__dirname, "../../public/pictos")).find((f) => /^s\d+\.webp$/.test(f));
  const atlas = await fetch(new globalThis.URL("pictos/" + sheet, URL));
  if (
    !Object.keys(manifest.clips?.narrator || {}).length ||
    !atlas.ok ||
    !atlas.headers.get("content-type")?.includes("webp")
  )
    throw Error("Preview is missing the voice manifest or picture atlas");
  const b = await browser.launch();
  let ids = process.argv.slice(2);
  if (!ids.length) {
    const p = await b.newPage();
    await p.goto(URL);
    await p.waitForFunction(() => window.__quest);
    ids = await p.evaluate(() => window.__quest.games.map((g) => g.id ?? g));
    await p.close();
  }
  const levels = (process.env.LEVELS || "1").split(",").flatMap((x) => {
    const [a, z = a] = x.split("-").map(Number);
    return Array.from({ length: z - a + 1 }, (_, i) => a + i);
  });
  const jobs = ids.flatMap((id) => levels.map((l) => [id, l])),
    total = jobs.length,
    failed = [];
  await Promise.all(
    Array.from({ length: +(process.env.JOBS || 4) }, async () => {
      for (let j; (j = jobs.shift());) {
        const ok = await check(b, ...j).catch((e) =>
          console.log(JSON.stringify({ id: j[0], level: j[1], ok: false, bad: ["CRASH " + e.message.slice(0, 120)] })),
        );
        if (!ok) failed.push(j.join("@"));
      }
    }),
  );
  console.log(`${total - failed.length}/${total} passed` + (failed.length ? "; failed: " + failed.join(" ") : ""));
  process.exitCode = failed.length ? 1 : 0;
  await b.close();
})();
