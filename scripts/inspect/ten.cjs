// THE TEN LEVELS SIDE BY SIDE, and what is heard in them.
//   QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/ten.cjs <game> <p|l> <folder>
// → <folder>/<game>-<p|l>.jpg : left picture of a pair = 3 seconds after the start, right one = after about 14 seconds of play by the game's own solver.
// Printed for each level: every sound with how often it was played (note, harp = the right answer, thud + wrong = a wrong one, both from the engine). "FAST" = one sound more than 8 times in a second.
// The solver never makes a mistake and is never hit: the sounds of a hit, a fall, a loss must be listened to in your own play (__quest.sounds holds {name, at}).
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const [, , id, o = "p", dir = "."] = process.argv, L = o === "l", [W, H] = L ? [741, 323] : [393, 750]; fs.mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--ignore-gpu-blocklist"] }), shots = [], lines = [];
  const part = async (levels) => {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage(); p.on("pageerror", (e) => console.log("ERR", id, e.message.slice(0, 200)));
    // the clock is ours: a slow computer sees the same game as a fast one
    await p.addInitScript(() => { let vt = 1000, q = [], n = 0; performance.now = () => vt; window.requestAnimationFrame = (f) => { q.push([++n, f]); return n; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); }; window.frames_ = (k) => { while (k--) { vt += 16.7; const c = q; q = []; for (const [, f] of c) f(vt); } }; setInterval(() => { if (!window.manual) window.frames_(1); }, 16);
      HTMLMediaElement.prototype.play = function () { let over = false; Object.defineProperty(this, "ended", { configurable: true, get: () => over }); /* heard to its end: voice.ts, lineHeard */ setTimeout(() => { this.dispatchEvent(new Event("playing")); setTimeout(() => { over = true; this.onended && this.onended(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 20); }, 2); return Promise.resolve(); }; }); // the voice is over at once
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/"); await p.waitForFunction(() => window.__quest); await p.touchscreen.tap(W / 2, H - 6); /* the first touch opens the sound of a phone */ await p.evaluate(() => { __quest.closeAll(); for (let i = 0; i < 4; i++) __quest.learn(i); });
    for (const l of levels) {
      await p.evaluate(() => { window.manual = false; });
      await p.evaluate(([id, l]) => { const q = __quest; q.closeAll(); q.save().gender = l % 2 ? "boy" : "girl"; if (id === "aventura") q.pickLevel(Math.floor((l - 1) / 4), (l - 1) % 4); else q.play(id, undefined, undefined, l); }, [id, l]);
      await p.waitForFunction(() => __quest.session() && (!__quest.ready || __quest.ready()), null, { timeout: 15000 }).catch(() => {}); await p.evaluate(async () => { __quest.sounds.length = 0; window.manual = true; for (let i = 0; i < 36; i++) { frames_(5); await new Promise((r) => setTimeout(r, 12)); } });
      const one = await p.screenshot({ type: "jpeg", quality: 80 });
      await p.evaluate(async () => { for (let k = 0; k < 165; k++) { const c = __quest.session(); if (!c || c.over) break; if (k % 2 === 0) try { if (c.scene.listening?.()) { const n = __quest.sounds.length; c.scene.resume(); __quest.sounds.length = n; } /* the game waits for a first touch at every word */ c.scene.solve?.(); } catch { /* not every moment can be solved */ } frames_(4); await new Promise((r) => setTimeout(r, 12)); } });
      shots[l] = [one, await p.screenshot({ type: "jpeg", quality: 80 })];
      lines[l] = await p.evaluate(() => { const n = {}, at = {}, fast = new Set(); for (const s of __quest.sounds) { n[s.name] = (n[s.name] || 0) + 1; (at[s.name] ??= []).push(s.at); } for (const k in at) at[k].forEach((t, i) => { if (at[k][i + 8] - t < 1000) fast.add(k); }); return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ") + (fast.size ? "   FAST: " + [...fast].join(" ") : ""); });
    }
    await p.context().close();
  };
  await Promise.all([[1, 4, 7, 10], [2, 5, 8], [3, 6, 9]].map(part));
  const w = L ? 480 : 200, page = await (await b.newContext({ viewport: { width: L ? w * 4 + 50 : w * 10 + 120, height: 400 }, deviceScaleFactor: 1 })).newPage(), img = (x) => `<img width=${w} src="data:image/jpeg;base64,${x.toString("base64")}">`;
  await page.setContent(`<body style="margin:0;background:#222;color:#fff;font:700 18px sans-serif;display:grid;gap:10px;padding:5px;grid-template-columns:repeat(${L ? 2 : 5},max-content)">` + shots.slice(1).map((s, i) => `<div>${id} ${i + 1}<div style="display:flex;gap:4px">${img(s[0])}${img(s[1])}</div></div>`).join(""));
  const out = path.join(dir, `${id}-${o}.jpg`); await page.screenshot({ path: out, fullPage: true, type: "jpeg", quality: 82 }); lines.slice(1).forEach((t, i) => console.log(`${id} ${i + 1}: ${t}`)); console.log("→", out); await b.close();
})();
