// ONE YEAR WITH A FAMILY (owner, 28 Dec 2026): five players of different ages on three phones, from the first stop to the Celestial City.
//   QUEST_URL=http://127.0.0.1:8160/ OUT=<dir> node scripts/inspect/family-year.cjs <A|B|C> [days] [first day]
// The phone's clock runs fast; everything else is the real game: pages are opened, closed and killed, every button is touched where a finger would touch it (a covered button is a finding),
// the games are steered through their own pads by scripts/qa/game-contract.cjs with the mistakes, slips and pauses of each age, the roads are walked by the slow thumb of road-walk.cjs, which sees only the lit buttons, the painted pictures and the voice, with the wrong answers of each age.
// After every visit the saved progress is compared with the one before: nothing may shrink, double, or belong to somebody else.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const { play } = require("../qa/game-contract.cjs"), { thumb } = require("./road-walk.cjs"), fair = require("./road-fair.cjs").install;
const VOICES = {}; for (const v of Object.values(require(path.resolve(__dirname, "../../public/voice-clips/manifest.json")).clips)) for (const [line, file] of Object.entries(v)) VOICES[file] = line;
const U = process.env.QUEST_URL, OUT = process.env.OUT, DAY = 864e5;
const START = Date.UTC(2027, 0, 9, 15);
/** day: chance that he plays on a normal day; min: minutes; err: how often a word he does not know yet is taken wrong; keep: how well words stay; slip: how often the thumb does something else;
 *  wander: touches things that are not next; quit: runs away in the middle; dead: the phone goes off without a goodbye; hasty: how often he taps a card of the lesson before the word was said (such a tap is a guess and never counts as learned) */
const WHO = {
  five:  { sign: "león",    who: "girl", day: .55, min: [4, 9],   err: .55, keep: .75, slip: .16, wander: .30, quit: .16, dead: .30, turn: .10, read: 0, hasty: .15 },
  adult: { sign: "caballo", who: "boy",  day: .85, min: [12, 20], err: .30, keep: .95, slip: .04, wander: .06, quit: .02, dead: .03, turn: .03, read: 1, parent: true, hasty: .02 },
  six:   { sign: "león",    who: "boy",  day: .60, min: [6, 13],  err: .48, keep: .80, slip: .13, wander: .28, quit: .12, dead: .20, turn: .30, read: .3, double: .5, shop: .30, hasty: .12 },
  teen:  { sign: "perro",   who: "girl", day: .38, min: [10, 28], err: .25, keep: .85, slip: .02, wander: .10, quit: .10, dead: .10, turn: .05, read: 1, skip: true, away: [[40, 22], [150, 34], [260, 21]], hasty: .05 },
  eight: { sign: "león",    who: "boy",  day: .72, min: [10, 22], err: .36, keep: .88, slip: .06, wander: .14, quit: .06, dead: .12, turn: .12, read: .9, again: true, hasty: .06 },
};
const PHONE = { A: { size: [430, 790], wide: [860, 370], who: ["five", "adult"] }, B: { size: [360, 640], wide: [640, 320], who: ["six", "teen"] }, C: { size: [375, 560], wide: [667, 331], who: ["eight"] } };

/** Runs in the page before the game: a clock we turn, a voice that ends in that clock, and hands. */
function hands(voices) {
  const T = +(sessionStorage.getItem("T0") || 0) || Date.now(); let vt = 0, n = 0; const Real = Date, real = window.setTimeout.bind(window), q = new Map();
  let seed = (+(sessionStorage.getItem("seed") || 7) >>> 0) || 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = rnd; window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(T + vt); } static now() { return T + vt; } };
  performance.now = () => 1000 + vt; let frames = new Map();
  window.requestAnimationFrame = (f) => (frames.set(++n, f), n); window.cancelAnimationFrame = (i) => { frames.delete(i); };
  window.setTimeout = (f, ms = 0, ...a) => (q.set(++n, { at: vt + Math.max(0, ms || 0), f, a }), n); window.clearTimeout = (i) => { q.delete(i); };
  window.setInterval = (f, ms, ...a) => (q.set(++n, { at: vt + ms, f, a, every: Math.max(20, ms) }), n); window.clearInterval = (i) => { q.delete(i); };
  const due = () => { for (const [i, t] of [...q]) if (t.at <= vt && q.has(i)) { if (t.every) t.at = vt + t.every; else q.delete(i); try { if (typeof t.f === "function") t.f(...t.a); } catch (e) { real(() => { throw e; }); } } };
  const errs = (window.errs_ = []); window.addEventListener("error", (e) => errs.push(String(e.message).slice(0, 200))); window.addEventListener("unhandledrejection", (e) => { const m = String(e.reason?.message ?? e.reason); if (!/NotAllowed|aborted|play\(\)/i.test(m)) errs.push("promise " + m.slice(0, 200)); });
  window.timeline = []; window.noise = []; window.F = 0; window.progressAt = 0; const cap = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = function (n) { try { cap.call(this, n); } catch { /* our finger is not a real one */ } };
  HTMLMediaElement.prototype.play = function () { let over = false; Object.defineProperty(this, "ended", { configurable: true, get: () => over }); /* heard to its end: voice.ts, lineHeard */ let began = -1; Object.defineProperty(this, "currentTime", { configurable: true, get: () => (began < 0 ? 0 : Math.min(.7, (vt - began) / 1000)), set: () => {} }); /* a word that is just being said is heard (a tap then is no guess) */ const line = voices[decodeURIComponent(this.src.split("?")[0].split("/voice-clips/")[1] ?? "")]; if (line) { timeline.push([1000 + vt, "start", line]); if (timeline.length > 400) timeline.splice(0, 200); } window.setTimeout(() => { began = vt; this.dispatchEvent(new Event("playing")); window.setTimeout(() => { over = true; this.onended?.(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 700); }, 10); return Promise.resolve(); };
  for (const m of ["drawImage", "fillText", "strokeText", "stroke", "fill", "fillRect"]) { const pr = CanvasRenderingContext2D.prototype, d = pr[m]; pr[m] = function (...a) { if (!window.thin || !this.canvas.isConnected || this.canvas.width < 300) return d.apply(this, a); }; }
  class Mute { constructor() { throw new Error("no sound in the test"); } } window.AudioContext = window.webkitAudioContext = Mute;
  const F = (window.fam = { rnd, vt: () => vt });
  let road0; Object.defineProperty(window, "__path", { configurable: true, get: () => road0, set: (v) => { road0 = v; (window.lastTaps ??= []).push([Math.round(vt), "ROAD BEGINS " + document.querySelectorAll("[data-path]").length]); } });
  const beat = (ms) => { vt += ms; due(); const b = frames; frames = new Map(); for (const f of b.values()) f(1000 + vt); };
  F.beat = beat; const pipe = new MessageChannel(), waiting = []; pipe.port1.onmessage = () => waiting.shift()?.(); F.breathe = (ms = 0) => new Promise((r) => { if (ms) real(r, ms); else { waiting.push(r); pipe.port2.postMessage(0); } }); // the page redraws its buttons only when we stop for a moment
  F.run = async (ms) => { const end = vt + ms; let i = 0; while (vt < end) { window.thin = end - vt > 80; beat(33); if (++i % 6 === 0) await F.breathe(); } window.thin = false; await F.breathe(1); };
  F.seen = (el) => { const r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 6) return null; const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = r.top + r.height / 2; if (y < 0 || y > innerHeight || r.left > innerWidth || r.right < 0) return null; const top = document.elementFromPoint(x, y); return top && (el.contains(top) || top.contains(el) && getComputedStyle(el).pointerEvents === "none") ? { x, y, top } : null; };
  F.tapAt = (x, y) => { const el = document.elementFromPoint(x, y); if (!el) return null; const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 5, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 }; el.dispatchEvent(new PointerEvent("pointerdown", o)); el.dispatchEvent(new PointerEvent("pointerup", { ...o, buttons: 0 })); const b = el.closest("button,summary,a,[role=button]") ?? el; (window.lastTaps ??= []).push([Math.round(vt), b.getAttribute("aria-label") || b.tagName]); if (window.lastTaps.length > 40) window.lastTaps.splice(0, 20); if (!b.disabled) el.dispatchEvent(new MouseEvent("click", o)); return b; };
  F.tap = (sel) => { const els = typeof sel === "string" ? [...document.querySelectorAll(sel)] : [sel]; for (const el of els) { const s = !el.disabled && F.seen(el); if (s) { F.tapAt(s.x, s.y); if (F.double && rnd() < F.double) { const again = document.elementFromPoint(s.x, s.y); if (again) F.tapAt(s.x, s.y); } return el; } } return null; };
  /** hears the word that is asked now, to the first syllables, and thinks for a moment. The robot once tapped before a word was said: in a whole year almost nothing counted as learned, and nobody noticed (30 Dec 2026) */
  let tapped = -1; F.listen = async (now, hasty) => { const same = () => document.querySelector("[data-meet]")?.dataset.now === now; if (rnd() >= hasty) for (const from = vt; vt - from < 5200;) { if (!same()) return false; const last = timeline.findLast((x) => x[1] === "start"); if (last && last[0] - 1000 > tapped && last[2].toLowerCase() === now.toLowerCase() && vt - (last[0] - 1000) > 380) break; await F.run(66); } if (!same()) return false; tapped = vt; return true; };
  F.name = (b) => (b.getAttribute("aria-label") || b.dataset.line || b.innerText || b.dataset.option || "?").replace(/\s+/g, " ").trim().slice(0, 40);
  F.where = () => { const d = document; if (!d.body) return 'boot'; if (d.querySelector("[data-players]")) return "players"; if (d.querySelector("[data-pilgrim]")) return "title"; if (d.querySelector("[data-meet]")) return "meet"; if (d.querySelector("[data-path]")) return window.__path && window.__path !== window.oldPath && window.__path.run.debug().s ? "road" : "loading"; const s = window.__quest?.session?.(); if (s && !s.over && d.querySelector("[data-goal]")) return "game"; if (d.querySelector("[data-stage]")) return "stage:" + d.querySelector("[data-stage]").dataset.stage; if (d.querySelector("[data-page],.pal-veil,.pal-card,dialog[open]")) return "page"; if (d.querySelector("[aria-label='Ajustes']")) return "hub"; return d.body.dataset.screen && d.body.dataset.screen !== "boot" ? "between" : "boot"; };
  F.state = () => { const s = __quest.save(), g = (k) => { try { const p = +(localStorage.getItem("familia.who") || 1); return JSON.parse(localStorage.getItem((p > 1 ? `p${p}:` : "") + k) || "{}"); } catch { return { damaged: 1 }; } }, m = g("palabra.quest.mastery.v1"), e = g("palabra.quest.engage.v1"), cards = Object.values(m); let size = 0; for (const k of Object.keys(localStorage)) size += k.length + localStorage.getItem(k).length;
    return { waiting: Object.entries(m).filter(([, c]) => c.parked).map(([k, c]) => k + (c.parkedAt ?? "")).slice(0, 12), gender: s.gender, coins: s.coins, route: s.route ?? 0, stage: s.stage, stars: Object.keys(s.cleared ?? {}).length, starSum: Object.values(s.cleared ?? {}).reduce((a, b) => a + b, 0), gear: Object.values(s.gear ?? {}).reduce((a, b) => a + b, 0), stops: Object.values(s.stops ?? {}).reduce((a, b) => a + b, 0), met: cards.length, right: cards.reduce((a, c) => a + (c.right || 0), 0), wrong: cards.reduce((a, c) => a + (c.wrong || 0), 0), boxes: cards.reduce((a, c) => (a[c.parked ? 8 : c.box]++, a), Array(9).fill(0)).join(" "), firm: cards.filter((c) => c.box >= 3).length, strong: cards.filter((c) => c.box >= 5).length, album: Object.values(e.words ?? {}).filter((x) => x.col).length, days: e.days ?? 0, miles: Math.round(e.milesTotal ?? 0), weeks: e.ws?.n ?? 0, chests: e.chestsOpened ?? 0, pin: !!localStorage.getItem("familia.pin"), size }; };
}
/** The way this player plays a game or answers a road: known words mostly right, new and forgotten ones often wrong; the thumb slips. */
function mind(P) {
  const F = window.fam, q = __quest, mem = () => { const p = +(localStorage.getItem("familia.who") || 1); try { return JSON.parse(localStorage.getItem((p > 1 ? `p${p}:` : "") + "palabra.quest.mastery.v1") || "{}"); } catch { return {}; } }; let cards = mem();
  F.fresh = () => { cards = mem(); };
  F.misses = (w) => { const c = cards[w?.id]; let k = c ? Math.min(1, ((c.right || 0) + 1) / 4) : 0; if (c?.last) { const d = (Date.now() - c.last) / 864e5; if (d > 3) k *= Math.pow(P.keep, Math.log2(d / 3) + 1); } return F.rnd() < P.err * (1 - k) + .03; };
  F.missesEs = (es) => { const c = Object.entries(cards).find(([, c]) => c.lesson?.includes(es)); return F.misses(c && { id: c[0] }); };
  let slip = 0, wild = null, steps = 0, end = Infinity, told = null, choice = 0; F.double = P.double || 0;
  window.family = {
    open: () => F.open(), done: (s) => { end = s; steps = 0; slip = 0; told = null; },
    pick: (t, options, c) => { const key = c.cur?.es + "|" + c.progress + "|" + (c.correct + c.wrong); if (key !== told) { told = key; choice = (c.pack?.sentences.length ? (() => { const ps = c.pack.forms.get(c.cur?.es) ?? []; return ps.filter((w) => F.misses(w)).length > ps.length / 3; })() : (c.curMode === "p2w" && F.rnd() > P.read) || F.misses(options?.[t])) && options?.length > 1 ? (t + 1 + Math.floor(F.rnd() * (options.length - 1))) % options.length : t; } return choice < 0 ? t : choice; },
    thumb: (x, y, a) => { if (slip > 0) return [...wild]; return [x, y, a]; }, numb: () => slip > 0,
    step: () => { steps++; F.beat(1000 / 60); if (slip > 0) slip--; else if (F.rnd() < P.slip / 60) { slip = 8 + Math.floor(F.rnd() * 26); wild = [Math.floor(F.rnd() * 3) - 1, Math.floor(F.rnd() * 3) - 1, F.rnd() < .3]; } return steps >= end; },
  };
}
/** An exam: hears or reads the question, thinks two to six seconds, taps an answer. How often he is right hangs on what he knows. */
function exam(n) {
  const F = window.fam, c = __quest.session(), sc = c.scene, last = c.goal; let f = 0, next = 120, stop = 0, was = -1, still = 0; window.family.done(n);
  for (; !c.over && f < 60 * 1200; f++) {
    if (window.family.step()) { stop = 1; break; }
    if (c.correcting) { c.advanceCorrection(1 / 60); continue; } c.tick(1 / 60); sc.update(1 / 60); const d = sc.dbg(); if (d.i !== was) { was = d.i; still = f; } if (f - still > 60 * 30) break; if (f < next) continue;
    const p = sc.solve(); if (!p) { next = f + 10; continue; }
    const S = __quest.save(), k = Math.min(.95, .35 + (S.route ?? 0) / 60); if (F.rnd() > k) p.y = p.y > 780 ? p.y - 118 : p.y + 118;
    sc.down(p); sc.up?.(); next = f + 60 * (2 + F.rnd() * 4);
  }
  return { ...(stop ? { left: true } : {}), win: c.endWin === true, ended: c.over, progress: c.progress, goal: last, right: c.correct, wrong: c.wrong, seconds: Math.round(f / 60), at: sc.dbg() };
}
async function road({ err, stop, seed }) {
  const mine = window.__path, Fm = window.fam, { run, link } = mine, d = run.debug(), t0 = Fm.vt(), host = link.config.host, heard = host.heard;
  host.heard = (name, ...a) => { noise.push([F, name]); heard(name, ...a); }; window.slipRate = err; window.F = 0; window.progressAt = 0; let stuck = 0, knocked = 0;
  const out = (o) => { const w = window.stopWalk(); window.thin = false; window.oldPath = window.__path; return { road: link.config.stretch + 1, won: !!d.s.done && d.s.lives > 0, lives: d.s.lives, asked: w.attempts.length, wrong: w.attempts.filter((a) => a[3] !== "match").length, seconds: Math.round((Fm.vt() - t0) / 1000), where: [d.s.n, d.s.phase], knocked, doves: d.s.doves, ...o }; };
  for (let f = 0; f < 14000; f++) {
    window.F++; if (window.immortal) { d.s.lives = 4; d.s.answerHearts = 4; } if (window.knocks && d.game.footing && window.F % 130 === 129 && d.s.ground && !d.s.picking && !d.s.delay && !d.s.travel && !d.s.ladder && !d.s.water && d.s.y > .9 && Fm.rnd() < window.knocks) { d.s.y -= .5; d.s.ground = false; d.s.v = -1; knocked++; } /* a child falls off */ window.trap?.(d); window.beforeGlass(); window.thin = true; Fm.beat(50); await Promise.resolve(); if (!document.querySelector("[data-path]") || window.__path !== mine) return out({ ...(d.s.lives > 0 && d.s.n ? { won: true } : {}), ...(d.s.n ? {} : { vanished: [!!document.querySelector("[data-path]"), window.__path !== mine, Fm.where(), Math.round(Fm.vt() - t0), window.lastTaps?.slice(-14)] }) }); (window.lastSteps ??= []).push([window.F, d.s.n, d.s.phase, +d.s.x.toFixed(2), +(d.s.y || 0).toFixed(2), +(d.s.v || 0).toFixed(1), d.s.ground ? "ground" : "air" + (d.s.jumps ?? ""), "lit:" + [...document.querySelectorAll("[data-path] .pal-lit")].map((b) => b.getAttribute("aria-label")).join("+"), "asks:" + JSON.stringify(run.state().press), d.s.stuck ? "stuck" : "", JSON.stringify(d.game.footing?.() ?? "")].join(" ")); if (window.lastSteps.length > 400) window.lastSteps.splice(0, 200); if (f % 4 === 0) { await Fm.breathe(); await Fm.breathe(); } window.walk(); if (f % 400 === 0) await Fm.breathe(5);
    if (d.s.done || !d.s.lives) return out({}); if (window.F - window.progressAt > 1500) { const w = window.stopWalk(); return out({ stuck: true, goal: d.game.goal?.(), room: d.s.room, x: d.s.x, y: d.s.y, cues: d.padCues?.(), trace: w.trace.slice(-3), events: w.events.slice(-14), steps: window.lastSteps.slice(-160) }); } if (Fm.vt() - t0 > stop) return out({ left: true });
  }
  return out({ stuck: true });
}
// ------------------------------------------------------------------------------------------------ the year
async function family(phone, days, from, observe = false) {
  const H = PHONE[phone], browser = await chromium.launch(), keep = path.join(OUT, `state-${phone}.json`), back = process.env.RESUME && fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep)) : null, // RESUME=1 goes on from the last evening that was kept
    x = await browser.newContext({ viewport: { width: H.size[0], height: H.size[1] }, hasTouch: true, deviceScaleFactor: 1, ...(back ? { storageState: back.phone } : {}) });
  let r32 = 1 + phone.charCodeAt(0) * 977 + (+process.env.SEED || 0) * 7919; const rnd = () => { r32 = (r32 * 48271) % 2147483647; return r32 / 2147483647; }, between = ([a, b]) => a + rnd() * (b - a);
  const log = fs.createWriteStream(path.join(OUT, phone + ".jsonl"), { flags: back ? "a" : "w" }), note = (o) => log.write(JSON.stringify(o) + "\n"), found = new Map(); let shots = 0;
  const fault = async (what, more = {}, pic = true) => { const key = what.replace(/\d+/g, "#").slice(0, 110), n = (found.get(key) ?? 0) + 1; found.set(key, n); if (n > 3) return; const f = pic && shots < 90 ? path.join(OUT, `${phone}-fault-${++shots}.png`) : null; if (f) await p.screenshot({ path: f, timeout: 9000 }).catch(() => {}); note({ fault: what, ...more, f }); console.log(phone, "FAULT", what.slice(0, 170), JSON.stringify(more).slice(0, 200)); };
  await x.addInitScript(hands, VOICES); let p = await x.newPage(); p.setDefaultTimeout(45000); await p.goto(U + "favicon.png"); const last = back?.last ?? {}, born = back?.born ?? {}; let wide = false; if (back) { from = back.day + 1; days = days - from; r32 = back.r32; for (const n of H.who) WHO[n].id = back.ids?.[n]; console.log(phone, "goes on from day", from); }
  // the clock of the test runs while we wait, as on any phone: a game that starts on a full phone asks for a third of a second whether another window is open; with a clock that stood still it asked for ever (F-64, 30 Dec 2026)
  const until = async (f) => { for (let i = 0; i < 300; i++) { if (await p.evaluate(f).catch(() => false)) return; await p.waitForTimeout(100); await p.evaluate(() => window.fam?.beat(100)).catch(() => {}); } throw new Error("waited 30 s for " + String(f).slice(0, 120)); };
  const quiet = async (f, ...a) => { try { return await p.evaluate(f, ...a); } catch (e) { if (/Execution context|navigation|closed/.test(e.message)) return { gone: 1 }; throw e; } };
  const run = (ms) => quiet((n) => fam.run(n), ms), tap = (s) => quiet((q) => { const e = fam.tap(q); return e ? fam.name(e) : ""; }, s);
  /** where he is. While the page still starts, real time must pass (it reads real files), not only the clock of the test. */
  const where = async () => { for (let i = 0; i < 200; i++) { const w = await quiet(() => fam.where()); if (w !== "boot") return w; await run(100); await p.waitForTimeout(100); } await fault("the app does not come out of its start"); return "between"; };
  /** opens the app at a moment of the year, as this player */
  async function open(name, when) {
    const P = WHO[name]; await p.evaluate(([t, s]) => { sessionStorage.setItem("T0", String(t)); sessionStorage.setItem("seed", String(s)); }, [when, Math.floor(rnd() * 1e9)]);
    await p.goto(U); await until(() => window.fam && (window.__quest || document.querySelector("[data-players]"))); await run(700);
    if ((await where()) === "players") {
      if (born[name]) { const ok = await quiet((sign) => { const b = [...document.querySelectorAll("[data-player]")].find((b) => b.innerText.toLowerCase().includes(sign)); return b ? !!fam.tap(b) : false; }, P.sign); if (!ok) await fault(`${name} does not find his pilgrim`); }
      else { await tap("[data-player]"); } // a new child takes whatever is there first; the way to an own pilgrim is in the settings
      await run(1500);
    }
    await until(() => window.__quest);
    if (!born[name]) {
      if ((await where()) !== "title") { // somebody plays here already
        await home(P); await tap("[aria-label=Ajustes]"); await run(500); await tap("[data-people]"); await run(700); await tap("[data-player=new]"); await run(500); await quiet((s) => { fam.tap(`[data-animal="${s}"]`); }, P.sign); await p.waitForTimeout(150); await run(1500).catch(() => {}); await until(() => window.fam && document.querySelector("[data-pilgrim]")); await run(500);
      }
      await tap(`[data-pilgrim=${P.who}]`); await run(900); await tap(".pal-start .pal-next"); await run(900); born[name] = true; P.id = await quiet(() => +(localStorage.getItem("familia.who") || 1));
    }
    await quiet(mind, P); await run(300);
    const s = await quiet(() => fam.state()), b = last[name]; if (s.gender !== P.who) await fault(`${name} plays somebody else's pilgrim`, { s });
    if (b && s.gender) for (const k of ["coins", "route", "stage", "stars", "gear", "stops", "met", "right", "album", "days", "miles", "chests"]) if (s[k] < b[k]) await fault(`${name}: ${k} went down over a night`, { was: b[k], is: s[k], how: b.how });
    return P;
  }
  /** taps his own animal on "¿Quién juega?" */
  async function own(P) {
    const ok = await quiet((sign) => { const b = [...document.querySelectorAll("[data-player]")].find((b) => b.innerText.toLowerCase().includes(sign)); return b ? !!fam.tap(b) : false; }, P.sign); if (!ok) { await tap("[data-close]"); await run(600); return; }
    await run(1500).catch(() => {}); await p.waitForTimeout(120); await until(() => window.fam && window.__quest); await quiet(mind, P); await run(400);
  }
  /** back to the map by the ways a player has; if none works he is locked in */
  async function home(P, max = 34) {
    let trail = [];
    for (let i = 0; i < max; i++) {
      const w = await where(); if (w === "hub") { const free = await quiet(() => !!fam.seen(document.querySelector("[aria-label='Ajustes']"))); if (free) { if (!P.id || (await quiet(() => +(localStorage.getItem("familia.who") || 1))) === P.id) return true; trail.push("somebody else's map"); await tap("[aria-label=Ajustes]"); await run(500); await tap("[data-people]"); await run(700); await own(P); continue; } }
      if (w === "players") { trail.push("own pilgrim"); await own(P); continue; }
      if (w?.gone) { await until(() => window.__quest || document.querySelector("[data-players]")); await run(500); continue; }
      const t = w === "game" ? await tap("[aria-label=Salir]") : w === "road" || w === "loading" ? await tap("[data-path] [aria-label=Salir],[aria-label=Salir]") : w === "meet" ? await tap("[data-meet] [aria-label=Salir],[aria-label=Salir]") : await quiet(() => { const a = fam.tap(".w3 [aria-label=Salir]") || fam.tap("dialog[open] button") || fam.tap("[data-stage] .pal-next,[data-stage] button.pal-next") || fam.tap("[data-close]") || fam.tap("[aria-label=Volver]") || fam.tap("[aria-label='El mapa']") || [...document.querySelectorAll("button")].filter((b) => /^(volver|listo|seguir|luego|¡gracias!|gracias|al camino|abrir|descansar|✕)/i.test(b.innerText.trim())).map((b) => fam.tap(b)).find(Boolean) || fam.tap(".pal-next"); if (!a) fam.tapAt(innerWidth / 2, innerHeight / 2); return a ? fam.name(a) : "(middle)"; });
      trail.push(w + ">" + t); await run(i < 6 ? 700 : 1800);
    }
    await fault("no way back to the map", { trail: trail.slice(-8) }); return false;
  }
  /** the little lesson before a game or a road: looks, listens, answers, sometimes wrong, sometimes away */
  async function lesson(P) {
    for (let i = 0; i < 260; i++) {
      const r = await quiet(async (P) => {
        const m = document.querySelector('[data-meet][data-now]:not([data-now=""])') || document.querySelector("[data-meet]"); if (!m) return "over"; const { meet, now } = m.dataset;
        if (P.skip && fam.rnd() < .5) fam.tap("[data-skip]");
        if (meet === "basics") { const el = [...m.querySelectorAll("[aria-label]")].find((e) => e.getAttribute("aria-label") === now); if (el) { const b = el.getBoundingClientRect(), o = { bubbles: true, pointerId: 3, pointerType: "touch", clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; el.dispatchEvent(new PointerEvent("pointerdown", o)); await fam.run(500); el.dispatchEvent(new PointerEvent("pointerup", o)); } }
        else if (meet === "find") { if (!(await fam.listen(now, P.hasty))) return meet + ":" + now; const all = [...m.querySelectorAll("[data-find]")], ok = all.find((b) => b.dataset.find === now), b = fam.missesEs(now) ? all[Math.floor(fam.rnd() * all.length)] : ok; if (!ok && all.length) window.errs_.push("the asked picture is not on the table: " + now); if (b) fam.tap(b); }
        else if (meet === "see") fam.tap("[data-word]"); else if (meet === "how") { if (fam.rnd() < .3) fam.tap("[aria-label=Jugar]"); }
        else if (meet === "recap") { if (!(await fam.listen(now, P.hasty))) return meet + ":" + now; const all = [...m.querySelectorAll("[data-match]")].filter((b) => !b.disabled), ok = all.find((b) => b.dataset.match === now), b = fam.missesEs(now) ? all[Math.floor(fam.rnd() * all.length)] : ok; if (!ok && all.length) window.errs_.push("the asked picture is not on the table: " + now); if (b) fam.tap(b); }
        else if (meet === "sentence") { const b = [...m.querySelectorAll("button")].filter((b) => fam.seen(b)).pop(); if (b) fam.tap(b); }
        await fam.run(650); return meet + ":" + now;
      }, P);
      if (r === "over" || r?.gone) return true;
    }
    await fault("the lesson does not end", { at: await quiet(() => ({ ...document.querySelector("[data-meet]")?.dataset })) }); return false;
  }
  /** a game that is open now, on its own pads */
  async function game(P) {
    const g = await quiet(() => { const c = __quest.session(); if (c && !c.traced_) { c.traced_ = 1; const sp = c.setPrompt; window.prompts = []; c.setPrompt = function (q) { window.prompts.push([+this.t.toFixed(2), q.say, this.cruising, +(this.nextCall ?? 0).toFixed(2), this.correct, this.wrong, !!this.correcting, new Error().stack.split("\n").slice(2, 7).map((s) => (/at (\S+)/.exec(s) || [])[1] + (/:(\d+:\d+)\)?$/.exec(s) || ["", ""])[1]).join("<")]); if (window.prompts.length > 12) window.prompts.shift(); return sp.call(this, q); }; const an = c.answer; c.answer = function (...a) { window.prompts.push([+this.t.toFixed(2), "ANSWER " + a[0], a[3]?.es ?? this.cur?.es, this.displayed]); return an.apply(this, a); }; } fam.fresh(); cancelAnimationFrame(__quest.engine.raf); return c && !c.over ? { id: c.def.id, level: c.level } : null; }); if (!g || g.gone) return null;
    // Back in a game left halfway: the hands of these two only know the words they heard themselves, from the first call on. A player would tap the loudspeaker; the tester goes out and starts again.
    if (await quiet(() => { const c = __quest.session(), was = c?.hands_; if (c) c.hands_ = 1; return !!was; }) && ["simon", "comando"].includes(g.id)) { await quiet(() => { const e = __quest.engine; e.raf = 0; e.start(); }); await home(P); return null; } // (its picture clock was stopped two lines above: without it the map stays black)
    const leave = rnd() < P.quit ? Math.floor(60 * between([4, 90])) : Infinity;
    let r; try { r = g.id.startsWith("examen_") ? await p.evaluate(exam, leave) : await p.evaluate(([n]) => { window.fam.open = () => {}; window.family.done(n); }, [leave]).then(() => p.evaluate(play, { id: g.id, level: g.level, test: "A", fresh: true })); }
    catch (e) { r = { error: e.message.replace(/^page.evaluate: /, "").split("\n")[0].slice(0, 260) }; await fault(`game ${g.id}: ${r.error}`, { level: g.level, prompts: process.env.DRILL ? await quiet(() => window.prompts?.slice(-8)) : undefined }); }
    await quiet(() => { const e = __quest.engine; if (__quest.session()) { e.raf = 0; e.start(); } });
    if (!r.error && !r.left && !r.ended) await fault(`game ${g.id} level ${g.level} does not end in eight minutes`, r);
    await run(r.left || r.error ? 300 : 4200); if (r.error) await home(P); return { ...g, ...r, state: undefined };
  }
  async function onRoad(P) {
    const k = roadNow, seed = 1 + Math.floor(rnd() * 1e6); await quiet(fair, { policy: "walk", seed }); await quiet(thumb, { offset: seed % 5, skip: seed % 10, slips: seed });
    const r = { road: k + 1, ...(await quiet(road, { err: P.err * .4 + .03, seed, stop: rnd() < P.quit ? 1000 * between([5, 80]) : Infinity })) };
    if (r.stuck) await fault(`road ${k + 1} does not end`, r); if (r.vanished) await fault(`road ${k + 1} was gone the moment it began`, r); await run(r.left ? 200 : 5200); return r;
  }
  let roadNow = 0;
  const gain = async (r, a) => { const b = await quiet(() => fam.state()); r.got = [b.met - a.met, b.right - a.right, b.wrong - a.wrong, b.coins - a.coins]; };
  /** plays whatever has just been opened until it is over: lesson, then game or road. Returns what happened. */
  async function playIt(P, name) {
    for (let i = 0; i < 40; i++) {
      const w = await where();
      if (w === "meet") { if (rnd() < P.quit * .3) return { left: "lesson" }; await lesson(P); continue; }
      if (w === "game") { const r = await game(P); if (r) return r; }
      if (w === "road") { const r = await onRoad(P); return r; }
      if (w === "hub" && i > 14) return null; await run(500);
      if (/^stage|page/.test(w) && i > 8) return null;
    }
    await fault("something was opened and nothing starts", { at: await where(), app: await quiet(() => ({ screen: document.body.dataset.screen, session: !!window.__quest?.session?.(), who: localStorage.getItem("familia.who") })) }); return null;
  }
  /** the page after a game: chests, guests, stars; then the big button, again, or another game */
  async function after(P, r) {
    for (let i = 0; i < 26; i++) {
      const w = await where(); if (w === "hub" || w === "meet" || w === "game" || w === "road" || w?.gone) return;
      const t = await quiet(([again, lost]) => { const by = (s) => [...document.querySelectorAll("button")].find((b) => b.innerText.trim().toLowerCase().startsWith(s) && fam.seen(b)); if (again && lost) { const b = by("otra vez"); if (b) { fam.tap(b); return "again"; } } const b = document.querySelector(".pal-next") && fam.tap(".pal-next"); if (b) return fam.name(b); const c = fam.tap("[data-stage] button,.pal-veil button,[data-close]"); if (c) return fam.name(c); fam.tapAt(innerWidth / 2, innerHeight * .45); return "(middle)"; }, [P.again || rnd() < .5, r && r.win === false]);
      await run(1100); if (t === "again") return;
    }
  }
  /** hands that touch what they like: any button that can be seen */
  async function wander(P, name) {
    const n = 2 + Math.floor(rnd() * 7), done = [];
    for (let i = 0; i < n; i++) {
      const t = await quiet((kid) => { const all = [...document.querySelectorAll("button,summary,[role=button]")].filter((b) => !b.disabled && fam.seen(b)); if (fam.rnd() < .25 || !all.length) { fam.tapAt(fam.rnd() * innerWidth, fam.rnd() * innerHeight); return "·"; } const b = all[Math.floor(fam.rnd() * all.length)], s = fam.seen(b); fam.tapAt(s.x, s.y); if (kid) fam.tapAt(s.x + 2, s.y); return fam.name(b); }, P.double && rnd() < P.double);
      done.push(t); await run(250 + rnd() * 1400); const w = await where(); if (w?.gone) { await until(() => window.__quest || document.querySelector("[data-players]")); await run(600); done.push("(page loaded again)"); if ((await where()) === "players") { await quiet((sign) => { const b = [...document.querySelectorAll("[data-player]")].find((b) => b.innerText.toLowerCase().includes(sign)); if (b) fam.tap(b); }, P.sign); await run(1500); } await quiet(mind, P); }
      if (["game", "road"].includes(await where()) && rnd() < .5) break;
    }
    return done;
  }
  const observed = new Map();
  const t00 = Date.now() - (back?.spent ?? 0); let total = back?.total ?? 0; for (const [k, n] of back?.found ?? []) found.set(k, n); /* a year that goes on keeps its games, its time and its faults */ const month = back?.month ?? {}; // a year without learning is a fault too: until 30 Dec 2026 nobody asked, and the robot had been deaf for a year (F-62)
  for (let day = from; day < from + days; day++) {
    const wd = new Date(START + day * DAY).getUTCDay(), holiday = [75, 76, 77, 78, 79, 330, 331, 332].includes(day);
    for (const name of H.who) {
      if (process.env.ONLY && process.env.ONLY !== name) continue;
      const P = WHO[name]; if (P.away?.some(([a, n]) => day >= a && day < a + n)) continue; if (day > 0 && rnd() > P.day * (wd === 0 || wd === 6 || holiday ? 1.25 : .9)) continue; if (day < 0) continue;
      const when = START + day * DAY + (name === "adult" ? 5.5 : 0) * 36e5 + rnd() * 3 * 36e5 + (rnd() < .02 ? 36e5 * 5 : 0) - (day === 200 ? 3 * DAY : 0), end = between(P.min) * 6e4; const did = [];
      try {
        await open(name, when); const full = day >= 120 && day < 124, dark = rnd() < .05; if (day === 200) did.push("the phone's clock is three days back"); if (full) { did.push("the phone is full"); await quiet(() => { let n = 1 << 20; while (n > 8) { try { localStorage.setItem("junk" + Math.random(), "x".repeat(n)); } catch { n >>= 1; } } }); } const t = () => quiet(() => fam.vt());
        if (P.skip && !last[name]) { await home(P); await tap("[aria-label=Ajustes]"); await run(400); await tap("[data-option=effects]"); await tap("[data-option=music]"); await run(200); }
        if (process.env.DRILL) { // DRILL=defensor:4:20[:stop]  one game again and again with this player's mistakes
          const [id, lv, n, stop] = process.env.DRILL.split(":"); await quiet((k) => { const q = __quest, s = q.save(); s.route = k; s.stops = {}; for (let i = 0; i <= k; i++) q.learn(i); }, +(stop ?? 20));
          for (let i = 0; i < +n; i++) { await quiet(([id, lv]) => { __quest.closeAll(); __quest.launch(id, undefined, undefined, lv); }, [id, +lv]); await run(2600); const r = await playIt(P, name); console.log(phone, name, id, lv, i, JSON.stringify(r).slice(0, 260)); await run(1500); } continue;
        }
        for (let turn = 0; turn < 60; turn++) {
          if (dark && turn === 1) { await x.setOffline(true); did.push("no internet"); }
          const v = await t(); if (typeof v !== "number") { await until(() => window.fam); await quiet(mind, P); continue; } if (v > end) break;
          if (rnd() < P.turn) { wide = !wide; const [w, h] = wide ? H.wide : H.size; await p.setViewportSize({ width: w, height: h }); await run(300); did.push("turned"); }
          const w = await where(); if (["meet", "game", "road"].includes(w)) { roadNow = await quiet(() => __quest.save().route ?? 0); const a = await quiet(() => fam.state()), r = await playIt(P, name); if (r) { await gain(r, a); did.push(r); total++; await after(P, r); } continue; }
          if (!(await home(P))) break; await quiet(mind, P);
          const s = await quiet(() => fam.state()); roadNow = s.route;
          if (rnd() < P.wander) { did.push({ touched: await wander(P, name) }); continue; }
          if (rnd() < (P.shop ?? .06)) { await tap("[aria-label=Armadura]"); await run(900); did.push({ shop: await wander(P, name) }); continue; }
          const next = await quiet(() => { const b = [...document.querySelectorAll(".pal-next")].find((b) => fam.seen(b)); if (b) { fam.tap(b); return fam.name(b); } return ""; });
          if (!next) { // the end of the road, or nothing is offered: he looks for something himself
            const some = await quiet(() => { const q = __quest, i = Math.floor(fam.rnd() * (q.route() + 1)); q.arrive(i); return i; }); await run(900); const g = await quiet(() => { const all = [...document.querySelectorAll("[data-game]")].filter((b) => fam.seen(b)); if (!all.length) return ""; const b = all[Math.floor(fam.rnd() * all.length)]; fam.tap(b); return b.dataset.game + b.dataset.level; }); did.push({ own: some, g }); if (!g) { await fault("the map offers nothing to do", { route: s.route }); break; }
          }
          await run(2600); const r = await playIt(P, name); if (r) { await gain(r, s); did.push(r); total++; if (rnd() < .5 * P.dead) { did.push("dead on the result page"); break; } await after(P, r); }
        }
        await x.setOffline(false); if (full) await quiet(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("junk")) localStorage.removeItem(k); });
        const errs = await quiet(() => window.errs_?.splice(0) ?? []); for (const e of Array.isArray(errs) ? errs : []) await fault(`page error: ${e}`, { name, day });
        const dead = rnd() < P.dead, s = await quiet(() => { try { return fam.state(); } catch { return null; } });
        await quiet((dead) => { if (dead) { for (const t of ["pagehide", "visibilitychange", "beforeunload"]) for (const w of [window, document]) w.addEventListener(t, (e) => e.stopImmediatePropagation(), true); } }, dead);
        // what counts is what is written on the phone when the screen goes dark
        if (observe && s && !s.gone) {
          // Observe the player's actual recorded answers. Do not write to the save,
          // drain pending writes, change the player's decisions or give credit.
          const seen = await quiet(() => {
            const p = +(localStorage.getItem("familia.who") || 1);
            const cards = JSON.parse(localStorage.getItem((p > 1 ? "p" + p + ":" : "") + "palabra.quest.mastery.v1") || "{}");
            return { at: fam.vt(), cards };
          });
          if (!seen?.cards) await fault("missing visit observation", { day, name });
          else {
            const changed = {};
            for (const [id, c] of Object.entries(seen.cards)) {
              const prior = observed.get(id), value = JSON.stringify(c);
              if (value !== prior) { observed.set(id, value); changed[id] = c; }
            }
            note({ record: name, day, ms: seen.at, changed });
          }
        }
        if (s && !s.gone) last[name] = { ...s, how: dead ? "phone went off" : "closed" }; note({ day, name, when: new Date(when).toISOString(), wide, dead, did, ...s });
        if (s && !s.gone && !process.env.DRILL) { const m = (month[name] ??= { day, visits: 0, met: s.met, right: s.right }); if (++m.visits > 8 && day - m.day >= 30) { const n = m.visits - 1, more = [s.met - m.met, s.right - m.right]; if (more[1] < 3 * n || more[0] < n / 4) await fault(`${name}: learning stands still`, { visits: n, "new words": more[0], "right answers": more[1] }); month[name] = { day, visits: 0, met: s.met, right: s.right }; } }
        if (day % 30 === 0 || (s && last["pic" + name] !== s.route && s.route % 10 === 0)) { last["pic" + name] = s?.route; await p.screenshot({ path: path.join(OUT, `${name}-day${String(day).padStart(3, "0")}-stop${s?.route}.png`), timeout: 9000 }).catch(() => {}); }
        await p.goto(U + "favicon.png");
      } catch (e) { await x.setOffline(false); await fault(`${name} the visit broke off: ${e.message.split("\n")[0].slice(0, 200)}`, { day, did: did.slice(-3), stack: String(e.stack).slice(0,850) }, !/crashed|closed/.test(e.message)); if (/crashed|closed/.test(e.message)) { p = await x.newPage(); p.setDefaultTimeout(45000); } await p.goto(U + "favicon.png").catch(() => {}); }
    }
    if (day % 2 === 1 || (observe && day === from + days - 1)) fs.writeFileSync(keep, JSON.stringify({ day, r32, last, born, month, total, spent: Date.now() - t00, found: [...found], ids: Object.fromEntries(H.who.map((n) => [n, WHO[n].id])), phone: await x.storageState({ indexedDB: true }) }));
    if (day % 5 === 4) console.log(phone, "day", day + 1, H.who.map((n) => last[n] ? `${n}: stop ${last[n].route + 1}, words ${last[n].met}/${last[n].firm}, coins ${last[n].coins}` : `${n}: -`).join(" | "), `${total} games ${Math.round((Date.now() - t00) / 1000)} s`);
  }
  note({ end: 1, found: [...found] }); console.log(phone, "END", JSON.stringify([...found].map(([k, n]) => `${n}x ${k}`))); await browser.close();
}
if (require.main === module) { fs.mkdirSync(OUT, { recursive: true }); family(process.argv[2], +(process.argv[3] || 365), +(process.argv[4] || 0)).catch((e) => { console.log("CRASH", e); process.exit(2); }); }
module.exports = { family, WHO, PHONE, VOICES, thumb, fair, hands, mind, road, play, START, DAY };
