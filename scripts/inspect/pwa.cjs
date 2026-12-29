// THE INSPECTOR for the app on the home screen: is it installable, does it start and play without signal, does a better recording reach a player who has the old one?
//   node scripts/inspect/pwa.cjs <folder of a built site with scripts/pwa/add.sh> [port]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"); const D = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 8190);
const { identify, controlled, buildId } = require("./independent-a/controller.cjs");
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { let f = path.join(D, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": type[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); r.end(b); }); }).listen(PORT);
let bad = 0; const say = (n, ok, x = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${n} ${x}`); };
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true }), p = await x.newPage(), U = `http://localhost:${PORT}/`, errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
  const up = async () => { await p.waitForFunction(() => window.__quest, null, { timeout: 30000 }); }, wait = (ms) => p.waitForTimeout(ms);
  await p.goto(U); await up(); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
  const cdp = await x.newCDPSession(p), m = await cdp.send("Page.getAppManifest"), inst = await cdp.send("Page.getInstallabilityErrors").catch(() => ({ installabilityErrors: [] })); say("a manifest without a fault", !m.errors.length && !!m.data, m.errors.map((e) => e.message).join()); say("it can be installed", inst.installabilityErrors.filter((e) => !/in-incognito/.test(e.errorId)).length === 0, inst.installabilityErrors.map((e) => e.errorId).join());
  await p.reload(); await up(); // the second visit goes through the worker: from here on everything used is kept
  const tour = async () => { await p.evaluate(() => { let v = 7; Math.random = () => (v = (v * 16807) % 2147483647) / 2147483647; /* the same words both times: a word that was never shown has no picture in the phone */ const q = __quest, s = q.save(); s.gender = "boy"; for (let i = 0; i < 8; i++) q.learn(i); q.hub(); }); await wait(2500); for (const g of ["conecta", "ladrillos"]) { await p.evaluate((g) => { __quest.closeAll(); __quest.play(g, undefined, undefined, 1); }, g); await wait(3500); } await p.evaluate(() => { __quest.closeAll(); __quest.path(0, true); }); await wait(6000); await p.evaluate(() => { __quest.closeAll(); __quest.hub(); __quest.tell("hola"); }); await wait(1500); };
  await tour(); const clip = (await p.evaluate(() => fetch("/voice-clips/manifest.json").then((r) => r.json()))).clips.narrator["hola"];
  const range = await p.evaluate(async (f) => { const r = await fetch("/voice-clips/" + f, { headers: { Range: "bytes=10-109" } }), z = await fetch("/voice-clips/" + f, { headers: { Range: "bytes=-50" } }); return [r.status, (await r.arrayBuffer()).byteLength, r.headers.get("content-range"), z.status, (await z.arrayBuffer()).byteLength]; }, clip); say("sound piece by piece (iPhone)", range[0] === 206 && range[1] === 100 && range[3] === 206 && range[4] === 50, range.join(" "));
  // no signal
  const lost = []; await x.setOffline(true); srv.closeAllConnections?.(); let down = true; srv.removeAllListeners("request"); srv.on("request", (q, r) => { if (down) r.destroy(); });
  p.on("requestfailed", (r) => lost.push(r.url().replace(U, ""))); await p.reload(); await up(); say("starts without signal", true); await tour(); const played = await p.evaluate(async () => { const a = new Audio("/voice-clips/" + (await fetch("/voice-clips/manifest.json").then((r) => r.json())).clips.narrator["hola"]); await a.play(); return a.duration; }).catch((e) => String(e)); say("the voice speaks without signal", typeof played === "number" && played > 0.2, String(played));
  say("the same games and road again without signal: all there", lost.filter((u) => /\.(webp|png|js|css|bin)/.test(u)).length === 0, `${lost.length} not found: ${[...new Set(lost)].slice(0, 6).join(" ")}`);
  await p.evaluate(() => { __quest.closeAll(); __quest.play("selva", undefined, undefined, 3); }); await wait(4000); say("a game never opened before does not break without signal", !errs.length, errs[0] ?? "");
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  // a better recording, a new build
  const f = path.join(D, "voice-clips", clip), old = fs.readFileSync(f), file = (q, r) => { let g = path.join(D, decodeURIComponent(q.url.split("?")[0])); if (g.endsWith("/")) g += "index.html"; fs.readFile(g, (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (g === path.join(D, "sw.js")) b = identify(b); r.writeHead(200, { "Content-Type": type[path.extname(g)] || "application/octet-stream", "Cache-Control": "no-cache" }); r.end(b); }); };
  const replacement = Buffer.concat([old, Buffer.from("NEW")]);
  fs.unlinkSync(f); fs.writeFileSync(f, replacement); execFileSync("bash", [path.join(__dirname, "../pwa/add.sh"), D]); down = false; srv.removeAllListeners("request"); srv.on("request", file); await x.setOffline(false);
  await p.reload(); await up(); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await controlled(p, buildId(fs.readFileSync(path.join(D, "sw.js"))));
  await p.reload(); await up();
  const received = Buffer.from(await p.evaluate(async f => Array.from(new Uint8Array(await (await fetch("/voice-clips/" + f)).arrayBuffer())), clip));
  say("a better recording reaches the player", received.equals(replacement), `${old.length} → ${received.length}`);
  fs.unlinkSync(f); fs.writeFileSync(f, old);
  say("no errors on the way", !errs.length, errs.slice(0, 2).join(" | ")); console.log(`PWA: ${bad} with something to look at`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("BROKE", String(e).slice(0, 500)); process.exit(1); });
