// Real MP3, wall clock and touches. Capture every move, including fast taps,
// a deliberate error and its retry. A token with no painting must still fit.
const { chromium, webkit } = require("playwright"),
  fs = require("node:fs");
const dir = process.env.SHOTS;
const cases = [
  ["aviones", 1, 0],
  ["camino-1", 1, 0],
  ["camino-2", 1, 0],
  ["parejas", 1, 3],
  ["aviones", 1, 40],
  ["simon", 3, 40],
  ["parejas", 1, 40],
  ["parejas", 3, 40],
  ["camino-1", 1, 40],
  ["camino-2", 1, 40],
];
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    for (const [index, [id, level, n]] of cases.entries()) {
      if (process.env.CASES && !process.env.CASES.split(",").includes(String(index))) continue;
      const wide = !!(index % 2) !== !!process.env.FLIP,
        k = id.startsWith("camino") ? +id.slice(7) - 1 : null;
      const out = dir + "/" + index;
      fs.mkdirSync(out, { recursive: true });
      const viewport = wide ? { width: 741, height: 323 } : { width: 393, height: 750 };
      const p = await browser.newPage({ viewport, hasTouch: true, isMobile: true, serviceWorkers: "block" });
      const errors = [];
      // Exercise the optional vibration API and its absence on separate phones.
      if (wide) await p.addInitScript(() => {
        window.pulses = [];
        Object.defineProperty(navigator, "vibrate", { value: ms => pulses.push(ms) });
      });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(process.env.QUEST_URL);
      await p.waitForFunction(() => window.__quest);
      await p.touchscreen.tap(9, 9);
      const data = await p.evaluate(
        ({ id, level, n, k, index }) => {
          const q = __quest;
          q.closeAll();
          q.fresh(0);
          Object.assign(q.save(), { gender: "boy", muted: false, basics: 1 });
          window.sounds = [];
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function () {
            if (this.src.includes("voice-clips")) sounds.push(this.src);
            return play.call(this);
          };
          const old = q.words.filter((w) => w.emoji && ["sol", "pan", "casa"].includes(w.es));
          const pool = n === 3 ? old : [...q.words.filter((w) => w.emoji).slice(0, n)];
          if (n > 3) pool.push(...q.words.filter((w) => !w.emoji).slice(0, 4));
          for (const w of pool) {
            q.study(w.id);
            const month = [5, 9].includes(index);
            Object.assign(q.card(w.id), {
              right: 8,
              streak: 5,
              box: 5,
              last: Date.now() - (month ? 30 : 1) * 86400000,
              due: Date.now() + 86400000,
            });
          }
          if (k != null) q.path(k, false);
          else q.launch(id, undefined, undefined, level);
          const pack = q.pack();
          return { id, words: pack.words.map((w) => w.es), fresh: pack.fresh.map((w) => w.es) };
        },
        { id, level, n, k, index },
      );
      const t = Date.now(),
        frames = [];
      let last = "",
        wrong = "",
        retried = false;
      while (Date.now() - t < 130000) {
        const now = await p.evaluate(() => {
          const el = document.querySelector("[data-meet]");
          if (!el) return window.__path || __quest.session() ? { end: true } : null;
          const opts = Array.from(el.querySelectorAll("[data-match],[data-find],[data-word],[data-skip]")).map((b) => {
            const r = b.getBoundingClientRect(),
              x = r.x + r.width / 2,
              y = r.y + r.height / 2;
            return {
              name: b.dataset.match ?? b.dataset.find ?? b.dataset.word,
              x,
              y,
              ok: b.contains(document.elementFromPoint(x, y)),
              width: r.width,
              inside: r.x >= -1 && r.y >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
            };
          });
          return { phase: el.dataset.meet, word: el.dataset.now, step: el.dataset.step, opts };
        });
        if (now?.end) break;
        const tag = now && [now.phase, now.word, now.step].join("/");
        if (!now || tag === last || !now.opts.length) {
          await p.waitForTimeout(65);
          continue;
        }
        last = tag;
        await p.waitForTimeout(now.phase === "how" ? 280 : 920);
        const file = String(frames.length).padStart(3, "0");
        await p.screenshot({ path: out + "/" + file + ".jpg", quality: 76 });
        let target = now.opts.find((x) => x.name === now.word) ?? now.opts[0];
        const miss = !wrong && now.phase === "recap" && !data.fresh.includes(now.word);
        if (miss) {
          wrong = now.word;
          target = now.opts.find((x) => x.name !== wrong);
        } else if (now.phase === "recap" && now.word === wrong) retried = true;
        const bad = now.opts.filter((x) => !x.ok || (!x.inside && now.phase !== "see") /* the whole page swells a little as it comes in */ || x.width < 56);
        if (bad.length && now.phase !== "how") errors.push([tag, bad]);
        const live = await p.evaluate((name) => {
          const b = Array.from(document.querySelectorAll("[data-match],[data-find],[data-word],[data-skip]")).find(
            (b) => (b.dataset.match ?? b.dataset.find ?? b.dataset.word) === name,
          );
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        }, target.name);
        if (!live) continue;
        if (now.phase === "find" && Math.hypot(target.x - live[0], target.y - live[1]) > 6)
          errors.push([tag, "moving target"]);
        await p.touchscreen.tap(...live);
        frames.push([file, Date.now() - t, tag, target.name, now.opts.length]);
        if (miss) {
          await require("./lesson-miss.cjs")(p, target.name, wrong, out + "/" + file);
          if (wide && !await p.evaluate(() => pulses.length === 1 && pulses[0] > 0 && pulses[0] <= 100))
            errors.push("Expected one short vibration");
        } else if (now.phase === "recap") {
          await p.waitForTimeout(285);
          await p.screenshot({ path: out + "/" + file + "-fly.jpg", quality: 78 });
        }
      }
      const result = await p.evaluate(() => {
        const p = __quest.pack();
        return { active: !!(__quest.session() || window.__path), shown: [...p.shown], first: [...p.first], sounds };
      });
      fs.writeFileSync(out + "/frames.json", JSON.stringify({ frames, result, data, errors }));
      console.log(
        index,
        id,
        data.words.length,
        data.fresh.length,
        frames.length,
        wrong,
        retried,
        result.active,
        result.sounds.length,
        errors.length,
      );
      if (result.first.some(([es, a]) => a.right === (es === wrong))) errors.push("Unexpected first answer");
      if (
        errors.length ||
        !result.active ||
        result.shown.length !== data.words.length ||
        (wrong && !retried) ||
        result.sounds.length === 0
      )
        { process.exitCode = 1; console.log("FAULTS", JSON.stringify({ errors, active: result.active, shown: result.shown.length, words: data.words.length, wrong, retried, sounds: result.sounds.length }).slice(0, 900)); }
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
