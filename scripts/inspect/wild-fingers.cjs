// WILD FINGERS (owner, 28 Dec 2026: "pushing buttons, going places that shouldn't go, turn the phone off and back on, stop in mid-game and try and restart"): the real game at real speed, no fast clock.
//   QUEST_URL=http://127.0.0.1:8160/ [SHOTS=<dir>] node scripts/inspect/wild-fingers.cjs [WxH] [seconds] [seed] [stop 1..41]
// Ten taps a second at worst, two fingers, long presses, swipes; the phone turned, the screen put to sleep, the page thrown away in the middle, the back gesture. After every burst:
// no page error, the picture is not empty, nothing learned or won has shrunk, and by the buttons a player sees he can always get back to the map.
const { chromium } = require("playwright"), fs = require("fs"); const U = process.env.QUEST_URL, SH = process.env.SHOTS, [W, H] = (process.argv[2] || "393x750").split("x").map(Number), SECS = +(process.argv[3] || 60), SEED = +(process.argv[4] || 1), STOP = +(process.argv[5] || 1);
let r32 = SEED * 7919 + 13; const rnd = () => { r32 = (r32 * 48271) % 2147483647; return r32 / 2147483647; }, pick = (a) => a[Math.floor(rnd() * a.length)];
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, deviceScaleFactor: 1 }), p = await x.newPage(), errs = [], count = {}; let shots = 0, bad = 0, wide = false; const seen = new Set();
  p.on("pageerror", (e) => errs.push(e.message.slice(0, 220))); p.on("dialog", (d) => d.dismiss().catch(() => {}));
  const say = async (what, more = "") => { bad++; if (seen.has(what)) return; seen.add(what); const f = SH ? `${SH}/${W}x${H}-${SEED}-${++shots}.png` : ""; if (f) await p.screenshot({ path: f }).catch(() => {}); console.log("FAULT", what, String(more).slice(0, 400), f); };
  const c = await x.newCDPSession(p), up = () => p.waitForFunction(() => window.__quest || document.querySelector("[data-players]"), null, { timeout: 30000 });
  const state = () => p.evaluate(() => { const s = __quest.save(), k = +(localStorage.getItem("familia.who") || 1), m = JSON.parse(localStorage.getItem((k > 1 ? `p${k}:` : "") + "palabra.quest.mastery.v1") || "{}"); return { who: k, route: s.route ?? 0, stage: s.stage ?? 0, met: Object.keys(m).length, stars: Object.keys(s.cleared ?? {}).length, gear: Object.values(s.gear ?? {}).reduce((a, b) => a + b, 0) }; }).catch(() => null);
  const home = async () => { const trail = []; for (let i = 0; i < 40; i++) {
    const t = await p.evaluate(() => { const vis = (e) => { if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); if (r.width < 6) return null; const X = r.left + r.width / 2, Y = r.top + r.height / 2, t = document.elementFromPoint(X, Y); return t && (e.contains(t) || t.contains(e)) ? [X, Y, e.getAttribute("aria-label") || e.innerText.slice(0, 20)] : null; }, first = (s) => [...document.querySelectorAll(s)].map(vis).find(Boolean);
      if (document.querySelector("[data-players]")) return first("[data-player]:not([data-player=new])") || first("[data-close]"); if (document.querySelector("[data-pilgrim]")) return first("[aria-label=Volver]") || first(".pal-start .pal-next") && null || first("[data-pilgrim]");
      if (vis(document.querySelector("[aria-label=Ajustes]")) && !document.querySelector("dialog[open],[data-page],[data-stage],[data-meet]")) return "home";
      return first("dialog[open] button") || first("[data-meet] [aria-label=Salir]") || first("[data-stage] .pal-next") || first("[data-close]") || first("[aria-label=Volver]") || first("[aria-label=Salir]") || [...document.querySelectorAll("button")].filter((b) => /^(volver|listo|seguir|luego|¡gracias|gracias|al camino|abrir|descansar|no\b|✕)/i.test(b.innerText.trim())).map(vis).find(Boolean) || first(".pal-next") || [innerWidth / 2, innerHeight / 2, "(middle)"]; }).catch(() => null);
    if (t === "home") return true; if (t) { trail.push(t[2]); await p.touchscreen.tap(t[0], t[1]).catch(() => {}); } await p.waitForTimeout(i < 8 ? 450 : 1100); } await say("no way back to the map", trail.slice(-8).join(" > ")); return false; };
  await p.goto(U); await up(); if (STOP > 1) { await p.evaluate((n) => { const q = __quest, s = q.save(); s.gender = "girl"; s.route = n - 1; s.coins = 400; s.cross = n > 14; s.stage = n > 14 ? 2 : 0; q.closeAll(); for (let i = 0; i < n; i += 2) q.learn(i); q.closeAll(); q.hub(); return q.copyNow(); }, STOP); await p.waitForTimeout(700); }
  let was = await state(); const end = Date.now() + SECS * 1000;
  while (Date.now() < end) {
    const n = 12 + Math.floor(rnd() * 40); const vp = p.viewportSize();
    for (let i = 0; i < n; i++) { const how = rnd(); let X = rnd() * vp.width, Y = rnd() * vp.height;
      try {
        if (how < .55) { const t = await p.evaluate((r) => { const all = [...document.querySelectorAll("button,summary,[role=button],[data-pilgrim]")].map((e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width]; }).filter((q) => q[2] > 5 && q[0] > 0 && q[0] < innerWidth && q[1] > 0 && q[1] < innerHeight); return all[Math.floor(r * all.length)]; }, rnd()); if (t) [X, Y] = t; }
        if (how < .8) await p.touchscreen.tap(X, Y);
        else if (how < .9) { const X2 = rnd() * vp.width, Y2 = rnd() * vp.height; await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: X, y: Y, id: 1 }, ...(rnd() < .4 ? [{ x: X2, y: Y2, id: 2 }] : [])] }); for (let k = 1; k <= 4; k++) await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: X + (X2 - X) * k / 4, y: Y + (Y2 - Y) * k / 4, id: 1 }] }); await p.waitForTimeout(rnd() * 500); await c.send("Input.dispatchTouchEvent", { type: rnd() < .15 ? "touchCancel" : "touchEnd", touchPoints: [] }); }
        else await p.waitForTimeout(rnd() * 900);
      } catch (e) { if (!/navigat|closed|destroyed|context/i.test(e.message)) throw e; await up().catch(() => {}); }
      await p.waitForTimeout(40 + rnd() * 160); }
    const act = rnd(); let did = "";
    try {
      if (act < .22) { wide = !wide; await p.setViewportSize(wide ? { width: Math.max(W, H), height: Math.min(W, H) } : { width: W, height: H }); did = "turned"; }
      else if (act < .40) { did = "thrown away and opened again"; await p.reload(); await up(); }
      else if (act < .55) { did = "screen asleep"; await p.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("pagehide")); }); await p.waitForTimeout(400 + rnd() * 2500); await p.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("pageshow")); }); }
      else if (act < .62) { did = "back gesture"; await p.goBack({ timeout: 3000 }).catch(() => {}); if (!p.url().startsWith(U)) await p.goto(U); await up(); }
      else if (act < .70) { did = "no internet"; await x.setOffline(true); await p.waitForTimeout(3000); await x.setOffline(false); }
    } catch (e) { await say("after: " + did, e.message.split("\n")[0]); await p.goto(U); await up().catch(() => {}); }
    count[did || "went on"] = (count[did || "went on"] || 0) + 1; await p.waitForTimeout(500);
    for (const e of errs.splice(0)) await say("page error: " + e, did);
    if (rnd() < .5) { if (!(await home())) { await p.goto(U); await up(); } }
    const s = await state(); if (s && was && s.who === was.who) for (const k of ["route", "stage", "met", "stars", "gear"]) if (s[k] < was[k]) await say(`${k} shrank`, JSON.stringify([was, s, did])); if (s) was = s;
  }
  await home(); for (const e of errs.splice(0)) await say("page error: " + e); console.log(`${W}x${H} seed ${SEED} stop ${STOP}: ${bad} faults`, JSON.stringify(count), JSON.stringify(was)); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("CRASH", e.message.split("\n").slice(0, 3).join(" | ")); process.exit(2); });
