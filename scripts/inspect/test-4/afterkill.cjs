// Diagnosis: the phone kills the app without signal and it is opened again. The game and, as a control, a tiny page with the simplest possible helper.
const K = require("./kit.cjs"), fs = require("fs"), path = require("path"), os = require("os");
const tiny = fs.mkdtempSync(path.join(os.tmpdir(), "tiny-")); fs.writeFileSync(path.join(tiny, "index.html"), '<!doctype html><div id="root"><b>x</b></div><script>window.__quest={};navigator.serviceWorker.register("/sw.js")</script></html>');
fs.writeFileSync(path.join(tiny, "sw.js"), 'self.addEventListener("install",e=>e.waitUntil(caches.open("s").then(c=>c.add("/")).then(()=>self.skipWaiting())));self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));self.addEventListener("fetch",e=>{if(e.request.mode==="navigate")e.respondWith(fetch(e.request).catch(()=>caches.match("/")))});');
const lim = (p, ms, what) => Promise.race([p, new Promise((r) => setTimeout(() => r(what), ms))]);
const sum = {};
async function once(kind, n, view) {
  const s = K.site(`${kind}${n}`, kind === "tiny" ? { root: tiny } : {}), x = await K.phone(s, { serviceWorkers: "allow", viewport: view }); const out = [];
  try { if (kind !== "tiny") await K.put(x, { ...K.entriesOf(1, K.rich(1)), ...K.entriesOf(2, K.rich(2)), "familia.signs": { 1: "león", 2: "gato" } });
    let p = await x.newPage(); await p.goto(s.url); await K.ready(p); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await K.wait(1500); s.offline = true; const before = s.log.length; await K.kill(x, p);
    for (let tap = 1; tap <= 5; tap++) { p = await x.newPage(); const t = Date.now(); const go = await p.goto(s.url, { timeout: 40000, waitUntil: "commit" }).then(() => "commit", (e) => e.message.split("\n")[0].slice(0, 90)); const at = Date.now() - t;
      const up = await lim(p.waitForFunction(() => window.__quest || document.querySelector("[data-players]"), null, { timeout: 30000 }).then(() => true, () => false), 32000, "evaluate hangs");
      out.push(`tap ${tap}: ${go} after ${at} ms, open ${up} after ${Date.now() - t} ms, ${p.url().slice(0, 40)}`); if (up === true) break; await lim(p.close(), 5000); await K.wait(1500); }
    sum[kind] = [...(sum[kind] || []), out.length]; console.log(`${kind} ${n} ${out.length} taps${out.length > 1 ? " | " + out.join(" | ") : ""} | server asked ${s.log.slice(before).join(",").slice(0, 80)}`);
  } catch (e) { console.log(`${kind} ${n} ERROR ${e.message.slice(0, 200)} ${out.join(" | ")}`); } finally { s.offline = false; await lim(x.close().catch(() => {}), 8000); } }
(async () => { await K.serve(); const N = +(process.env.N || 12), P = +(process.env.P || 3); const jobs = []; for (let i = 0; i < N; i++) jobs.push(["game", i], ["tiny", i]); await Promise.all(Array.from({ length: P }, async () => { while (jobs.length) { const [k, i] = jobs.shift(); await once(k, i, { width: 320, height: 568 }); } }));
  for (const [k, l] of Object.entries(sum)) console.log(`SUM ${k}: opened at tap ${l.join(" ")}`); await lim(K.stop(), 5000); process.exit(0); })();
