// The opening lesson must go on whatever happens to the sound: a line that never starts, never ends, is refused, or is not there.
// Touches only what a finger can touch. QUEST_URL=... node scripts/inspect/silent-lesson.cjs
const { chromium } = require("playwright");
const CASES = {
  "sound as usual": () => {},
  "never starts": () => { HTMLMediaElement.prototype.play = function () { return new Promise(() => {}); }; },
  "refused": () => { HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException("no", "NotAllowedError")); }; },
  "never ends": () => { const a = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, ...r) { return this instanceof HTMLMediaElement && t === "ended" ? undefined : a.call(this, t, ...r); };
    Object.defineProperty(HTMLMediaElement.prototype, "onended", { get() { return null; }, set() {}, configurable: true }); },
  "recording missing": "404",
  // A second tap on the old arrow in the very instant the lesson goes on to the next one (found 28 Dec: the hero ran the wrong way for ever).
  "double tap at the change": () => { const again = (f) => (...a) => { const was = document.querySelector("[data-meet=basics]"); f(...a); if (was) for (const n of ["derecha", "izquierda"]) for (const e of ["pointerdown", "pointerup"]) document.querySelector(`[data-meet=basics] [aria-label="${n}"]`)?.dispatchEvent(new PointerEvent(e, { bubbles: true, pointerType: "touch" })); };
    for (const k of ["setTimeout", "setInterval"]) { const o = window[k]; window[k] = (f, ms, ...r) => o.call(window, typeof f === "function" && ms !== 0 ? again(f) : f, ms, ...r); } },
  // A small child with all ten fingers: every button of the lesson, in the instant after every change (never the way out).
  "all fingers at every change": () => { let n = 0; const again = (f) => (...a) => { f(...a); const m = document.querySelector("[data-meet]"); if (!m || ++n % 3) return; for (const b of [...m.querySelectorAll("button,[role=button]")]) if (!/Salir|Saltar/.test(b.getAttribute("aria-label") || "")) { for (const e of ["pointerdown", "pointerup"]) b.dispatchEvent(new PointerEvent(e, { bubbles: true, pointerType: "touch" })); b.click(); } };
    const o = window.setTimeout; window.setTimeout = (f, ms, ...r) => o.call(window, typeof f === "function" && ms > 60 ? again(f) : f, ms, ...r); },
};
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let bad = 0, tried = 0;
  for (const [name, how] of Object.entries(CASES)) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue; tried++;
    for (const [what, k] of [["first road", 0], ["road 7", 6]]) {
      const x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), p = await x.newPage();
      await p.addInitScript(() => { window.__sounded = 0; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { if (/voice-clips/.test(this.src)) this.addEventListener("ended", () => window.__sounded++, { once: true }); return play.apply(this, a); }; }); // what the browser really played to the end
      if (how === "404") await p.route(/voice-clips\/.*\.mp3/, (r) => r.fulfill({ status: 404, body: "" })); else await p.addInitScript(how);
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest, null, { timeout: 60000 }); await p.touchscreen.tap(9, 9);
      const old = await p.evaluate((k) => { const q = window.__quest, s = q.save(); s.gender = "boy"; s.route = k; q.closeAll(); const o = window.__path; window.__old = o; q.path(k, false); return !!o; }, k);
      const t0 = Date.now(), seen = []; let last = Date.now(), worst = 0, stuck = "";
      for (;;) {
        const s = await p.evaluate(() => {
          if (window.__path && window.__path !== window.__old) return { done: true };
          const m = document.querySelector("[data-meet]"); if (!m) return { none: true };
          const n = m.dataset.now || m.querySelector("[data-now]")?.dataset.now || "", kind = m.dataset.meet; let el = null;
          if (kind === "basics") el = m.querySelector(`[aria-label="${n}"]`);
          else if (kind === "see") el = m.querySelector("[data-word]");
          else if (kind === "recap" || kind === "find") el = [...m.querySelectorAll("[data-match],[data-find]")].find((e) => (e.dataset.match ?? e.dataset.find) === n);
          el ||= [...m.querySelectorAll("button")].find((e) => /jugar|play|go/i.test(e.getAttribute("aria-label") || e.textContent)) || [...m.querySelectorAll("button")].pop();
          const r = el?.getBoundingClientRect(); return { at: kind + ">" + n, x: r ? r.x + r.width / 2 : 0, y: r ? r.y + r.height / 2 : 0 };
        });
        if (s.done) break;
        if (s.at && s.at !== seen[seen.length - 1]) { worst = Math.max(worst, Date.now() - last); last = Date.now(); seen.push(s.at); }
        if (Date.now() - last > 45000) { stuck = s.at || "no lesson"; break; }
        if (s.x) await p.touchscreen.tap(s.x, s.y);
        await p.waitForTimeout(500);
      }
      // "Sound as usual" must really have been heard: without the list of recordings the lesson went on as well, in silence, and this check said "ok" (29 Dec 2026).
      if (!stuck && name === "sound as usual" && !(await p.evaluate(() => window.__sounded))) stuck = "no recording was played";
      if (stuck) bad++;
      console.log(stuck ? "STUCK" : "ok", "|", name, "|", what, "|", seen.length, "steps in", Math.round((Date.now() - t0) / 1000), "s | longest wait", (worst / 1000).toFixed(1), "s", stuck ? "| at " + stuck : "");
      await x.close();
    }
  }
  if (!tried) console.log("nothing checked: no case is called", process.env.ONLY);
  await b.close(); process.exit(bad || !tried ? 1 : 0);
})();
