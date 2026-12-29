/** Does a phone that has the game installed get a recording (or a picture) that was made again under the same name?
 *  node scripts/inspect/new-recording.cjs [dist-quest]      exit 1 when the old one is still served after the update
 *  Two builds of the same site, one clip changed in between, with the caching rules of dist-quest/_headers. */
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const D = path.resolve(process.argv[2] || "dist-quest"), PORT = +(process.env.OWN_PORT || 8238); let build = 1; const asked = [];
const man = JSON.parse(fs.readFileSync(D + "/voice-clips/manifest.json", "utf8")).clips.narrator, clip = "/voice-clips/" + man["derecha"], other = fs.readFileSync(D + "/voice-clips/" + man["izquierda"]);
const T = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", mp3: "audio/mpeg", webmanifest: "application/manifest+json", woff2: "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(D, u === "/" ? "index.html" : u); if (!f.startsWith(D) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (u === "/sw.js") b = Buffer.from(b.toString().replace(/const BUILD = "([^"]*)"/, `const BUILD = "$1-${build}"`)); if (u === clip) { asked.push(build); if (build === 2) b = other; }
  const tag = `"${require("crypto").createHash("sha1").update(b).digest("hex")}"`, h = { "Content-Type": T[f.split(".").pop()] || "application/octet-stream", ETag: tag, "Cache-Control": /^\/assets\//.test(u) ? "public, max-age=31536000, immutable" : u === "/" || u === "/sw.js" || u.endsWith("manifest.json") ? "no-cache" : "public, max-age=86400, stale-while-revalidate=2592000" };
  if (q.headers["if-none-match"] === tag) { r.writeHead(304, h); return r.end(); } r.writeHead(200, h); r.end(b);
});
(async () => {
  await new Promise((ok) => srv.listen(PORT, "127.0.0.1", ok)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 750 } }), p = await c.newPage(), size = () => p.evaluate(async (u) => (await (await fetch(u)).arrayBuffer()).byteLength, clip);
  const sw = async (n) => { for (let i = 0; i < 40; i++) { const k = await p.evaluate(async () => (navigator.serviceWorker.controller ? (await caches.keys()) : [])); if (k.some((x) => x.startsWith("shell-") && x.endsWith("-" + n))) return true; await p.waitForTimeout(500); } return false; };
  await p.goto(`http://127.0.0.1:${PORT}/`); const one = await sw(1), a = await size(); await p.waitForTimeout(500); build = 2; await p.reload(); await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); const two = await sw(2); await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !r.installing && !r.waiting && r.active.state === "activated")); await p.reload(); const z = [await size(), await size()]; await p.waitForTimeout(600); z.push(await size());
  const good = one && two && a !== other.length && z.every((x) => x === other.length); console.log(good ? "ok" : "FAULT", { installed: one, updated: two, before: a, after: z, wanted: other.length, "asked of the site in build": asked.join() }); await b.close(); srv.close(); process.exit(good ? 0 : 1);
})();
