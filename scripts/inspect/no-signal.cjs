// Playing without signal: opened once with signal (long enough to look at the map), then the server is switched off. Every picture and every recording of this stop and the next one must be there.
// BUILD=<dist-quest> node scripts/inspect/no-signal.cjs [stop 0..40; 39 and 40 are the end of the journey]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const D = path.resolve(process.env.BUILD || "dist-quest"), stop = +(process.argv[2] || 0), TYPE = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", mp3: "audio/mpeg", webmanifest: "application/manifest+json", woff2: "font/woff2" };
// words that own a painting; the others (también, causa ...) show their meaning, with and without signal
const DATA = require("node:path").join(__dirname, "../../src/quest/data/"), ATLAS = require(DATA + "pictos-atlas.json"), OWN = new Set(require(DATA + "vocab5000.json").filter((w) => ATLAS[w.id]).map((w) => w.es));
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(D, u === "/" ? "index.html" : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": TYPE[f.split(".").pop()] || "application/octet-stream" }); r.end(b); } }); });
  await new Promise((d) => srv.listen(0, "127.0.0.1", d)); const U = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true }), p = await x.newPage();
  const go = async () => { await p.goto(U); await p.waitForFunction(() => window.__quest, null, { timeout: 60000 }); };
  await go(); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 }); await go();
  await p.getByText("Soy un niño").first().tap(); await p.waitForTimeout(500); await p.getByText("¡Empezar el camino!").first().tap(); await p.waitForTimeout(1200);
  await p.evaluate((n) => { const q = __quest; q.closeAll(); for (let i = 0; i < n; i++) q.learn(i); const s = q.save(); s.route = n; s.basics = n ? 1 : 0; q.copyNow(); }, stop); await go();
  const kept = () => p.evaluate(async () => { let n = 0; for (const c of await caches.keys()) n += (await (await caches.open(c)).keys()).length; return n; });
  let n = 0; const t0 = Date.now(); for (let same = 0; same < 6 && Date.now() - t0 < 100000;) { await p.evaluate(() => __quest.closeAll()); await p.waitForTimeout(1500); const m = await kept(); same = m === n && m > 40 ? same + 1 : 0; n = m; }
  console.log("kept in the phone after", Math.round((Date.now() - t0) / 1000), "s on the map:", n, "files,", await p.evaluate(async () => Math.round((await navigator.storage.estimate()).usage / 1e5) / 10), "MB");
  await p.goto("about:blank"); srv.closeAllConnections?.(); await new Promise((d) => srv.close(d));
  const lost = new Set(); p.on("requestfailed", (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText) && (r.resourceType() !== "fetch" || /music/.test(r.url()))) /* the fetching ahead itself stops at the first one */ lost.add(r.url().replace(U, "/").slice(0, 90)); }); let bad = 0;
  await go(); console.log("opened without signal: yes");
  if (n < 300) { bad++; console.log("FAULT hardly anything was fetched for a day without signal:", n); }
  for (const k of [stop, stop + 1].filter((k) => k < 40)) { // behind the last stop there is no road
    await p.evaluate((k) => { const q = __quest; q.closeAll(); q.save().route = k; window.__was = window.__path; q.path(k, false); }, k); const seen = {}; const end = Date.now() + 60000;
    while (Date.now() < end) {
      const s = await p.evaluate(() => { if (window.__path && window.__path !== window.__was) return "road"; const m = document.querySelector("[data-meet]"); if (!m) return null; const n = m.dataset.now || m.querySelector("[data-now]")?.dataset.now, kind = m.dataset.meet;
        const el = kind === "basics" ? m.querySelector(`[aria-label="${n}"]`) : kind === "see" ? m.querySelector("[data-word]") : [...m.querySelectorAll("[data-match],[data-find]")].find((e) => (e.dataset.match ?? e.dataset.find) === n) || [...m.querySelectorAll("button")].pop(); if (!el) return null;
        const painted = kind === "basics" || [...el.querySelectorAll("*")].some((e) => /data:image/.test(getComputedStyle(e).backgroundImage) || e.tagName === "CANVAS"), r = el.getBoundingClientRect(); return { k: kind + ">" + n, painted, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      if (s === "road") break; if (s) { if (s.k.match(/^(see|recap|find)>./)) seen[s.k] = seen[s.k] || s.painted; await p.touchscreen.tap(s.x, s.y); } await p.waitForTimeout(450);
    }
    const road = await p.evaluate(() => !!window.__path && window.__path !== window.__was), blind = Object.entries(seen).filter(([w, y]) => !y && OWN.has(w.split(">")[1])).map(([w]) => w); if (!road || blind.length) bad++;
    console.log(!road || blind.length ? "FAULT" : "ok   ", "stop", k + 1, "| pictures in the lesson:", Object.keys(seen).length, "| without a picture:", blind.join(", ") || "none", "| the road opens:", road); await p.waitForTimeout(3000);
  }
  if (lost.size) { bad++; console.log("FAULT asked for and not there:", lost.size, [...lost].slice(0, 12).join("  ")); } else console.log("ok    nothing was asked for that the phone did not have");
  await b.close(); process.exit(bad ? 1 : 0);
})();
