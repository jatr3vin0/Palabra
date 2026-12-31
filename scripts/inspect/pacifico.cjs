// Standalone preview, normal clock, real browser input. No level entry, test
// answers or save fixtures. ?inspect provides only a read-only snapshot.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const base = new URL("/pacifico/", process.env.QUEST_URL || "http://127.0.0.1:8194/");
const shots = process.env.SHOTS;
const level = Number(process.env.FLIGHT || 1);
const meter = process.env.PILOT === "performance",
  load = process.env.PILOT === "load";
const keys = process.env.PILOT === "keys",
  loss = process.env.PILOT === "loss";
const browser = process.env.BROWSER === "webkit" ? webkit : chromium;
const initial = (process.env.PHONE || "393x750").split("x").map(Number);
// Maintain a single physical contact through a browser toolbar resize, the first
// radio call, the pickup animation and several reversals. This cannot be tested
// by tapping a succession of target positions.
async function steer(page, w, h, view) {
  const cdp = browser === chromium ? await page.context().newCDPSession(page) : null;
  let x = 0.5,
    y = 0.76;
  const point = () => ({ x: x * w, y: y * h, id: 1, radiusX: 5, radiusY: 5, force: 0.8 });
  async function pointer(type) {
    if (cdp)
      await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: /End|Cancel/.test(type) ? [] : [point()] });
    else if (type === "touchStart") {
      await page.mouse.move(x * w, y * h);
      await page.mouse.down();
    } else if (type === "touchMove") await page.mouse.move(x * w, y * h);
    else await page.mouse.up();
  }
  async function slide(toX, toY = 0.76) {
    const start = x,
      top = y;
    for (let i = 1; i <= 7; i++) {
      x = start + ((toX - start) * i) / 7;
      y = top + ((toY - top) * i) / 7;
      await pointer("touchMove");
      await page.waitForTimeout(24);
    }
  }
  const faults = [];
  const check = (ok, n) => {
    console.log(n, ok ? "pass" : "FAIL");
    if (!ok) faults.push(n);
  };
  async function seek(toX, name) {
    await slide(toX);
    await page.waitForTimeout(450);
    const s = await view();
    check(Math.abs(s.x - toX) < 0.09, name + " at " + s.x.toFixed(2));
  }
  await page.waitForFunction(() => window.flightCheck()?.t > 0.4);
  await pointer("touchStart");
  await seek(0.23, "left");
  await seek(0.76, "reverse");
  if (cdp) {
    const box = await page.locator("#roll").boundingBox();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point(), { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }],
    });
    await page.waitForTimeout(100);
    check((await view()).roll > 0, "second thumb");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }],
    });
    await seek(0.31, "after roll");
  }
  h -= 22;
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(220);
  await seek(0.73, "toolbar moved");
  await seek(0.24, "after toolbar reversal");
  await pointer("touchEnd");
  await pointer("touchStart");
  await page.waitForFunction(() => window.flightCheck()?.call === 1);
  await page.waitForTimeout(1250);
  await seek(0.78, "call while held");
  const s = await view();
  check(!s.progress && !s.wrong && s.selected === -1, "lateral motion never answers");
  const i = s.options.indexOf(s.target),
    target = 0.5 + (i - 1) * s.span;
  await slide(target);
  await slide(target, 0.45);
  await page.waitForTimeout(1350);
  check((await view()).progress === 1, "upward move without lifting");
  await pointer("touchEnd");
  await page.waitForFunction(() => window.flightCheck()?.phase === "supply");
  await page.waitForTimeout(1200);
  const next = await view();
  x = 0.5 + (next.options.indexOf(next.target) - 1) * next.span;
  y = 0.45;
  await pointer("touchStart");
  await slide(x, 0.76);
  await page.waitForTimeout(1300);
  await seek(0.25, "left after pickup");
  await seek(0.75, "right after pickup");
  await pointer(cdp ? "touchCancel" : "touchEnd");
  const last = await view();
  check(last.progress === 2 && last.wrong === 0, "exactly two pickups");
  assert.deepEqual(faults, []);
}

// Carry short reversals all the way to the rendered plane, including the
// margins where the fuselage must stop but a thumb can still move.
async function precision(page, w, h, view, photo) {
  const cdp = browser === chromium ? await page.context().newCDPSession(page) : null;
  const wait = (ms) => page.waitForTimeout(ms);
  async function send(type, x = 0, y = 0) {
    if (cdp)
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: /End|Cancel/.test(type) ? [] : [{ id: 1, x, y, force: 0.8, radiusX: 4, radiusY: 4 }],
      });
    else if (type === "touchStart") {
      await page.mouse.move(x, y);
      await page.mouse.down();
    } else if (type === "touchMove") await page.mouse.move(x, y);
    else await page.mouse.up();
  }
  const failures = [];
  function check(test, name) {
    console.log(name, test ? "pass" : "FAIL");
    if (!test) failures.push(name);
  }
  const position = async () => {
    const s = await view();
    return (s.planeX ?? s.x) * w;
  };
  await page.waitForFunction(() => window.flightCheck()?.t > 0.45);
  await send("touchStart", w / 2, h * 0.69);
  for (const side of [1, -1]) {
    const edge = side === 1 ? 7 : w - 7;
    await send("touchMove", edge, h * 0.69);
    await wait(410);
    const before = await position();
    await send("touchMove", edge + side * 25, h * 0.69);
    await wait(175);
    const moved = side * ((await position()) - before);
    check(moved > 7, "edge " + side + " return 25px moved " + moved.toFixed(1) + "px");
    await send("touchMove", edge, h * 0.69);
    await wait(165);
    check(side * ((await position()) - before) < 4, "reverse back to edge " + side);
  }
  await send("touchEnd");
  await page.waitForFunction(() => window.flightCheck()?.call === 1);
  await wait(1000);
  const s = await view();
  const bad = (s.options.indexOf(s.target) + 1) % 3;
  await page.touchscreen.tap((0.5 + (bad - 1) * s.span) * w, h * 0.45);
  await page.waitForFunction(() => window.flightCheck()?.correction);
  await send("touchStart", w * 0.24, h * 0.72);
  await page.waitForFunction(() => window.flightCheck() && !window.flightCheck().correction);
  await send("touchMove", w * 0.29, h * 0.72);
  await wait(320);
  const a = await position();
  await send("touchMove", w * 0.71, h * 0.72);
  await wait(250);
  check(a < w * 0.37 && (await position()) > w * 0.63, "press during correction steers on resume");
  await send("touchEnd");
  await page.waitForFunction(() => window.flightCheck()?.call === 2);
  await wait(600);
  const pad = await page
    .locator("#yoke")
    .boundingBox({ timeout: 1200 })
    .catch(() => null);
  if (!pad) {
    check(false, "visible steering pad");
    assert.deepEqual(failures, []);
    return;
  }
  const x = pad.x + pad.width / 2,
    y = pad.y + pad.height / 2;
  await send("touchStart", x - 25, y);
  await wait(870);
  const left = await position();
  check(left < w * 0.28, "sustained left");
  await photo("left");
  await send("touchMove", x + 25, y);
  await wait(170);
  check((await position()) > left + 8, "instant reversal");
  await send("touchMove", x + pad.width, y - 64);
  await wait(880);
  check((await position()) > w * 0.72, "right held beyond button");
  await photo("right");
  await send("touchMove", x - 28, y);
  await wait(235);
  const mid = await position();
  check(mid < w * 0.8, "turn while held");
  await send(cdp ? "touchCancel" : "touchEnd");
  await wait(110);
  const stop = await position();
  await wait(310);
  check(Math.abs((await position()) - stop) < 2, "release does not drift");
  const after = await view();
  check(after.selected === -1 && after.progress === 0 && after.wrong === 1, "pad never answers");
  assert.deepEqual(failures, []);
}

async function fly(b) {
  let [w, h] = initial;
  const p = await b.newPage({
    viewport: { width: w, height: h },
    hasTouch: true,
    isMobile: !keys,
    deviceScaleFactor: meter || load ? 2 : 1,
  });
  if (meter)
    await p.addInitScript(() => {
      // The iOS 15 canvas API has no native rounded rectangles.
      delete CanvasRenderingContext2D.prototype.roundRect;
      delete Path2D.prototype.roundRect;
    });
  if (meter)
    await p.addInitScript(() => {
      window.cutouts = 0;
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        if (
          this.canvas.width === 216 &&
          this.canvas.height === 216 &&
          this.canvas === args[0] &&
          document.querySelector("#hud")?.dataset.phase === "supply"
        )
          window.cutouts++;
        return draw.apply(this, args);
      };
    });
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
  // Force a real gap between renders to test adaptation. This does not
  // estimate hardware FPS. The full performance flight uses the native clock.
  if (load) {
    await p.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          if (!window.slowSince) window.slowSince = t;
          setTimeout(() => fn(performance.now()), 49);
        });
    });
    await p.goto(base.href, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => document.querySelector("#sea")?.width === 750 && window.slowSince);
    await p.waitForTimeout(2300);
    const width = await p.locator("#sea").evaluate((c) => c.width);
    assert(width < 750 && width >= 375, "sustained slow frames should reduce the 750px 3D buffer; got " + width);
    assert.equal(await p.locator("#sea").evaluate((c) => c.clientWidth), 375);
    assert.equal(await p.locator("#fps").count(), 0);
    assert.deepEqual(errors, []);
    console.log("ok reduced work", width);
    return;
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
  await p.goto(base + (meter ? "?inspect&fps=1" : "?inspect"), { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#start");
  await p.waitForTimeout(900);
  if (level > 1) {
    await p.locator(".mapKey").first().tap();
    const routes = p.locator(".route");
    assert.equal(await routes.count(), 15);
    await photo("chart");
    await routes.nth(level - 1).tap();
    await p.waitForTimeout(750);
  }
  await photo("launch");
  await p.tap("#start");
  const met = new Set(),
    layoutErrors = new Set();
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
      if (meter && a.phase === "find") {
        const layout = await p.evaluate(() => {
          const svg = document.querySelector(".meet-speaker svg");
          if (!svg) return "";
          const r = svg.getBoundingClientRect();
          // Older WebKit sometimes stretched the flex child to its available space.
          // Challenge the actual SVG inside a separate copy with a wide parent.
          const probe = svg.parentElement.cloneNode(true);
          probe.style.cssText = "position:fixed;visibility:hidden;left:0;top:0;width:300px;height:210px";
          svg.parentElement.after(probe);
          const test = probe.firstElementChild.getBoundingClientRect();
          probe.remove();
          if (test.width > 57 || test.height > 43) return "stretched speaker " + test.width + "×" + test.height;
          const boxes = [...document.querySelectorAll("[data-find]")].map((el) => el.getBoundingClientRect());
          if (
            r.width > 57 ||
            r.height > 43 ||
            r.width < 35 ||
            getComputedStyle(svg).width !== "56px" ||
            boxes.some((b) => b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < 0 || b.top < 0)
          )
            return [r.width, r.height, boxes.length, boxes.at(-1)?.bottom].join("/");
          return "";
        });
        if (layout) layoutErrors.add(layout);
      }
      if (a.phase === "see" || a.phase === "recap") met.add(a.word);
      await p.touchscreen.tap(a.x, a.y);
    }
    await p.waitForTimeout(870);
  }
  const first = await view();
  assert(first, "lesson did not lead to flight");
  assert.equal(first.level, level);
  assert(
    first.words.every((t) => met.has(t)),
    "missing introduction",
  );
  console.log("ok lesson");
  if (meter) console.log("speaker overflow", ...layoutErrors);
  if (process.env.PILOT === "precision") {
    await precision(p, w, h, view, photo);
    assert.deepEqual(errors, []);
    console.log("ok precision");
    return;
  }
  if (process.env.PILOT === "steer") {
    await steer(p, w, h, view);
    assert.deepEqual(errors, []);
    console.log("ok steering");
    return;
  }

  let stamp = 0,
    lastPhase = "",
    firstCall = 0,
    playStarted = 0;
  const breaks = [];
  const misses = new Set();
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
      if (!meter) assert(seen.has("correction"));
      if (!loss) {
        assert(turned && paused && (meter || retaught));
        assert.deepEqual(breaks, [3, 6]);
        if (meter) {
          assert.equal(last, 8);
          await p.tap(".chart");
          await p.waitForSelector("#readings");
          await photo("summary");
          const rows = await p.locator("#readings tbody tr").allInnerTexts();
          assert.equal(rows.length, 9);
          assert(
            await p
              .locator("#readings")
              .evaluate(
                (el) =>
                  el.getBoundingClientRect().top >= 0 &&
                  el.getBoundingClientRect().bottom < innerHeight &&
                  el.scrollWidth <= el.clientWidth,
              ),
          );
          for (const row of rows) assert(!row.includes("—"), "missing measurements " + row);
          console.log("ok meter", rows.join(" / "));
          await p.tap(".chart");
          assert.equal(await p.locator(".tally").innerText(), score);
        }
        for (const part of ["chase1", "chase2", "chase3", "operation", "boss", "deck", "landed"])
          assert(seen.has(part), part);
      }
      assert.deepEqual(errors, []);
      const saved = await p.evaluate(() => {
        const progress = JSON.parse(localStorage.getItem("palabra.quest.save.v1"));
        const records = Object.values(JSON.parse(localStorage.getItem("palabra.quest.mastery.v1")));
        return {
          plays: progress.plays.aviones,
          stars: progress.stars.aviones,
          seen: records.flatMap((r) => r.lesson || []),
          missed: records.some((r) => r.wrong > 0),
        };
      });
      assert.equal(saved.plays, 1);
      assert(
        first.words.every((t) => saved.seen.includes(t)),
        "lesson forms absent from local save",
      );
      if (!loss) assert(saved.stars > 0);
      // All targets in this fresh profile were just introduced in the lesson.
      // Score the flight and its recap, without grading those words twice.
      assert.equal(saved.missed, false, "practice changed long-term recall");
      assert.equal(await p.locator(".recap button.miss").count(), misses.size, "wrong recap cards");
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
    if (!loss && s.phase !== lastPhase) {
      if (s.phase === "chase" && s.progress < s.goal) {
        assert(s.cruising, "chase must start with engine play time");
        assert.equal(s.call - firstCall, 3, "flight disagrees with engine burst");
        firstCall = s.call;
        playStarted = s.active;
      }
      if (lastPhase === "chase" && s.phase === "supply") {
        const seconds = s.active - playStarted;
        console.log("uninterrupted flight", firstCall, seconds.toFixed(1));
        assert(seconds >= 15 && seconds <= 20, "expected 15–20 active seconds");
        breaks.push(firstCall);
      }
      lastPhase = s.phase;
    }
    if (s.echo) assert(met.has(s.echo) && s.progress === 8);
    if (s.phase === "supply") assert(!s.cruising);
    if (s.phase === "chase" && s.progress === s.goal) {
      assert.equal(s.leg, 3);
      assert.equal(s.call - firstCall, meter ? 2 : 3);
    }
    if (s.phase === "chase") assert(!s.target);
    if (s.phase === "boss") {
      assert(s.upgrades > 0);
      assert.equal(s.progress, s.goal);
      assert.equal(s.hits, 6, "bypassed storm");
    }
    if (Date.now() - stamp > 15000) {
      console.log(s.phase, s.leg, s.hits, s.call, s.progress, s.lives, Math.round(s.t));
      stamp = Date.now();
    }
    if (s.phase === "boss") {
      const edge = Math.max(0.065, (Math.min(Math.min(w, h) * 0.327, 256) * 0.48) / w);
      assert(s.boss - s.port >= edge - 1e-6 && s.boss + s.port <= 1 - edge + 1e-6, "boss target out of reach");
    }
    assert.equal(s.goal, 8);
    assert.deepEqual(s.outside, []);
    assert(s.asked.every((t) => met.has(t)));
    if (s.phase === "sortie" && !s.call) assert.equal(s.lives, first.lives, "unprotected takeoff");
    if (s.correction) {
      await photo("correction");
      assert(s.lives < first.lives);
      assert(s.wrong > 0 && s.asked.includes(wrong), "miss did not reach the session");
      await p.waitForTimeout(180);
      continue;
    }
    if (s.age > 1.64 || s.phase === "landed")
      await photo(s.phase + (s.phase === "chase" ? s.leg : s.phase === "operation" && s.sector ? s.sector : ""));
    if (s.phase === "supply" && s.selected < 0 && s.age > 1.2 && last !== s.call) {
      assert.equal(new Set(s.options).size, level > 1 && meter && s.call > 2 ? 4 : 3);
      for (const [x, y] of s.points) assert(x > 0.09 && x < 0.91 && y > 0.25 && y < 0.64);

      assert(s.options.every((t) => met.has(t)));
      assert(s.options.includes(s.target));
      if (meter) {
        const prepared = await p.evaluate(() => window.cutouts);
        console.log("late picture outlines", prepared);
        assert.deepEqual([...layoutErrors], [], "lesson speaker size / clipped pictures");
        assert.equal(prepared, 0, "picture outlines should be ready before a call");
      }
      if (!paused) {
        if (meter) assert.match(await p.locator("#fps").innerText(), /^\d+ FPS$/);
        await p.tap(".pause");
        await p.waitForSelector(".shade");
        if (meter) {
          await p.waitForSelector("#readings");
          await photo("paused");
          assert(
            await p
              .locator("#readings")
              .evaluate(
                (el) =>
                  el.getBoundingClientRect().top >= 0 &&
                  el.getBoundingClientRect().bottom < innerHeight &&
                  el.scrollWidth <= el.clientWidth,
              ),
          );
        }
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
      if (loss || (!meter && s.call === 2)) {
        i = (i + 1) % 3;
        wrong = s.target;
        misses.add(wrong);
      } else if (s.target === wrong) retaught = true;
      last = s.call;
      if (keys) await p.keyboard.press(String(i + 1));
      else if (level === 1) await touch(0.5 + (i - 1) * s.span, 0.445);
      else await touch(...s.points[i]);
    }
    if (["operation", "upgrade", "boss", "deck", "chase", "sortie"].includes(s.phase)) {
      const x =
        s.phase === "upgrade"
          ? s.sector % 2
            ? 0.74
            : 0.26
          : s.phase === "operation"
            ? s.objectiveX
            : s.phase === "boss"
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
