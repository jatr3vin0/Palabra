// Standalone preview, normal clock, real browser input. No level entry, test
// answers or save fixtures. ?inspect provides only a read-only snapshot.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const base = new URL("/pacifico/", process.env.QUEST_URL || "http://127.0.0.1:8194/");
const shots = process.env.SHOTS;
const keys = process.env.PILOT === "keys",
  loss = process.env.PILOT === "loss";
const browser = process.env.BROWSER === "webkit" ? webkit : chromium;
const initial = (process.env.PHONE || "393x750").split("x").map(Number);
async function fly(b) {
  let [w, h] = initial;
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: !keys });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (/Shader Error|INVALID_OPERATION|CONTEXT_LOST/.test(m.text())) errors.push(m.text().slice(0, 120));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  if (process.env.BUILD) {
    const out = path.join(shots, "pacifico");
    execFileSync("node", ["node_modules/vite/bin/vite.js", "build", "-c", "pacifico/vite.config.ts", "--outDir", out]);
    await p.route(base + "**", (route) => {
      const rel = new URL(route.request().url()).pathname.slice(base.pathname.length) || "index.html";
      return route.fulfill({ path: path.join(out, rel) });
    });
  }
  const seen = new Set();
  async function photo(label) {
    if (seen.has(label)) return;
    seen.add(label);
    console.log(label);
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      await p.screenshot({ path: path.join(shots, label + ".jpg"), quality: 85 });
    }
  }
  const touch = (x, y) => p.touchscreen.tap(x * w, y * h);
  const view = () => p.evaluate(() => window.flightCheck?.());
  await p.goto(base + "?inspect", { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#start");
  await p.waitForTimeout(900);
  await photo("launch");
  await p.tap("#start");
  const met = new Set();
  for (let i = 0; i < 96; i++) {
    const a = await p.evaluate(() => {
      const q = document.querySelector("[data-meet]");
      if (!q) return window.flightCheck ? "go" : null;
      const word = q.dataset.now;
      const item = [...q.querySelectorAll("[data-word],[data-find],[data-match],[data-skip]")].find(
        (el) => el.hasAttribute("data-skip") || [el.dataset.word, el.dataset.match, el.dataset.find].includes(word),
      );
      if (!item) return null;
      const box = item.getBoundingClientRect();
      return { word, x: box.x + box.width / 2, y: box.y + box.height / 2, phase: q.dataset.meet };
    });
    if (a === "go") break;
    if (a) {
      await photo("lesson-" + a.phase);
      if (a.phase === "see" || a.phase === "recap") met.add(a.word);
      await p.touchscreen.tap(a.x, a.y);
    }
    await p.waitForTimeout(870);
  }
  const first = await view();
  assert(first, "lesson did not lead to flight");
  assert(
    first.words.every((t) => met.has(t)),
    "missing introduction",
  );
  console.log("ok lesson");
  let stamp = 0;
  let held = "",
    turned = false,
    paused = false,
    wrong = "",
    last = 0,
    retaught = false;
  const start = Date.now();
  while (Date.now() - start < 540000) {
    assert(!errors.length, errors[0]);
    const s = await view();
    if (!s) {
      await p.waitForSelector(".tally", { timeout: 5000 });
      await photo("end");
      const score = await p.locator(".tally").innerText();
      assert.equal(score, loss ? "0 / 8" : "8 / 8");
      assert(seen.has("correction"));
      if (!loss) {
        assert(turned && paused && retaught);
        for (const part of ["chase1", "chase2", "chase3", "boss", "deck", "landed"]) assert(seen.has(part), part);
      }
      const clips = await p.evaluate(() => window.__palabraClips);
      assert(clips.hits >= first.words.length);
      assert.equal(clips.errors + clips.misses + clips.fallbacks, 0);
      if (loss) {
        await p.tap(".shade .fly");
        await p.waitForFunction(() => document.querySelector("[data-meet]") || window.flightCheck);
        await photo("retry");
      }
      console.log("ok result", score, Math.round((Date.now() - start) / 1000), "seconds", clips.hits, "clips");
      return;
    }
    if (Date.now() - stamp > 15000) {
      console.log(s.phase, s.leg, s.hits, s.call, s.progress, s.lives, Math.round(s.t));
      stamp = Date.now();
    }
    if (s.phase === "boss") {
      const edge = Math.max(0.065, Math.min(Math.min(w, h) * 0.327, 256) * 0.48 / w);
      assert(s.boss - s.port >= edge - 1e-6 && s.boss + s.port <= 1 - edge + 1e-6, "boss target out of reach");
    }
    assert.equal(s.goal, 8);
    assert.deepEqual(s.outside, []);
    assert(s.asked.every((t) => met.has(t)));
    if (s.phase === "sortie" && !s.call) assert.equal(s.lives, first.lives, "unprotected takeoff");
    if (s.correction) {
      await photo("correction");
      assert(s.lives < first.lives);
      await p.waitForTimeout(180);
      continue;
    }
    if (s.age > 1.64 || s.phase === "landed") await photo(s.phase + (s.phase === "chase" ? s.leg : ""));
    if (s.phase === "supply" && s.selected < 0 && s.age > 1.2 && last !== s.call) {
      assert.equal(new Set(s.options).size, 3);
      assert(s.options.every((t) => met.has(t)));
      assert(s.options.includes(s.target));
      if (!paused) {
        await p.tap(".pause");
        await p.waitForSelector(".shade");
        const t = (await view()).t;
        await p.waitForTimeout(475);
        assert.equal((await view()).t, t);
        await p.tap(".shade .fly");
        paused = true;
        continue;
      }
      if (!turned && s.call === 3) {
        [w, h] = [h, w];
        await p.setViewportSize({ width: w, height: h });
        await p.waitForTimeout(590);
        assert.equal((await view()).target, s.target);
        turned = true;
        continue;
      }
      await photo("radio" + s.progress);
      let i = s.options.indexOf(s.target);
      if (loss || s.call === 2) {
        i = (i + 1) % 3;
        wrong = s.target;
      } else if (s.target === wrong) retaught = true;
      last = s.call;
      if (keys) await p.keyboard.press(String(i + 1));
      else await touch(0.5 + (i - 1) * s.span, 0.445);
    }
    if (["boss", "deck", "chase", "sortie"].includes(s.phase)) {
      const x =
        s.phase === "boss"
          ? s.boss + (s.left ? -1 : s.right ? 1 : 0) * s.port
          : s.phase === "deck"
            ? s.deck
            : s.phase === "chase" && s.leg === 1
              ? s.hoop
              : s.phase === "chase" && s.leg === 3
                ? s.gap
                : 0.5 + 0.283 * Math.sin(s.age * 2);
      if (keys) {
        const d = Math.abs(x - s.x) < 0.045 ? "" : x > s.x ? "ArrowRight" : "ArrowLeft";
        if (d !== held) {
          if (held) await p.keyboard.up(held);
          if (d) await p.keyboard.down(d);
          held = d;
        }
      } else await touch(x, 0.77);
      if (s.age % 4 < 0.22) await p.touchscreen.tap(w - 36, h - 38);
    } else if (held) {
      await p.keyboard.up(held);
      held = "";
    }
    await p.waitForTimeout(135);
  }
  throw Error("no result within nine minutes");
}
(async () => {
  const b = await browser.launch(browser === webkit ? {} : { args: ["--enable-unsafe-swiftshader"] });
  try {
    await fly(b);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
