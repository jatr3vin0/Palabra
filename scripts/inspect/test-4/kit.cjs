// TEST 4 KIT: one server on port 8214, one browser, isolated origins (a.localhost, b.localhost ...), an accounting that never uses the game's own code.
//  - every origin has its own build, its own faults (offline, slow, a file that fails) and its own storage; several can run side by side.
//  - ledger(): what is REALLY stored for every player, read from a page of the origin on which the game does not run.
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const [WW, HH] = (process.env.SIZE || "393x750").split("x").map(Number); // SIZE=750x393: the same checks sideways or on a small phone
const PORT = +(process.env.PORT4 || 8214), ROOT = path.resolve(__dirname, "../../.."), DIST = process.env.BUILD || path.join(ROOT, "dist-quest"), EVID = process.env.SHOTS || path.join(ROOT, "docs/test-evidence-4");
const TYPE = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", mp3: "audio/mpeg", webmanifest: "application/manifest+json", woff2: "font/woff2", bin: "application/octet-stream" };
const SK = "palabra.quest.save.v1", MK = "palabra.quest.mastery.v1", EK = "palabra.quest.engage.v1";
/** The same rules as dist-quest/_headers (written by scripts/build-static.sh for the released site). */
const caching = (u) => /^\/assets\//.test(u) ? "public, max-age=31536000, immutable" : u === "/" || u === "/sw.js" || u === "/voice-clips/manifest.json" ? "no-cache" : /^\/music\//.test(u) ? "public, max-age=2592000" : /^\/(voice-clips|hero|pictos|sfx)\//.test(u) ? "public, max-age=86400, stale-while-revalidate=2592000" : "no-cache";
const hosts = new Map(); let srv;
function site(name, o = {}) { const s = { name, root: DIST, extra: null, offline: false, ms: 0, fail: null, log: [], url: `http://${name}.localhost:${PORT}/`, ...o }; hosts.set(name.toLowerCase(), s); return s; }
async function serve() {
  if (srv) return; srv = http.createServer((q, r) => {
    const s = hosts.get((q.headers.host || "").split(".")[0]); if (!s) { r.writeHead(404); return r.end(); }
    const u = decodeURIComponent(q.url.split("?")[0]); s.log.push(u); (s.open ??= new Set()).add(q); q.asked = Date.now(); r.on("close", () => s.open.delete(q)); if (s.offline) return q.socket.destroy();
    const bad = s.fail && s.fail(u, q); const go = () => {
      if (s.offline) return q.socket.destroy(); if (bad) { r.writeHead(bad.status ?? 404, bad.headers || {}); return r.end(bad.body ?? ""); }
      const one = (f) => { try { const t = fs.statSync(f); return t.isFile() ? f : null; } catch { return null; } }, n = u === "/" ? "index.html" : u.slice(1);
      const f = one(path.join(s.root, n)) || (n.startsWith("assets/") || n === "sw.js" ? null : one(path.join(DIST, n))); // old builds share today's pictures and recordings
      if (!f) { r.writeHead(404); return r.end(); }
      fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } const tag = `"${b.length}-${fs.statSync(f).mtimeMs | 0}"`, h = { "Content-Type": TYPE[f.split(".").pop()] || "application/octet-stream", "Cache-Control": caching(u), ETag: tag };
        if (q.headers["if-none-match"] === tag) { r.writeHead(304, h); return r.end(); } r.writeHead(200, h); const drip = s.drip && s.drip(u); if (!drip) return r.end(b); /* a thin line: { parts, ms, cut } sends the file in pieces; after `cut` pieces the line breaks */
        const size = Math.ceil(b.length / drip.parts); let k = 0; const next = () => { if (r.destroyed) return; if (drip.cut && k >= drip.cut) return q.socket.destroy(); if (k * size >= b.length) return r.end(); r.write(b.subarray(k * size, ++k * size)); setTimeout(next, drip.ms); }; next(); });
    }; const ms = typeof s.ms === "function" ? s.ms(u) : s.ms; ms >= 1e9 ? 0 : ms ? setTimeout(go, ms) : go(); // (1e9: this request is never answered)
  }); await new Promise((ok, no) => { srv.on("error", no); srv.listen(PORT, "127.0.0.1", ok); });
}
let browser; const launch = async () => (browser ??= await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }));
const stop = async () => { await browser?.close(); srv?.closeAllConnections?.(); srv?.close(); };
/** The clock of the page: a cookie `t4` holds the shift in ms, so it can be changed between two loads and also while the page runs (window.__shift). Only the page's own Date is shifted. */
const clock = () => { const R = Date; let off = +(/(?:^|; )t4=(-?\d+)/.exec(document.cookie)?.[1] || 0); Object.defineProperty(window, "__shift", { get: () => off, set: (v) => { off = v; } });
  window.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } }; };
const watch = () => { window.__errs = []; addEventListener("error", (e) => { if (e.message) __errs.push(e.message); }); addEventListener("unhandledrejection", (e) => { const m = String(e.reason?.message ?? e.reason); if (!/NotAllowed|abort|play\(\)|interrupted/i.test(m)) __errs.push("promise: " + m); }); };
async function phone(s, o = {}) {
  const b = await launch(), x = await b.newContext({ viewport: { width: WW, height: HH }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: "block", ...o }); await x.addInitScript(clock); await x.addInitScript(watch); if (o.init) await x.addInitScript(o.init); x.setDefaultNavigationTimeout(90000);
  x.setDefaultTimeout(30000); x.site = s; x.withWorker = o.serviceWorkers === "allow"; return x;
}
/** Opens the app like a person does; ends when the game or "¿Quién juega?" is there. */
async function open(x, p) { p ??= await x.newPage(); await p.goto(x.site.url); await ready(p); return p; }
const ready = (p) => p.waitForFunction(() => window.__quest || document.querySelector("[data-players]"), null, { timeout: 45000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Title: chooses a pilgrim with the finger. */
async function begin(p, who = "boy") { await p.locator(`[data-pilgrim=${who}]`).tap(); await p.locator(".pal-start .pal-next").tap(); await p.waitForFunction(() => !document.querySelector("[data-pilgrim]")); }
/** A bare page of the origin (no game): for reading and preparing the storage. */
async function bare(x) {
  const p = await x.newPage(), url = x.site.url + "favicon.png";
  if (x.withWorker) {
    // Every navigation, even /favicon.png, can launch the installed
    // game and repair the very save we want to examine. Bypass only on
    // this inspector page. Real game tabs keep their installed worker.
    const cdp = await x.newCDPSession(p);
    await p.route(url, r => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Storage</title>" }));
    await cdp.send("Network.enable");
    await cdp.send("Network.setBypassServiceWorker", { bypass: true });
  }
  await p.goto(url);
  return p;
}
/** Everything that is stored, for every player. A name in localStorage counts before the same name in the second room (the documented rule of box.ts). Own reading, own sums. */
const dump = () => new Promise((done) => {
  const small = {}, over = {}, copies = []; for (let i = 0; i < localStorage.length; i++) small[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
  const end = () => done({ small, over, copies }), t = setTimeout(end, 4000); const list = indexedDB.databases ? indexedDB.databases() : Promise.resolve([{ name: "palabra-keep" }]);
  list.then((l) => { if (!l.some((d) => d.name === "palabra-keep")) { clearTimeout(t); return end(); } const r = indexedDB.open("palabra-keep"); r.onerror = end; r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains("copies")) { d.close(); clearTimeout(t); return end(); } const c = d.transaction("copies").objectStore("copies").openCursor();
    c.onerror = end; c.onsuccess = () => { const k = c.result; if (!k) { d.close(); clearTimeout(t); return end(); } if (String(k.key).startsWith("over|")) over[String(k.key).slice(5)] = k.value; else copies.push([String(k.key), k.value?.at, Object.keys(k.value?.keys ?? {}).length]); k.continue(); }; }; });
});
const DAY = 864e5;
function account(raw, id = 1, now = Date.now()) {
  const pre = id === 1 ? "" : `p${id}:`, get = (k) => { const v = raw.small[pre + k] ?? raw.over[pre + k]; try { return v == null ? null : JSON.parse(v); } catch { return "DAMAGED"; } }, s = get(SK), m = get(MK) ?? {}, e = get(EK) ?? {}; if (!s || s === "DAMAGED") return s;
  const cards = Object.entries(m), sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
  return { gender: s.gender, skin: s.skin, coins: s.coins, stage: s.stage, route: s.route ?? 0, stars: sum(s.stars), cleared: Object.keys(s.cleared ?? {}).length, stops: sum(s.stops), plays: sum(s.plays), gear: s.gear ?? {}, bag: s.bag ?? [], camp: s.camp ?? null, fell: s.fell ?? {}, exams: s.exams ?? [], chestsGear: s.chests ?? 0, vdone: s.vdone ?? [],
    settings: { muted: s.muted, music: s.music, pad: s.pad, slow: s.slow, immersion: s.immersion }, words: cards.length, right: cards.reduce((a, [, c]) => a + (c?.right || 0), 0), wrong: cards.reduce((a, [, c]) => a + (c?.wrong || 0), 0), high: cards.filter(([, c]) => c?.box >= 2).length, due: cards.filter(([, c]) => c?.box >= 1 && c.due <= now).length, far: cards.filter(([, c]) => c?.due > now + 95 * DAY).length,
    days: e.days ?? 0, lastDay: e.lastDay, weeks: e.ws?.n ?? 0, miles: e.miles ?? 0, milesTotal: e.milesTotal ?? 0, chestsOpened: e.chestsOpened ?? 0, pending: e.pendingChests?.length ?? 0, revealed: e.revealed ? 1 : 0, album: Object.values(e.words ?? {}).filter((w) => w?.col).length, ink: e.ink ?? 0, golden: e.goldenUntil ?? 0, parent: e.parent ?? null, where: raw.small[pre + SK] != null ? "small" : "second" };
}
async function ledger(x, ids = [1]) { const p = await bare(x), raw = await p.evaluate(dump); await p.close(); const out = ids.map((i) => account(raw, i)); return Object.assign(ids.length === 1 ? out[0] ?? {} : out, { raw }); }
/** The exact bytes that belong to one player: an inactive player's must not change at all. */
const bytes = (raw, id) => { const all = { ...raw.over, ...raw.small }, mine = Object.keys(all).filter((k) => (id === 1 ? /^(palabra|camino)\./.test(k) && !/headroom/.test(k) : k.startsWith(`p${id}:`))).sort(); return JSON.stringify(mine.map((k) => [k, all[k]])); };
/** Without a goodbye: the page's process is killed, no pagehide, no visibilitychange. What the page had not written is gone. */
async function kill(x, p) { const c = await x.newCDPSession(p); const gone = p.waitForEvent("crash", { timeout: 5000 }).catch(() => {}); c.send("Page.crash").catch(() => {}); await gone; await p.close().catch(() => {}); }
const shift = (x, ms) => x.addCookies([{ name: "t4", value: String(Math.round(ms)), url: x.site.url }]);
/** Puts a prepared player into the storage before the game opens (synthetic saves). */
async function put(x, entries) { const p = await bare(x); await p.evaluate((e) => { for (const [k, v] of Object.entries(e)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); }, entries); await p.close(); }
/** An older window loads itself again when it comes to the front: on a busy computer the page can be between two lives, so it is asked again. */
const home = async (p) => { for (let i = 0; ; i++) try { await p.waitForFunction(() => window.__quest, null, { timeout: 20000 }); return await p.evaluate(() => { __quest.closeAll(); __quest.hub(); }); } catch (e) { if (i > 2 || !/not defined|destroyed|navigat/i.test(e.message)) throw e; await wait(400); } };
const shot = (p, name) => p.screenshot({ path: path.join(EVID, name + ".png") }).catch(() => {});
const words = JSON.parse(fs.readFileSync(path.join(ROOT, "src/quest/data/vocab5000.json"), "utf8"));
/** An advanced player with everything different; n = which one. */
function rich(n, o = {}) { const now = Date.now(), m = {}; const from = (n - 1) * 60; for (const w of words.slice(from, from + (o.words ?? 40 + n * 10))) m[w.id] = { box: 3, due: now + n * 36e5, last: now - DAY, right: 4 + n, wrong: n, lapses: 0, streak: 3, lesson: [w.es], challenge: true, otherDay: true, otherGame: true, firstDay: now - 9 * DAY, s: 1 };
  const day = new Date(now), key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`, g = ["belt", "breastplate", "shoes", "shield", "helmet", "sword"], gear = Object.fromEntries(g.slice(0, 2 + n).map((k, i) => [k, 1 + ((i + n) % 8)]));
  return { save: { v: 1, gender: n % 2 ? "boy" : "girl", skin: n % 5, coins: 1000 * n + 7 * n, stage: 2, owned: [], worn: [], gear, stars: { conecta: 3, simon: n % 3 + 1, "camino-1": 3, "camino-2": 1 + n % 3 }, plays: { conecta: 5 * n, simon: n }, last: { conecta: now - n * 1e6 }, immersion: n % 4, muted: n % 2 === 0, music: n % 3 !== 0, pad: n % 2 ? "arrows" : "stick", slow: n > 2, route: 12 + n, stops: {}, cleared: { ["x" + n]: 3 }, basics: 1, palace: 1, bag: n % 2 ? ["pan"] : ["miel", "queso"], camp: { k: 12 + n, n: 5 + n, t: 60, left: 2 }, exams: n > 2 ? ["A0"] : [], ...o.save }, mastery: m,
    engage: { v: 1, words: {}, sinceDrop: 0, ink: n, miles: 10 * n, milesTotal: 100 * n, chestsOpened: n, days: 3 * n, lastDay: key, sessions: 9, sessionsToday: { day: key, n: 1 }, goldenUntil: 0, nextSurprise: 3, visitor: null, firstDone: 1, ...o.engage } }; }
const entriesOf = (id, r) => { const pre = id === 1 ? "" : `p${id}:`; return { [pre + SK]: r.save, [pre + MK]: r.mastery, [pre + EK]: r.engage }; };
/** Runs scenarios side by side in one browser. A scenario: async (say, name) => {}; say(ok, what, more). */
async function run(title, list, width = +(process.env.WIDTH || (process.env.CI ? 3 : 6))) {
  await serve(); await launch(); const only = process.env.ONLY, todo = Object.entries(list).filter(([n]) => !only || only.split(",").some((o) => n.includes(o))), rows = []; let at = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: width }, async () => { while (at < todo.length) { const [name, f] = todo[at++], t = Date.now(); const say = (ok, what, more = "") => { rows.push({ name, ok: !!ok, what, more }); console.log(`${ok ? "ok   " : "FAULT"} [${name}] ${what} ${typeof more === "string" ? more : JSON.stringify(more)}`.slice(0, 420)); };
    say.note = (what, more = "") => console.log(`note  [${name}] ${what} ${typeof more === "string" ? more : JSON.stringify(more)}`.slice(0, 700));
    try { await Promise.race([f(say, name), new Promise((_, no) => setTimeout(() => no(new Error("the scenario took more than 400 s")), 400000))]); } catch (e) { rows.push({ name, ok: null, what: "NOT FINISHED " + e.message.split("\n")[0] }); console.log(`UNDONE [${name}] ${e.message.split("\n").slice(0, 3).join(" | ")}`.slice(0, 500)); // what the phone was waiting for: a stand-still that nobody can explain is worth nothing
      for (const s of [...hosts.values()].filter((s) => s.name.startsWith(name) || s.name.endsWith("-" + name)).slice(-2)) console.log(`note  [${name}] ${s.name}: last asked ${s.log.slice(-8).join(" ")}; not answered: ${[...(s.open ?? [])].map((q) => `${q.url} (${Math.round((Date.now() - q.asked) / 1000)} s)`).join(" ") || "nothing"}`.slice(0, 900));
      for (const x of browser?.contexts() ?? []) if ((x.site?.name.startsWith(name) || x.site?.name.endsWith("-" + name))) for (const p of x.pages()) { const st = await Promise.race([p.evaluate(() => { const c = navigator.serviceWorker?.controller; return `${document.readyState}, worker ${c ? c.state : "none"}, ${document.images.length} pictures, ${[...document.images].filter((i) => !i.complete).map((i) => i.src).slice(0, 4).join(" ")}, ${(document.body?.innerText || "").slice(0, 80)}`; }).catch((e) => e.message.split("\n")[0]), new Promise((r) => setTimeout(() => r("the page does not answer"), 4000))]); console.log(`note  [${name}] page ${p.url().slice(0, 80)}: ${st}`.replace(/\n/g, " ").slice(0, 700)); } } if (process.env.TIMES) console.log(`time  [${name}] ${Math.round((Date.now() - t) / 1000)} s`); } }));
  const bad = rows.filter((r) => r.ok === false).length, undone = rows.filter((r) => r.ok === null).length; console.log(`${title}: ${rows.filter((r) => r.ok).length} ok, ${bad} faults, ${undone} not finished, ${todo.length} scenarios, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!only) fs.writeFileSync(path.join(EVID, title + ".json"), JSON.stringify(rows, null, 1)); await stop(); if (process.env.TIMES) console.log("load", require("os").loadavg()[0].toFixed(1)); process.exit(bad || undone ? 1 : 0); // an unfinished scenario is never a pass
}
/** A file started by itself runs its own scenarios; all.cjs runs several files side by side in one browser. */
const own = (mod, title, list) => { mod.exports = { title, list }; if (require.main === mod) run(title, list); };
/** A newer version waits: presses the button "Descargar" (scripts/pwa/update.js) and stays until the new page is there. false = nobody asked. */
const press = async (p, ms = 7000) => { if (!(await p.waitForSelector("#update .go", { timeout: ms }).then(() => 1, () => 0))) return false; await p.evaluate(() => { window.__before = 1; }); await p.locator("#update .go").click(); await p.waitForFunction(() => !window.__before && document.readyState === "complete", null, { timeout: 40000 }); await p.waitForFunction(() => window.__quest || document.querySelector("[data-players]"), null, { timeout: 20000 }); return true; };
module.exports = { press, serve, stop, own, site, phone, open, ready, wait, begin, bare, dump, account, ledger, bytes, kill, shift, put, home, shot, rich, entriesOf, run, words, launch, SK, MK, EK, DAY, DIST, EVID, ROOT, PORT, hosts };
