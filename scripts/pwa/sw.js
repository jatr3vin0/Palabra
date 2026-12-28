// Palabra without signal (scripts/build-static.sh puts the number of the build and the list of the shell in here).
//  shell (page, program, styles): the page asks the network first and falls back to the copy after 2.5 s; the program has a new name in every build.
//  pictures, sounds, music, voice: kept when they are used. A new build asks the network once for each of them, so a better recording or picture reaches every player; without signal the older copy serves.
const BUILD = "@@BUILD", SHELL = "shell-" + BUILD, USED = "used-" + BUILD, FILES = @@FILES;
self.addEventListener("install", (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const names = await caches.keys(), used = names.filter((n) => n.startsWith("used-") && n !== USED);
  const shells = names.filter((n) => n.startsWith("shell-") && n !== SHELL);
  await Promise.all([...shells.slice(0, -1), ...used.slice(0, -1)].map((n) => caches.delete(n))); // the ones before stay: for playing without signal, and for a player whose page is still the old one
  await self.clients.claim();
})()));
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
const full = (url) => fetch(new Request(url, { credentials: "same-origin" })); // never a piece of a file: only whole files are kept
async function first(url) { // network first: the page and the list of recordings
  try { const r = await inTime(full(url), 2500); if (r.ok) { const c = await caches.open(SHELL); await c.put(url, r.clone()); } return r; } catch (e) { const hit = await caches.match(url); if (hit) return hit; return full(url); }
}
async function used(url) {
  const c = await caches.open(USED), hit = await c.match(url); if (hit) return hit;
  try { const r = await full(url); if (r.ok && r.status === 200) c.put(url, r.clone()).catch(() => {}); return r; } catch (e) { const old = await caches.match(url); if (old) return old; throw e; }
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
  if (e.request.mode === "navigate") e.respondWith(first(u.origin + "/"));
  else if (u.pathname === "/voice-clips/manifest.json") e.respondWith(first(path));
  else if (FILES.includes(u.pathname) || u.pathname.startsWith("/assets/")) e.respondWith(caches.match(path).then((h) => h || full(path)));
  // Keep the content version in the offline cache key. A failed check must
  // really go to the network, even when the old sheet is available offline.
  else if (/^\/(hero|pictos)\//.test(u.pathname) && u.searchParams.has("v"))
    e.respondWith(u.searchParams.has("retry") ? fetch(e.request, { cache: "reload" }) : used(u.href));
  else if (/^\/(voice-clips|hero|pictos|sfx|music|icons)\//.test(u.pathname)) e.respondWith(used(path).then((r) => piece(e.request, r)));
});
