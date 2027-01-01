// EVERY ROAD AND EVERY GAME IS LIGHT ENOUGH FOR AN OLD PHONE. 30 Dec 2026, the owner's son on an iPhone 7: "it would move one frame at a time" (B198). Every road opened and could be played, so every test was green: none of them
// asked how much work one picture is. The first road laid its ground in 411 pieces of a pattern, each one prepared anew by Safari from a picture of 1280 x 1280; others up to 911.
//   node -r ./quality/direct.cjs scripts/inspect/speed.cjs roads|games|pages [part/parts]     what one picture asks of the phone, at the most (LIMIT)
//   node -r ./quality/direct.cjs scripts/inspect/speed.cjs seams [part/parts]                 the pieces of the painted ground lie close together (flat colours show a hair of anything else)
//   node -r ./quality/direct.cjs scripts/inspect/speed.cjs belt                               src/quest/speed.ts: a slow phone gets a lighter drawing, every other phone never notices
//   node -r ./quality/direct.cjs scripts/inspect/speed.cjs memory                          one road after the other: the painted grounds of the last road go, the memory does not climb
//   QUEST_URL=...  TABLE=1 the numbers of each  SHOTS=<folder> full and lightest side by side  SIZE=<width>x<height>
const { chromium } = require("playwright"), fs = require("fs"), KIND = process.argv[2] || "roads", [part, parts] = (process.argv[3] || "0/1").split("/").map(Number), U = process.env.QUEST_URL, SH = process.env.SHOTS, ONLY = process.env.ONLY?.split(",");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0, n = 0; const say = (ok, name, why = "") => { n++; if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", name, why); };
/** At the most in one picture. pattern: never (each piece is the whole painting again) · cut = clips by a path · soft = strokes with a blurred shadow · read = reading the canvas back · glass = how often the whole glass is painted over · slanted = a CUT of a picture laid slanted (never for the ground: B201) · ms = the paint of one picture in milliseconds, with the prices measured on an iPhone 7 (the owner's photo, 30 Dec 2026: a straight cut out of a canvas 0.014, out of a photo 0.035, a slanted cut 0.26, a whole picture 0.004, turned 0.014, a shape 0.004; scripts/speed/cost.js measures them on any phone) · light = a coloured light laid over a finished picture (it belongs into the paint once: groundIn). */
const LIMITS = {
  roads: [{ pattern: 0, slanted: 4, ms: 22, light: 0, shapes: 520, pictures: 1550, cut: 12, soft: 25, shades: 25, read: 0.5, glass: 7 }, { pattern: 0, slanted: 4, ms: 16, light: 0, shapes: 460, pictures: 900, cut: 12, soft: 0, shades: 25, read: 0.5, glass: 7 }],
  games: [{ pattern: 0, slanted: 32, ms: 18, shapes: 550, pictures: 750, cut: 60, soft: 35, shades: 40, read: 0.5, glass: 8 }, { pattern: 0, slanted: 32, ms: 18, shapes: 550, pictures: 600, cut: 60, soft: 0, shades: 40, read: 0.5, glass: 8 }],
  pages: [{ pattern: 0, slanted: 20, ms: 18, shapes: 550, pictures: 750, cut: 60, soft: 35, shades: 40, read: 0.5, glass: 11 }, { pattern: 0, slanted: 20, ms: 18, shapes: 550, pictures: 600, cut: 60, soft: 0, shades: 40, read: 0.5, glass: 11 }],
}, [LIMIT, LIGHT] = LIMITS[KIND] ?? [];
const spy = () => {
  const P = CanvasRenderingContext2D.prototype, F = (window.__F = { on: false, n: {} }), add = (k, v = 1) => { F.n[k] = (F.n[k] || 0) + v; }, blur = Object.getOwnPropertyDescriptor(P, "shadowBlur").get, ink = Object.getOwnPropertyDescriptor(P, "shadowColor").get;
  const wrap = (k, f) => { const was = P[k]; P[k] = function (...a) { if (F.on) f(this, a); return was.apply(this, a); }; }, soft = (g) => { if (g.canvas.isConnected && blur.call(g) > 0 && !/, 0\)$/.test(ink.call(g))) add("soft"); }, big = (g, x, y, w, h) => { if (!g.canvas.isConnected) return; const m = g.getTransform(), W = g.canvas.width, H = g.canvas.height, X = [x, x + w, x, x + w].map((v, i) => m.a * v + m.c * (i > 1 ? y + h : y) + m.e), Y = [x, x + w, x, x + w].map((v, i) => m.b * v + m.d * (i > 1 ? y + h : y) + m.f), s = Math.max(0, Math.min(W, Math.max(...X)) - Math.max(0, Math.min(...X))) * Math.max(0, Math.min(H, Math.max(...Y)) - Math.max(0, Math.min(...Y))) / (W * H); add("glass", s); if (s > 0.15 && F.big) F.big.push([s.toFixed(2), g.fillStyle?.constructor?.name === "String" ? g.fillStyle : "shade", g.globalCompositeOperation]); };
  for (const k of ["fill", "stroke", "fillText", "strokeText", "fillRect"]) wrap(k, (g, a) => { add("shapes"); add("ms", 0.004); soft(g); if (k.startsWith("fill") && g.fillStyle instanceof CanvasPattern) add("pattern"); if (k === "fillRect") big(g, a[0], a[1], a[2], a[3]); if (k.startsWith("fill") && g.canvas.isConnected && g.globalCompositeOperation === "multiply") add("light"); });
  wrap("drawImage", (g, a) => { add("pictures"); soft(g); const m = g.getTransform(), s = a.length === 9, leans = Math.abs(m.b) + Math.abs(m.c) > 1e-6 && Math.abs(m.a) + Math.abs(m.d) > 1e-6; if (s && leans) add("slanted"); add("ms", s && leans ? 0.26 : s ? (a[0] instanceof HTMLCanvasElement ? 0.014 : 0.035) : leans ? 0.014 : 0.004); const k = F.big?.length; big(g, s ? a[5] : a[1], s ? a[6] : a[2], s ? a[7] : a[3] ?? a[0].width, s ? a[8] : a[4] ?? a[0].height); if (k !== undefined && F.big.length > k) F.big[k][1] = (a[0].src || "canvas").split("/").pop(); });
  wrap("clip", () => add("cut")); wrap("createLinearGradient", () => add("shades")); wrap("createRadialGradient", () => add("shades")); wrap("getImageData", () => add("read"));
  // time stands still when asked: the same moment can be drawn twice
  const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance); let q = [], id = 0, off = 0; window.__hold = false; window.__t = 0;
  window.requestAnimationFrame = (f) => { if (!window.__hold) return raf((t) => { if (window.__hold) q.push(f); else f(t + off); }); q.push(f); return ++id + 1e6; }; performance.now = () => (window.__hold ? window.__t : now() + off);
  window.__stop = () => { window.__t = now() + off; window.__hold = true; }; window.__go = () => { if (!window.__hold) return; off = window.__t - now(); window.__hold = false; const l = q; q = []; for (const f of l) window.requestAnimationFrame(f); };
  window.__step = (ms) => { window.__t += ms; const l = q; q = []; for (const f of l) f(window.__t); };
  window.__count = (k = 8) => { F.n = {}; F.on = true; if (window.__big) F.big = []; for (let i = 0; i < k; i++) window.__step(16); F.on = false; const r = {}; for (const i in F.n) r[i] = Math.round((F.n[i] / k) * 10) / 10; if (F.big) { r.big = F.big.slice(-F.big.length / k).map((v) => v.join(" ")).join(", "); F.big = undefined; } return r; };
};
const over = (r, lim) => Object.entries(lim).filter(([k, v]) => (r[k] ?? 0) > v).map(([k, v]) => `${k} ${r[k]} (at the most ${v})`);
const board = "document.querySelector('[data-path] canvas') || document.querySelector('.pal-shell canvas') || document.querySelector('canvas')";
(async () => {
  const b = await chromium.launch(), [wide, high] = (process.env.SIZE ?? "375x647").split("x").map(Number), size = { viewport: { width: wide, height: high }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const phone = async (init, arg, more = {}) => { const x = await b.newContext({ ...size, ...more }); if (init) await x.addInitScript(init, arg); const p = await x.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 160))); await p.goto(U); await p.waitForFunction(() => window.__quest); await wait(600); return { x, p }; };
  if (KIND === "belt") {
    { const dir = require("path").join(__dirname, "../../src"), own = fs.readdirSync(dir, { recursive: true }).filter((f) => /\.(tsx?|mjs)$/.test(f) && !/speed\.ts$/.test(f)).filter((f) => /devicePixelRatio|\.createPattern\(/.test(fs.readFileSync(require("path").join(dir, f), "utf8"))); say(!own.length, "every canvas asks speed.ts how sharp it may be, and no ground is a pattern", own.join(", ")); }
    // the phone's own clock for pictures: it shows only every so-many-th
    const clock = (o) => { window.__palSpeed = "auto"; const raf = window.requestAnimationFrame.bind(window); let list = [], id = 0, next = 0, last = 0;
      window.__frameGaps = [];
      const go = (t) => { raf(go);
      // A 30 Hz host already supplies a frame every 33 ms. Skipping every
      // second callback there would simulate 15 Hz. Use real elapsed time
      // for the cap and still deliver the browser's original timestamp.
      if (o.every > 1) {
        if (t < next - 1) return;
        const budget = 1000 * o.every / 60;
        next = (next && t - next < budget * .5 ? next : t) + budget;
      }
      if (last) window.__frameGaps.push(t-last);
      last=t;
      const l = list; list = []; for (const f of l) f[1](t); }; raf(go); window.requestAnimationFrame = (f) => { list.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { list = list.filter((f) => f[0] !== i); }; if (o.kept) localStorage.setItem("pal-speed", JSON.stringify({ tier: 2, n: o.kept, at: Date.now() - (o.days ?? 0) * 864e5 })); };
    const now = (p) => p.evaluate((c) => { const e = eval(c), gaps=window.__frameGaps.slice().sort((a,b)=>a-b); return { medianMs: Math.round(gaps[gaps.length>>1]), frames:gaps.length, light: __quest.sharpness(), wide: e.width / e.clientWidth, kept: localStorage.getItem("pal-speed") }; }, board);
    const road = async (p, ms) => { await p.evaluate(() => { __quest.closeAll(); __quest.learn(0); __quest.path(0, true); }); await p.waitForFunction(() => window.__path?.run, null, { timeout: 30000 }); await wait(ms); return now(p); };
    const on = (o, act) => phone(clock, o).then(async ({ x, p }) => { const r = await act(p), wrong = p.errs.join(); await x.close(); return { ...r, wrong }; });
    // Each active workload must get the host to itself. In particular the
    // deliberate 900 ms stall cannot share a machine with another timed case.
    const fair = await on({ every: 1 }, (p) => road(p, 6000));
    const saver = await on({ every: 2 }, (p) => road(p, 8000));
    const slow = await on({ every: 10 }, (p) => road(p, 9000));
    const hiccup = await on({ every: 1 }, async (p) => {
      await road(p, 2500);
      await p.evaluate(() => { const t = performance.now(); while (performance.now() - t < 900); });
      await wait(3500);
      return now(p);
    });
    const game = await on({ every: 5 }, async (p) => {
      await p.evaluate(() => { __quest.closeAll(); __quest.learn(1); __quest.play("burbujas"); });
      await wait(500);
      const full = (await now(p)).wide;
      await wait(9000);
      const r = await now(p);
      return { ...r, full };
    });
    const [known, once, old] = await Promise.all([on({ every: 1, kept: 2 }, (p) => road(p, 300)), on({ every: 1, kept: 1 }, (p) => road(p, 300)), on({ every: 1, kept: 3, days: 31 }, (p) => road(p, 300))]);
    const t = (r) => JSON.stringify(r);
    say(slow.light === 2 && slow.wide < 1.05 && !slow.wrong && JSON.parse(slow.kept)?.tier === 2, "6 pictures a second on a road: after a moment the lightest drawing, and the phone is remembered", t(slow));
    say(fair.light === 0 && fair.wide > 1.95 && !fair.kept, "a phone that keeps up stays at full sharpness", t(fair)); say(saver.light === 0 && saver.wide > 1.95, "an iPhone that saves power (30 pictures a second) stays at full sharpness", t(saver));
    say(hiccup.light === 0, "one long moment is not a slow phone", t(hiccup)); say(known.light === 2 && known.wide < 1.05, "slow twice: the next game starts light at once", t(known)); say(once.light === 0, "slow once: the next game tries again at full sharpness", t(once));
    say(old.light === 0, "after 30 days it may try again", t(old)); say(game.light > 0 && game.wide < 0.75 * game.full && !game.wrong, "the same in a game: 12 pictures a second", t(game));
  } else if (KIND === "memory") {
    // An iPhone 7 has 2 GB for everything, and a sheet of ground takes 6.5 MB. Every canvas that is still alive counts, seen or not. (No handle may leave the page: a road that a test holds is never let go.)
    const { x, p } = await phone(() => { window.__C = []; const make = Document.prototype.createElement; Document.prototype.createElement = function (t, ...r) { const e = make.call(this, t, ...r); if (t === "canvas") window.__C.push(new WeakRef(e)); return e; }; }), c = await x.newCDPSession(p), all = [];
    for (const k of [1, 2, 18, 28, 39, 24, 12]) { await p.evaluate((k) => { window.__path = undefined; __quest.closeAll(); __quest.hub(); __quest.learn(k - 1); __quest.path(k - 1, true); }, k); await p.waitForFunction(() => !!window.__path?.run, null, { timeout: 30000 }); await wait(500); await p.evaluate(() => { __path.run.steer(0); }); await wait(2200); await c.send("HeapProfiler.collectGarbage");
      const r = await p.evaluate(() => { const l = window.__C.map((e) => e.deref()).filter(Boolean); return { mb: Math.round(l.reduce((s, e) => s + e.width * e.height * 4, 0) / 1e6), sheets: l.filter((e) => e.width === 1280 && e.height === 1280).length }; }); all.push(r.mb); say(r.mb <= 175 && r.sheets > 0 && r.sheets <= 5, `road ${k}, the ${all.length}. in a row: ${r.mb} MB of canvases, ${r.sheets} big sheets of ground`, r.sheets > 5 ? "the grounds of the roads before are still there" : ""); }
    say(Math.max(...all.slice(3)) <= Math.max(...all.slice(0, 3)) + 12, "the memory does not climb from road to road", all.join(" ")); await x.close();
  } else if (KIND === "seams") {
    // Every ground in one flat colour, the land beside the road in magenta: a hair of it between two pieces of the road, or a hair of road or sky between two pieces of land, is then plain to see. 30 Dec 2026: the first version of the plain rows had one now and then.
    const RUN = [...(/const RUN[^=]*= \{([\s\S]*?)\n?\};/.exec(fs.readFileSync(require("path").join(__dirname, "../../src/quest/roadart.ts"), "utf8")) ?? [, ""])[1].matchAll(/(\d+): \["(\w+)", "(\w+)"/g)].map((m) => [+m[1], m[2], m[3]]).filter((m) => m[1] !== m[2]);
    const WALLED = [...(/const WALLS[^=]*= \{(.*?)\};/.exec(fs.readFileSync(require("path").join(__dirname, "../../src/quest/roadart.ts"), "utf8")) ?? [, ""])[1].matchAll(/(\d+): \["/g)].map((m) => +m[1]); if (!WALLED.length) say(false, "the roads between two walls are known");
    const flat = (r, g, b) => { const z = require("zlib"), crc = (d) => { let c = ~0; for (const v of d) { c ^= v; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; }, part = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, n = 16, h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 2; const row = Buffer.concat([Buffer.from([0]), Buffer.concat(Array(n).fill(Buffer.from([r, g, b])))]); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", h), part("IDAT", z.deflateSync(Buffer.concat(Array(n).fill(row)))), part("IEND", Buffer.alloc(0))]); };
    const pink = flat(255, 0, 255), green = flat(60, 190, 60), grey = flat(125, 125, 125); // (the land, the road's own ground, and whatever else lies on it, but not wood: the sleepers of road 27 are thin lines; 31 Dec 2026, a dark hair of stone across the snow of road 28 was seen by eye only)
    for (const [k, land, own] of (ONLY ? RUN.filter((r) => ONLY.includes("road " + (r[0] + 1))) : RUN).filter((_, i) => i % parts === part)) {
      const x = await b.newContext(size); await x.addInitScript(spy); await x.addInitScript(() => { // only the painted ground, on empty paper: no planks, lines, mist and things that lie on it
        const P = CanvasRenderingContext2D.prototype, own = (window.__own = P.fillRect), mine = (g) => window.__only && g.canvas.isConnected; for (const k of ["fill", "stroke", "fillRect", "fillText", "strokeText"]) { const f = P[k]; P[k] = function (...a) { if (!mine(this)) return f.apply(this, a); }; }
        const d = P.drawImage; void own; P.drawImage = function (s, ...a) { if (mine(this) && window.__walls && s instanceof HTMLCanvasElement && s.width === this.canvas.width) window.__walls.add(s); if (!mine(this) || (s instanceof HTMLCanvasElement && (s.width === 1280 || (s.width === 640 && (640 % s.height) % 40 === 0)))) return d.call(this, s, ...a); }; });
      await x.route(/hero\/bg\/ter-[\w-]+\.webp/, (q) => q.fulfill({ contentType: "image/png", body: q.request().url().includes(`ter-${land}.webp`) ? pink : new RegExp(`ter-(${own}|wood).webp`).test(q.request().url()) ? green : grey })); const p = await x.newPage(); await p.goto(U); await p.waitForFunction(() => window.__quest); await wait(500);
      await p.evaluate((k) => { __quest.sharpness(0); __quest.learn(k); __quest.path(k, true); }, k); await p.waitForFunction(() => window.__path?.run, null, { timeout: 30000 }); await wait(1800); await p.evaluate(() => { __path.run.steer(null); __stop(); }); await wait(60);
      const r = await p.evaluate(async ([find, walled]) => { const c = document.querySelector("[data-path] canvas"), g = c.getContext("2d", { willReadFrequently: true }), W = c.width, H = c.height, top = Math.round(H * 0.5), h = H - top, out = []; let looks = 0; const seen = new Set(), s = __path.run.debug().s, slits = []; let walls = 0;
        for (const place of [40, 200, 330, 470, 590]) { s.z = place; s.n = Math.min(24, Math.floor(place / 28)); for (let i = 0; i < 26; i++) { __step(80); if (i % 4 === 0) await new Promise((k) => setTimeout(k, 4)); }
          for (let i = 0; i < 40; i++) { s.z = place + 1 + i * 0.117; window.__only = true; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#808080"; __own.call(g, 0, 0, W, H); g.restore(); window.__walls = walled ? new Set() : null; __step(1); window.__only = false; looks++;
            for (const q of window.__walls ?? []) { const d = q.getContext("2d").getImageData(0, 0, q.width, q.height).data, full = new Uint8Array(q.width); for (let j = 3, n = 0; j < d.length; j += 4, n++) if (d[j] > 200) full[n % q.width] = 1; const from = full.indexOf(1), to = full.lastIndexOf(1); if (from < 0) continue; walls++; for (let x2 = from; x2 < to; x2++) if (!full[x2]) { slits.push(`${s.z.toFixed(2)}: column ${x2}`); break; } } window.__walls = null; seen.add(s.z.toFixed(2)); const d = g.getImageData(0, top, W, h).data, m = new Int16Array(W * h); for (let j = 0; j < W * h; j++) m[j] = (d[j * 4] + d[j * 4 + 2]) / 2 - d[j * 4 + 1];
            for (let y = 3; y < h - 3; y++) { let run = 0, best = 0, end = 0; for (let x = 0; x < W; x++) { const v = m[y * W + x], a = m[(y - 3) * W + x], b = m[(y + 3) * W + x], hit = Math.abs(a - b) < 9 && Math.abs(v - a) > 14; run = hit ? run + 1 : 0; if (run > best) { best = run; end = x; } } if (best > find) out.push(`${s.z.toFixed(2)}: row ${y + top}, ${best} dots to ${end}, ${m[(y - 3) * W + end]} ${m[y * W + end]} ${m[(y + 3) * W + end]}`); } } }
        return { looks: seen.size, out, walls, slits, url: out.length ? c.toDataURL("image/jpeg", 0.95) : "" }; }, [24, WALLED.includes(k)]);
      say(!r.out.length && r.looks > 120, `road ${k + 1}: no hair between the pieces of its ground at some 200 moments`, r.out.length ? `${r.out.length} lines: ${r.out.slice(0, 3).join(" · ")}` : ""); if (WALLED.includes(k)) say(!r.slits.length && r.walls > 240, `road ${k + 1}: no slit in its walls (${r.walls} walls looked at)`, r.slits.length ? `${r.slits.length} walls with one: ${r.slits.slice(0, 3).join(" · ")}` : ""); /* 31 Dec 2026: the pieces of a wall ended on different dots, and the grass shone through; seen by eye in the old iPhone engine */ if (SH && r.url) { fs.mkdirSync(SH, { recursive: true }); fs.writeFileSync(`${SH}/seam-${k + 1}.jpg`, Buffer.from(r.url.split(",")[1], "base64")); } await x.close();
    }
  } else {
    const { x, p } = await phone(spy); if (process.env.BIG) await p.evaluate(() => { window.__big = 1; }); const quiet = () => p.evaluate(() => { document.querySelectorAll("audio").forEach((a) => a.pause()); });
    const all = KIND === "roads" ? Array.from({ length: 40 }, (_, i) => "road " + (i + 1)) : KIND === "games" ? await p.evaluate(() => [...__quest.games]) : ["hub", "world 1", "bakery", "shop", "forge", "camino", "palace", "gate", "village", "cross", "rest"];
    let most = {}, mostLight = {}; const up = (m, r, name) => { for (const k in r) if (k !== "big" && r[k] > (m[k]?.[0] ?? -1)) m[k] = [r[k], name]; };
    if (KIND === "pages") await p.evaluate(() => { const q = __quest; q.fresh(200); Object.assign(q.save(), { gender: "girl", stage: 3, basics: 1, coins: 900 }); });
    for (const name of ONLY ?? all.filter((_, i) => i % parts === part)) {
      p.errs.length = 0; await p.evaluate(() => { __go(); __quest.sharpness(0); __quest.closeAll(); }); await wait(150); const rows = [], rowsLight = [], sharp = [];
      if (KIND === "roads") { const k = +name.slice(5) - 1; await p.evaluate(() => { window.__path = undefined; }); await p.evaluate((k) => { __quest.learn(k); __quest.path(k, true); }, k); await p.waitForFunction(() => window.__path?.run, null, { timeout: 30000 }); await wait(500); await p.evaluate(() => __path.run.steer(0)); await wait(1500); await p.evaluate(() => { __path.run.steer(null); }); }
      else if (KIND === "games") { await p.evaluate((g) => { if (g === "aventura") __quest.pickLevel(0, 0); else __quest.play(g, __quest.words.filter((w) => w.emoji).slice(0, 60), undefined, 10); }, name); await p.waitForFunction((g) => __quest.ready() && __quest.session()?.def.id === g, name, { timeout: 40000 }); /* (the adventure opens its map first: until 31 Dec 2026 the game before it was measured twice) */ await wait(500); }
      else { await p.evaluate((g) => { const [w, k] = g.split(" "); if (w === "hub") __quest.hub(); else if (w === "world") __quest.openStation(+k - 1); else __quest.engage(w); }, name); await wait(1300); }
      const at = process.env.AT ? process.env.AT.split(",").map(Number) : KIND === "roads" ? (process.env.FAR ? Array.from({ length: +process.env.FAR }, (_, i) => 12 + Math.round((i * 640) / +process.env.FAR)) : [20, 180, 340, 500, 600]) : KIND === "games" ? [0, 1, 2] : [0]; // a game: its beginning, and twice in the middle of playing
      await p.evaluate(() => __stop()); await wait(60);
      for (const z of at) {
        // on a road: another place of it. The road glides there first (its own change of picture), then it is drawn.
        if (KIND === "roads") await p.evaluate(async (z) => { const d = __path.run.debug(), s = d.s; if (typeof s.z === "number") { s.z = z; s.n = Math.min(24, Math.floor(z / 28)); } for (let i = 0; i < 24; i++) { __step(80); if (i % 4 === 0) await new Promise((k) => setTimeout(k, 4)); } }, z);
        if (KIND === "games" && z) { await p.evaluate(() => __go()); for (let i = 0; i < 9; i++) { await wait(110); await p.evaluate(() => { const c = __quest.session(); if (c && !c.over) { if (c.scene.listening?.()) c.scene.resume(); c.scene.solve?.(); } }); } await p.evaluate(() => __stop()); await wait(40); }
        rows.push(await p.evaluate(() => __count())); if (z === at[at.length >> 1] && SH) sharp.push(await p.evaluate((c) => eval(c).toDataURL("image/jpeg", 0.8), board));
        await p.evaluate(() => { __quest.sharpness(2); __step(1); }); rowsLight.push(await p.evaluate(() => __count())); if (z === at[at.length >> 1] && SH) sharp.push(await p.evaluate((c) => eval(c).toDataURL("image/jpeg", 0.9), board));
        await p.evaluate(() => { __quest.sharpness(0); __step(1); });
      }
      const top = (l) => { const m = {}; for (const r of l) for (const k in r) if (k === "big") { if (!((m.glass ?? 0) > r.glass)) m.big = r.big; } else m[k] = Math.max(m[k] ?? 0, r[k]); return m; }, A = top(rows), B = top(rowsLight), w = [...over(A, LIMIT), ...over(B, LIGHT).map((v) => "light: " + v), ...p.errs]; up(most, A, name); up(mostLight, B, name);
      say(!w.length && (A.pictures ?? 0) + (A.shapes ?? 0) > 0, name, w.length ? w.join(" | ") : process.env.TABLE ? JSON.stringify(A) + "  light " + JSON.stringify(B) : ""); void quiet;
      if (SH) { fs.mkdirSync(SH, { recursive: true }); sharp.forEach((u, i) => fs.writeFileSync(`${SH}/${name.replace(/ /g, "-")}-${i ? "light" : "full"}.jpg`, Buffer.from(u.split(",")[1], "base64"))); }
    }
    console.log("the most: " + Object.entries(most).map(([k, v]) => `${k} ${v[0]} (${v[1]})`).join(" · ")); console.log("light:    " + Object.entries(mostLight).map(([k, v]) => `${k} ${v[0]} (${v[1]})`).join(" · ")); await x.close();
  }
  await b.close(); console.log(`speed ${KIND}: ${n} looked at, ${bad} faults`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("UNDONE", e.message.split("\n")[0]); process.exit(2); });
