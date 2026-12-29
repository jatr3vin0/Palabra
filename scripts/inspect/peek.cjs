// DOES A GAME SHOW ITS ANSWER BEFORE THE PLAYER ACTS? (owner, 26 Dec, Conecta: "it already drew the right answers")
//   node scripts/inspect/peek.cjs <p|l> <part>/<parts> [level] [seconds] [games]      env: QUEST_URL, PHOTO=<prefix> (both pictures at the worst moment), FAULT=1 (draws a ring around the right answer: the check must shout)
// The same game is played twice with the same dice and nobody touches it. The only difference: another word of the same board is the one asked for.
// A picture that only changes because it is now "the right one" (ring, arrow, glow, colour, line) gives the answer away.
//   answer = how much of the right answer looks different from the time it was a wrong one · others = the same for the answers that were wrong both times · board = anything else on the board that knows the answer
// "no question" = the game does not ask one word out of several (pairs, letters, trains): those are looked at by eye in ten.cjs.
const { chromium } = require("playwright"); const [, , O = "p", part = "0/1", LV = "2", SEC = "6", only] = process.argv, [a, n] = part.split("/").map(Number); const [W, H] = O === "p" ? [393, 750] : [741, 323];
const FAIR = { bandejas: "every customer orders another word, so another customer is served" }; // looked at by eye, both pictures
(async () => {
  const b = await chromium.launch(), page = async (flip) => {
    const x = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await x.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
    await p.addInitScript(() => {
      let vt = 1000, q = [], id = 0, s = 7; performance.now = () => vt; window.seed_ = (k) => { s = k; }; const D0 = 1767000000000, T0 = Date.now(); Date.now = () => (window.manual ? D0 + vt : D0 + Date.now0() - T0); 
      Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      window.requestAnimationFrame = (f) => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); }; window.clear_ = () => { vt = 100000; };
      window.frames_ = (k, dt = 33) => { while (k--) { vt += dt; const c = q; q = []; for (const [, f] of c) f(vt); } }; setInterval(() => { if (!window.manual) frames_(1, 16.7); }, 16);
      HTMLMediaElement.prototype.play = function () { let over = false; Object.defineProperty(this, "ended", { configurable: true, get: () => over }); /* heard to its end: voice.ts, lineHeard */ setTimeout(() => { this.dispatchEvent(new Event("playing")); setTimeout(() => { over = true; this.onended && this.onended(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 20); }, 2); return Promise.resolve(); };
    });
    await p.addInitScript("Date.now0=performance.timeOrigin?()=>performance.timeOrigin:Date.now");
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8150/"); await p.waitForFunction(() => window.__quest);
    await p.evaluate(([flip, fault]) => { const q = __quest; q.save().gender = "boy"; q.save().muted = true; q.closeAll(); for (let i = 0; i < 4; i++) q.learn(i); window.flip_ = flip; window.fault_ = fault; }, [flip, !!process.env.FAULT]); return p;
  };
  const [A, B] = await Promise.all([page(false), page(true)]); let games = (await A.evaluate(() => [...__quest.games])).filter((g) => g !== "examen"); games = only ? only.split(",") : games.filter((_, i) => i % n === a);
  const start = (p, id) => p.evaluate(async ([id, LV]) => {
    const q = __quest, c0 = q.session(); if (c0 && !c0.over) [...document.querySelectorAll("button")].find((e) => e.ariaLabel === "Salir")?.click(); manual = false; q.closeAll(); await new Promise((r) => setTimeout(r, 60)); manual = true; clear_(); seed_(11); window.asked_ = [];
    if (!window.proto_) { q.play("ladrillos", undefined, undefined, 2); const P = q.session().constructor.prototype, r0 = P.round; window.proto_ = P;
      P.round = function (k, o) { const r = r0.call(this, k, o); if (r.options.length > 1) { const i = r.options.findIndex((w) => w.id === r.target.id), w = flip_ ? r.options[(i + 1) % r.options.length] : r.target; this.cur = w; r.target = w; asked_.push([w.es, ...r.options.map((x) => x.es)]); } return r; };
      q.closeAll(); await new Promise((r) => setTimeout(r, 60)); clear_(); seed_(11); asked_.length = 0; }
    q.play(id, undefined, undefined, LV); for (let i = 0; i < 60 && q.ready && !q.ready(); i++) await new Promise((r) => setTimeout(r, 100));
    const big = () => [...document.querySelectorAll("canvas")].sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0]; for (let i = 0; i < 40; i++) { window.cv_ = big(); if (cv_ && cv_.width >= 300 && cv_.clientWidth) break; frames_(1); await new Promise((r) => setTimeout(r, 50)); }
    window.plate_ = fault_ ? (g, pl) => { if (pl.label !== asked_.at(-1)?.[0]) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = "#ff0"; g.lineWidth = 4; g.strokeRect(pl.x - pl.w / 2 - 2, pl.y - pl.h / 2 - 2, pl.w + 4, pl.h + 4); g.restore(); } : undefined;
  }, [id, +LV]);
  const step = (p) => p.evaluate(async () => { for (let i = 0; i < 5; i++) { frames_(1); if (i % 2) await new Promise((r) => setTimeout(r, 4)); } const w = 300, h = Math.round((300 * cv_.height) / cv_.width), u = window.u_ || (window.u_ = document.createElement("canvas")); u.width = w; u.height = h; const g = u.getContext("2d", { willReadFrequently: true }); g.drawImage(cv_, 0, 0, w, h); const k = w / cv_.width;
    const d = g.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 3); for (let i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; } let s = ""; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192));
    return { w, h, px: btoa(s), over: !!__quest.session()?.over, ask: asked_.at(-1) || null, plates: __quest.plates().map((p) => ({ l: p.label, x: p.x * k, y: p.y * k, w: p.w * k, h: p.h * k })) }; });
  let bad = 0;
  for (const id of games) {
    let best = null;
    for (let go = 0; go < 3 && (!best || best.shows); go++) try { // a timer that ticks a little later in one of the two gives another picture too: only what is seen three times counts
      await Promise.all([start(A, id), start(B, id)]); const sum = { answer: [0, 0], others: [0, 0], board: [0, 0], moved: 0, looks: 0 }; let worst = 0;
      for (let f = 0; f < (+SEC * 30) / 5; f++) {
        const [p, q] = await Promise.all([step(A), step(B)]); if (p.over || q.over) break; if (!p.ask || !q.ask || p.ask.slice(1).join() !== q.ask.slice(1).join() || p.ask[0] === q.ask[0]) continue;
        const P = Buffer.from(p.px, "base64"), Q = Buffer.from(q.px, "base64"), near = new Uint8Array(p.w * p.h), at = (i, j) => Math.abs(P[i] - Q[j]) + Math.abs(P[i + 1] - Q[j + 1]) + Math.abs(P[i + 2] - Q[j + 2]) > 70; let here = 0, any = false;
        for (const m of p.plates) { const o = q.plates.filter((x) => x.l === m.l).sort((x, y) => Math.hypot(x.x - m.x, x.y - m.y) - Math.hypot(y.x - m.x, y.y - m.y))[0]; if (!o) continue; any = true; const same = Math.hypot(o.x - m.x, o.y - m.y) < 1.5; if (!same) sum.moved++; const g = same ? 1.8 : 1.15, rw = Math.round((Math.max(m.w, 14) * g) / 2), rh = Math.round((Math.max(m.h, 14) * g) / 2); let c = 0, t = 0;
          for (let y = -rh; y <= rh; y++) for (let x = -rw; x <= rw; x++) { const X = Math.round(m.x) + x, Y = Math.round(m.y) + y, U = Math.round(o.x) + x, V = Math.round(o.y) + y; if (X < 0 || Y < 0 || X >= p.w || Y >= p.h || U < 0 || V < 0 || U >= p.w || V >= p.h) continue; near[Y * p.w + X] = 1; t++; if (at((Y * p.w + X) * 3, (V * p.w + U) * 3)) c++; }
          if (!t) continue; const key = m.l === p.ask[0] || m.l === q.ask[0] ? "answer" : "others"; sum[key][0] += c / t; sum[key][1]++; if (key === "answer") here = Math.max(here, c / t); }
        if (any && !sum.moved) { let c = 0; for (let i = 0; i < near.length; i++) if (!near[i] && at(i * 3, i * 3)) c++; sum.board[0] += c / near.length; sum.board[1]++; here = Math.max(here, c / near.length); }
        if (any) sum.looks++; if (process.env.PHOTO && here > worst) { worst = here; const s = await Promise.all([A.screenshot(), B.screenshot()]); s.forEach((x, i) => require("fs").writeFileSync(`${process.env.PHOTO}-${O}-${id}-${i}.png`, x)); }
      }
      const v = (k) => (sum[k][1] ? (100 * sum[k][0]) / sum[k][1] : 0), an = v("answer"), ot = v("others"), bo = v("board"), shows = sum.looks > 2 && (an > 3 * ot + 2 || bo > 0.6);
      const text = id.padEnd(12) + " " + (!sum.looks ? "no question with a board (look by eye)" : `answer ${an.toFixed(1)}% · others ${ot.toFixed(1)}% · board ${bo.toFixed(2)}% · looks ${sum.looks}${sum.moved ? " · other places " + sum.moved : ""}${shows ? "   SHOWS THE ANSWER?" : ""}`);
      if (!best || (an + bo < best.k)) best = { k: an + bo, shows, text };
    } catch (e) { best ??= { k: 1e9, shows: true, text: id.padEnd(12) + " FAIL " + e.message.slice(0, 160) }; }
    if (best.shows && FAIR[id]) { best.shows = false; best.text += "   (fair: " + FAIR[id] + ")"; }
    if (best.shows) bad++; console.log(best.text);
  }
  const errs = [...new Set([...A.errs, ...B.errs])]; console.log(`${games.length} games, ${bad} to look at`, errs.slice(0, 3).join(" | ")); await b.close();
})();
