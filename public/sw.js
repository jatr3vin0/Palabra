// Palabra without signal (scripts/build-static.sh puts the number of the build and the list of the shell in here).
//  shell (page, program, styles): the page asks the network first and falls back to the copy after 2.5 s; the program has a new name in every build.
//  pictures, sounds, music, voice: kept when they are used. A new build asks the network once for each of them, so a better recording or picture reaches every player; without signal the older copy serves.
//  Three rules (worker 4, 29 Dec 2026): 1. A page and its program belong together: a page whose program cannot be had is never shown and never kept; the whole game from before serves until the new one is
//  whole. 2. Without signal this build's own files come first, then the newest ones: an old program never runs again over a newer game. 3. No room to keep something is no reason not to give it out.
const BUILD = "b3d470ad61", AT = 1798660700, SHELL = "shell-" + BUILD, USED = "used-" + BUILD, AHEAD = "ahead", WHOLE = "/whole", FILES = ["/","/app.webmanifest","/icons/icon-192.png","/assets/quest-BNXclawU.js","/assets/quest-Cbf2LDSp.css","/assets/road.gen-BrGoYDbi.js"];
const INTEGRITY = {"/assets/quest-BNXclawU.js":"sha256-DecPXdH5rwuhi5rawRvGIAt9PA2GixWhgG5WlYvLF5k=","/assets/quest-Cbf2LDSp.css":"sha256-cQcEdj8zvfcCKWrKhYrLr9cnIIFj9NKXnXVrgjOCsW0=","/assets/road.gen-BrGoYDbi.js":"sha256-0EMphdtviSurKqVte9j6lKOhCbEZO8hqWvZPi2soRWo="};
const keep = async (name, url, r) => { try { await (await caches.open(name)).put(url, r); } catch (e) { /* no room */ } };
// A host can send its HTML fallback (status 200) for missing JS/CSS, or a
// temporary login/error page for /. Neither belongs in a working installation.
const usable = (file, response) => {
  if (!response || response.status !== 200 || response.headers.get("content-length") === "0") return false;
  const type = response.headers.get("content-type") || "";
  // Never save an HTML error page as a picture, recording or manifest.
  if (file !== "/" && /(?:text\/html|application\/xhtml)/i.test(type)) return false;
  const path = file.split("?")[0];
  // Some hosts use a generic binary type for valid media. Reject a
  // declared error document or the wrong kind of media, including URLs
  // with a picture revision in the query.
  if (/\.(?:mp3|ogg|m4a|wav|webp|png|jpe?g)$/i.test(path)) {
    if (/^(?:text\/|application\/(?:[\w.-]+\+)?(?:json|xml)\b)/i.test(type)) return false;
    if (/^image\//i.test(type) && /\.(?:mp3|ogg|m4a|wav)$/i.test(path)) return false;
    if (/^audio\//i.test(type) && /\.(?:webp|png|jpe?g)$/i.test(path)) return false;
  }
  return path.endsWith(".js") ? /(?:java|ecma)script/i.test(type)
    : path.endsWith(".css") ? /^text\/css\b/i.test(type) : true;
};
// For a chunked response, look only at the first chunk. Do not buffer
// a whole song or image just to detect an empty HTTP 200.
async function nonempty(r) {
  if (r.headers.has("content-length")) return Number(r.headers.get("content-length")) > 0;
  if (!r.body) return false;
  const reader = r.clone().body.getReader();
  try { return !(await reader.read()).done; }
  finally { void reader.cancel().catch(() => {}); }
}
async function entries(response, integrity = {}) {
  if (!response || response.status !== 200) return [];
  const html = await response.clone().text();
  if (!/<script\b[^>]*\bsrc=["']\/assets\/quest-[\w.-]+\.js["']/i.test(html) || !/<\/html>/i.test(html)) return [];
  for (const [, hash, file] of html.matchAll(/integrity="(sha256-[\w+/=]+)" (?:src|href)="(\/assets\/[\w.-]+)"/g)) integrity[file] = hash;
  return [...new Set(html.match(/\/assets\/[\w.-]+\.(?:js|css)/g) || [])];
}
async function install() {
  const all = async () => {
    const c = await caches.open(SHELL);
    try {
      await c.addAll(FILES.map(f => INTEGRITY[f] ? new Request(f, { integrity: INTEGRITY[f], cache: "no-cache" }) : f));
      const files = await entries(await c.match("/"));
      if (!files.length || !files.every(f => FILES.includes(f))) throw Error("inconsistent page");
      for (const f of FILES) {
        const response = await c.match(f);
        if (!usable(f, response) || !await nonempty(response)) throw Error("incomplete shell: " + f);
      }
      await c.put(WHOLE, new Response("1"));
    } catch (e) { await caches.delete(SHELL); throw e; }
  };
  const full = (e) => /quota/i.test(e.name + e.message);
  try { await all(); } catch (e) {
    if (!full(e)) throw e; // the line broke: the browser tries again by itself
    await caches.delete(SHELL); for (const n of (await caches.keys()).filter((n) => n.startsWith("used-")).slice(0, -1)) await caches.delete(n); // the oldest pictures make room
    try { await all(); } catch (e2) { if (!full(e2)) throw e2; await caches.delete(SHELL); } // no room at all: this program runs from the network, the one before stays for the time without signal
  }
  await self.skipWaiting();
}
self.addEventListener("install", (e) => e.waitUntil(install()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const names = await caches.keys(), used = names.filter((n) => n.startsWith("used-") && n !== USED), shells = [];
  for (const n of names) if (n.startsWith("shell-") && n !== SHELL && ((await (await caches.open(n)).match(WHOLE)) || (await (await caches.open(n)).match("/")))) shells.push(n); // (a half-loaded one is of no use)
  const stay = [SHELL, USED, ...shells.slice(-1), ...used.slice(-1)]; // the ones before stay: for playing without signal, and for a player whose page is still the old one
  await Promise.all(names.filter((n) => /^(shell-|used-|ahead)/.test(n) && !stay.includes(n)).map((n) => caches.delete(n)));
  await self.clients.claim();
})()));
/** What is kept of this address: this build's own copy, then the newest of the others. */
async function kept(url, validate) {
  const names = await caches.keys(), order = [SHELL, USED, ...names.filter((n) => n !== SHELL && n !== USED).reverse()];
  for (const n of order) if (names.includes(n) && (n === AHEAD || /^(shell-|used-)/.test(n))) {
    const hit = await (await caches.open(n)).match(url);
    if (hit && (url === location.origin + "/" || usable(url, hit)) && (!validate || await validate(hit))) return hit;
  }
}
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
const full = (url, cache = "default", integrity) => fetch(new Request(url, { credentials: "same-origin", cache, integrity })); // never a piece of a file: only whole files are kept
async function voiceList(r) {
  try {
    const narrator = (await r.clone().json())?.clips?.narrator;
    if (!narrator || typeof narrator !== "object" || Array.isArray(narrator)) return false;
    const files = Object.values(narrator);
    return files.length > 0 && files.every(f => typeof f === "string" && f.length > 0);
  } catch (e) { return false; }
}
async function first(url) { // network first: the list of recordings
  const net = full(url, "no-cache").then(async (r) => {
    if (usable(url, r) && await voiceList(r)) { void keep(SHELL, url, r.clone()); return r; }
    return r.ok ? new Response(null, { status: 502 }) : r;
  });
  try { const r = await inTime(net, 2500); return r.ok ? r : (await kept(url, voiceList)) || r; } catch (e) { return (await kept(url, voiceList)) || net; }
}
/** The version that the update page (update.js) has fetched completely: it also opens when the line is slow or gone. */
async function ahead(url) {
  try {
    const hit = (await caches.keys()).includes(AHEAD) && await (await caches.open(AHEAD)).match(url), files = hit ? await entries(hit) : [];
    return files.length && await whole(files) ? hit : undefined;
  } catch (e) { /* the game from before */ }
}
const whole = async (files, incoming = {}) => (await Promise.all(files.map(async (f) => (!incoming[f] || !INTEGRITY[f] || INTEGRITY[f] === incoming[f]) && usable(f, await kept(f))))).every(Boolean);
/** asked: he has pressed "Descargar" (update.js), so he gets the new version: from the shelf, or, if the phone had no room for it, straight from the line. */
async function page(asked) { // the page: also network first, but only together with its program
  if (asked) { const hit = await ahead(location.origin + "/"); if (hit) return hit; }
  const url = location.origin + "/", incoming = {}, before = async () => (await ahead(url)) || kept(url), net = full(url).then(async (r) => ({ r, files: await entries(r, incoming), at: r.ok ? Number(/name="palabra-version" content="(\d+)/.exec(await r.clone().text())?.[1] ?? AT) : 0 }));
  let got; try { got = await inTime(net, asked ? 12000 : 2500); } catch (e) { return (await before()) || (await net).r; }
  const { r, files, at } = got; if (!files.length) return (await kept(url)) || r;
  // A page from the next upload knows the expected bytes of its files.
  // A different program under the very same name cannot safely coexist.
  if (files.some(f => INTEGRITY[f] && incoming[f] && INTEGRITY[f] !== incoming[f])) return (await kept(url)) || r;
  if (files.every((f) => FILES.includes(f))) { void keep(SHELL, url, r.clone()); return r; }
  const mine = await kept(url); if (!mine) return r;
  if (at < AT) return mine; // in the first minutes after an upload some computers of the host still give out the version before (seen on 30 Dec 2026): never back
  // A newer version. If all of it is here (the update page fetched it), it opens; otherwise the game from before opens at once, and there the button "Descargar" with its bar (update.js) fetches the new one.
  // Until 30 Dec 2026 the phone fetched it here for up to eight seconds, before a dark screen that said nothing. Who does not touch the button gets it at the next start: a new worker brings its whole shell along.
  return asked || (await whole(files, incoming)) ? r : mine;
}
// The path loader asks again at a fresh address after an import fails.
// A cache hit on the original address can be the very file that failed.
async function retryAsset(u, path) {
  const integrity = INTEGRITY[u.pathname];
  try {
    const r = await full(u.href, "reload", integrity);
    if (usable(path, r) && await nonempty(r)) {
      if (integrity) await keep(SHELL, path, r.clone());
      return r;
    }
    return (await kept(path)) || (r.ok ? new Response(null, { status: 502 }) : r);
  } catch (e) { const old = await kept(path); if (old) return old; throw e; }
}
// A sound can be requested in several ranges before the first byte
// arrives. Share only overlapping downloads of the exact cache key.
// Give each reader a separate body, leaving the original to the last.
const downloads = new Map();
async function used(url) {
  const c = await caches.open(USED).catch(() => null), hit = c && await c.match(url); if (usable(url, hit)) return hit;
  let job = downloads.get(url);
  if (!job) {
    job = { readers: 0, result: download(url).finally(() => downloads.delete(url)) };
    downloads.set(url, job);
  }
  job.readers++;
  const r = await job.result;
  return --job.readers ? r.clone() : r;
}
async function download(url) {
  // "no-cache": the site is asked whether this file changed. A recording keeps its name when it is made again, and without the question the browser handed out its own old copy, which then stayed for the whole build
  // (scripts/inspect/new-recording.cjs, 29 Dec 2026). The same file costs only a short answer (304).
  try {
    const r = await full(url, "no-cache");
    if (usable(url, r) && await nonempty(r)) { void keep(USED, url, r.clone()); return r; }
    return (await kept(url)) || (r.ok ? new Response(null, { status: 502 }) : r);
  } catch (e) { const old = await kept(url); if (old) return old; throw e; }
}
/** An iPhone asks for sound piece by piece ("Range") and stays silent if it gets anything but that piece. */
async function piece(req, r) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || ""); if (!m || r.status !== 200) return r;
  const b = await r.arrayBuffer(), n = b.byteLength, a = m[1] === "" ? Math.max(0, n - Number(m[2])) : Number(m[1]), z = m[1] === "" || m[2] === "" ? n - 1 : Math.min(n - 1, Number(m[2]));
  if (a >= n || a > z) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { "Content-Type": r.headers.get("Content-Type") || "audio/mpeg", "Content-Length": String(z - a + 1), "Content-Range": `bytes ${a}-${z}/${n}`, "Accept-Ranges": "bytes" } });
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const path = u.origin + u.pathname;
  if (e.request.mode === "navigate") e.respondWith(page(u.searchParams.has("v")));
  else if (u.pathname === "/voice-clips/manifest.json") e.respondWith(first(path));
  else if (u.pathname.startsWith("/assets/") && u.searchParams.has("again")) e.respondWith(retryAsset(u, path));
  else if (FILES.includes(u.pathname) || u.pathname.startsWith("/assets/")) e.respondWith(kept(path).then((h) => usable(path, h) ? h : full(path, "default", INTEGRITY[u.pathname])));
  // Keep the content version in the offline cache key. A failed check must
  // really go to the network, even when the old sheet is available offline.
  else if (/^\/(hero|pictos)\//.test(u.pathname) && u.searchParams.has("v"))
    e.respondWith(u.searchParams.has("retry") ? fetch(e.request, { cache: "reload" }) : used(u.href));
  else if (/^\/(voice-clips|hero|pictos|sfx|music|icons)\//.test(u.pathname)) e.respondWith(used(path).then((r) => piece(e.request, r)));
});
