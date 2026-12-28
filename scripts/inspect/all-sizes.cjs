// ALL 55 GAMES ON ONE GLASS SIZE, one picture each after nine seconds of real play, to be looked at by eye.
//   QUEST_URL=http://127.0.0.1:8160/ node scripts/inspect/all-sizes.cjs <WxH> <folder> [level] [id,id]
// Sizes that belong to every check: 375x667 (iPhone SE), 360x640 (small Android), 820x1180 and 1180x820 (iPad), 1440x900 (computer, mouse). Under 900 wide = a finger, from 900 with the iPad's exception = a mouse.
// Told in words: OUT = a button whose middle is off the glass · SMALL = a button under 36 px · BARE = part of the glass that nothing paints · OVER = two buttons on each other. Pictures: <folder>/<id>.jpg and <folder>/sheet-<n>.jpg
const { chromium } = require("playwright"), fs = require("fs"); const [, , size = "820x1180", dir = "/tmp/sizes", lv = "2", only] = process.argv, [W, H] = size.split("x").map(Number), mouse = !process.env.TOUCH && W > 1300; // TOUCH=1: a big glass with fingers
// A computer: a real arrow key, the real space bar and a real mouse click in the middle of the game must reach the game; every arrow on the glass must answer to the mouse. DEAD = it did not.
async function keysAndMouse(p, W, H) {
  await p.evaluate(() => { const c = __quest.session(), s = c?.scene; window.got = {}; window.undo_ = []; if (!s) return; for (const k of ["dir", "act", "down", "typed"]) if (typeof s[k] === "function") { const f = s[k]; got[k] = 0; s[k] = function (...a) { got[k]++; if (k === "down") got.at = a[0]; }; undo_.push(() => { s[k] = f; }); } });
  const n = (k) => p.evaluate((k) => got[k], k), dead = [];
  await p.keyboard.press("ArrowLeft"); await p.keyboard.press("Space"); if (await n("dir") === 0) dead.push("arrow key"); if (await n("act") === 0) dead.push("space bar");
  await p.mouse.click(W / 2, H * .55); if (await n("down") === 0) dead.push("mouse in the game");
  for (const d of await p.evaluate(() => [...document.querySelectorAll("#arcade-controls [data-dir]")].map((e) => { const q = e.getBoundingClientRect(); return [e.dataset.dir, q.x + q.width / 2, q.y + q.height / 2, q.width]; }))) { if (!d[3]) continue; const sum = () => p.evaluate(() => (got.dir || 0) + (got.act || 0) + (got.down || 0)), was = await sum(); await p.mouse.click(d[1], d[2]); await p.evaluate(() => frames_(2)); if (await sum() === was) dead.push("button " + d[0]); }
  await p.evaluate(() => undo_.forEach((f) => f())); return dead.length ? "DEAD " + dead.join(", ") : "";
}
(async () => {
  fs.mkdirSync(dir, { recursive: true }); const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: !mouse, isMobile: !mouse, deviceScaleFactor: 1 })).newPage(); let cur = "", bad = 0; p.on("pageerror", (e) => { bad++; console.log("ERR", cur, e.message.slice(0, 200)); });
  await p.addInitScript(() => { let vt = 1000, q = [], n = 0; performance.now = () => vt; window.requestAnimationFrame = (f) => { q.push([++n, f]); return n; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); }; window.frames_ = (k) => { while (k--) { vt += 16.7; const c = q; q = []; for (const [, f] of c) f(vt); } }; setInterval(() => { if (!window.manual) window.frames_(1); }, 16);
    HTMLMediaElement.prototype.play = function () { setTimeout(() => { this.dispatchEvent(new Event("playing")); setTimeout(() => { this.onended && this.onended(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 20); }, 2); return Promise.resolve(); }; });
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest); await p.evaluate(() => { __quest.closeAll(); for (let i = 0; i < 4; i++) __quest.learn(i); });
  const ids = only ? only.split(",") : await p.evaluate(() => [...__quest.games]), shots = []; let bar = ""; if (!ids.length) throw Error("no games: nothing was looked at");
  for (const [k, id] of ids.entries()) {
    cur = id; await p.evaluate(([id, l, girl]) => { window.manual = false; const q = __quest; q.closeAll(); q.save().gender = girl ? "girl" : "boy"; if (id === "aventura") q.pickLevel(0, l - 1); else q.play(id, undefined, undefined, l); }, [id, +lv, k % 2]);
    await p.waitForFunction(() => __quest.session() && (!__quest.ready || __quest.ready()), null, { timeout: 15000 }).catch(() => { bad++; console.log("NOT READY", id); });
    const old = await p.evaluate((was) => { const e = document.querySelector("[data-ask]"), now = e?.textContent.trim() || ""; const w = __quest.session()?.cur?.es; return was && now === was && !(w && now.includes(w)) ? now : ""; /* the same word may really be asked again */ }, bar); if (old) { bad++; console.log(id, "OLD QUESTION of the game before: " + old); }
    await p.evaluate(async () => { window.manual = true; for (let i = 0; i < 24; i++) { frames_(5); await new Promise((r) => setTimeout(r, 10)); }
      // play until an answer has been given and the next question stands on the board
      for (let i = 0; i < 110; i++) { const c = __quest.session(); if (!c || c.over || (c.correct >= 1 && !c.cruising && c.cur && i > 40)) break; if (i % 2 === 0) try { if (c.scene.listening?.()) c.scene.resume(); c.scene.solve?.(); } catch { } frames_(4); await new Promise((r) => setTimeout(r, 8)); } });
    const r = await p.evaluate(([W, H]) => { const all = [...document.querySelectorAll("button")].filter((e) => { const q = e.getBoundingClientRect(), s = getComputedStyle(e); return q.width && s.visibility !== "hidden" && s.pointerEvents !== "none" && +s.opacity > .05; }).map((e) => [(e.ariaLabel || e.textContent || "?").trim().slice(0, 16), e.getBoundingClientRect()]), out = [], small = [], over = [];
      for (const [n, q] of all) { const x = q.x + q.width / 2, y = q.y + q.height / 2; if (x < 0 || x > W || y < 0 || y > H) out.push(n); else if (Math.min(q.width, q.height) < 36) small.push(n + " " + Math.round(Math.min(q.width, q.height))); }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i][1], c = all[j][1], w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (w > 6 && h > 6) over.push(all[i][0] + "/" + all[j][0]); }
      const goal = document.querySelector("[data-goal]")?.getBoundingClientRect(); if (goal) for (const [n, q] of all) if (Math.min(q.right, goal.right) - Math.max(q.left, goal.left) > 2 && Math.min(q.bottom, goal.bottom) - Math.max(q.top, goal.top) > 6) over.push("goal/" + n);
      const cv = [...document.querySelectorAll("canvas")].map((e) => e.getBoundingClientRect()), glass = cv.reduce((m, q) => Math.max(m, Math.max(0, Math.min(q.right, W) - Math.max(q.left, 0)) * Math.max(0, Math.min(q.bottom, H) - Math.max(q.top, 0))), 0) / (W * H);
      return { out, small, over, glass: +glass.toFixed(2) }; }, [W, H]);
    const say = [r.out.length && "OUT " + r.out.join(","), r.small.length && "SMALL " + r.small.join(","), r.over.length && "OVER " + r.over.join(","), r.glass < .97 && "BARE " + r.glass].filter(Boolean).join(" · "); if (say) { bad++; console.log(id, say); }
    const f0 = mouse && await keysAndMouse(p, W, H); if (f0) { bad++; console.log(id, f0); }
    bar = await p.evaluate(() => { const e = document.querySelector("[data-ask]"); return e?.textContent.trim() || ""; });
    const f = await p.screenshot({ type: "jpeg", quality: 82 }); fs.writeFileSync(`${dir}/${id}.jpg`, f); shots.push([id, f]);
  }
  const cols = W > H ? 4 : 7, w = W > H ? 440 : 250, per = W > H ? 28 : 28, pg = await (await b.newContext({ viewport: { width: cols * (w + 6) + 6, height: 400 } })).newPage();
  for (let i = 0; i < shots.length; i += per) { await pg.setContent(`<body style="margin:0;background:#222;color:#fff;font:700 14px sans-serif;display:grid;gap:6px;padding:3px;grid-template-columns:repeat(${cols},${w}px)">` + shots.slice(i, i + per).map(([n, f]) => `<div>${n}<br><img width=${w} src="data:image/jpeg;base64,${f.toString("base64")}"></div>`).join("")); await pg.screenshot({ path: `${dir}/sheet-${i / per + 1}.jpg`, fullPage: true, type: "jpeg", quality: 82 }); }
  console.log(`${size}: ${shots.length} games, ${bad} with something to look at`); await b.close();
})().catch((e) => { console.log("FAIL", e.message.slice(0, 300)); process.exit(1); });
