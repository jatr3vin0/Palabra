// HOW THE SCREENS LOOK. 22 pages, all 55 games and 8 roads, upright and sideways, against the pictures a person has approved (quality/approved/screens). The clock and the dice are ours, so the same program paints the same
// picture; small things that move may differ, a page that looks different may not.
//   node quality/screens.cjs check p|l                                  ends with 0: all look as approved · 3: a person has to look (old and new side by side in .quality/review/screens-p.jpg) · 1: a screen is empty or does not open
//   node quality/screens.cjs accept <name-p,name-l|all> --by <who> --saw "<what is new>"      after looking
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), F = require("../scripts/inspect/family-year.cjs"), { createHash } = require("crypto");
const R = path.join(__dirname, "approved/screens"), T = path.join(__dirname, "approved/screens.tsv"), W = path.join(process.env.QUALITY_DIR || path.join(__dirname, "../.quality"), "review/screens"), U = process.env.QUEST_URL || "http://127.0.0.1:8150/", E = JSON.parse(fs.readFileSync(path.join(__dirname, "expected/things.json"), "utf8"));
const PAGES = ["title", "map:0", "map:20", "map:40", "settings", "album", "missions", "shop", "forge", "daily", "world", "teach", "letter", "league", "parent", "chest:camp", "visitor:mercader", "village:0", "village:2", "palace", "station:0", "station:12"], ROADS = [1, 5, 10, 15, 22, 30, 33, 40], NAMES = [...PAGES, ...E.games.map((g) => "game:" + g), ...ROADS.map((k) => "road:" + k)];
const SIZE = { p: [393, 750], l: [741, 323] }, [, , cmd, what, ...rest] = process.argv, file = (n) => n.replace(":", "-") + ".webp", mark = (f) => createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 12);

function table() {
  const rows = new Map();
  for (const line of (fs.existsSync(T) ? fs.readFileSync(T,"utf8") : "").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const fields = line.split("\t"), id = fields[0];
    if (rows.has(id) || fields.length < 5 || fields.slice(0,5).some(s => !s.trim())) {
      console.log("LOOK incomplete or duplicate approval for",id);
      process.exit(3);
    }
    rows.set(id, fields);
  }
  return rows;
}

async function open(p, name, wait = 4200) { // the page as a child meets it; all time is made by hand
  const [k, v] = name.split(":"); await p.goto(U + "favicon.png"); await p.evaluate(() => { sessionStorage.T0 = String(Date.UTC(2027, 0, 9, 16)); sessionStorage.seed = "7"; localStorage.clear(); }); await p.goto(U); for (let i = 0; i < 300 && !(await p.evaluate(() => !!window.__quest)); i++) await p.waitForTimeout(50);
  const steady = async (ms) => { for (let i = 0; i < 3; i++) { await p.evaluate((n) => fam.run(n), Math.ceil(ms / 3)); await p.waitForLoadState("networkidle").catch(() => {}); await p.waitForTimeout(120); } };
  if (k !== "title") await p.evaluate(([k, v]) => { const q = __quest; q.fresh(k === "map" || k === "station" ? +v : 5); const s = q.save(); Object.assign(s, { gender: "girl", basics: 1, coins: 1234, palace: undefined }); for (let i = 0; i <= Math.min(6, s.route); i++) q.learn(i); q.closeAll(); q.hub(); }, [k, v]);
  await steady(900); if (k !== "title" && k !== "map") await p.evaluate(([k, v]) => { const q = __quest; if (k === "game") q.play(v, q.words.filter((w) => ["pan", "sol", "gato", "perro", "casa", "agua", "libro", "mesa"].includes(w.es)), undefined, 1); else if (k === "road") { for (let i = 0; i < +v; i++) q.learn(i); q.path(+v - 1); } else if (k === "station") q.openStation(+v); else if (k === "settings" || k === "missions") document.querySelector(`[aria-label=${k === "settings" ? "Ajustes" : "Misiones"}]`)?.click(); else if (k === "village") q.engage(k, q.villages[+v].id); else q.engage(k, v); }, [k, v]);
  if (k === "road") for (let i = 0; i < 100 && (await p.evaluate(() => fam.where())) !== "road"; i++) { await p.evaluate(() => fam.run(300)); await p.waitForTimeout(60); }
  await steady(k === "game" ? wait : k === "road" ? 2400 : 1800);
}
async function shoot(v, names, wait) {
  const b = await chromium.launch(), [w, h] = SIZE[v], out = new Map(), todo = [...names]; fs.mkdirSync(W, { recursive: true });
  await Promise.all([0, 1].map(async () => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }); await c.addInitScript(F.hands, F.VOICES); let p = await c.newPage(), err = []; const listen = () => p.on("pageerror", (e) => err.push(e.message.slice(0, 160))); listen();
    while (todo.length) { const n = todo.shift(); err = []; try { await open(p, n, wait); out.set(n, { png: (await p.screenshot()).toString("base64"), err: err.filter((e) => !/ResizeObserver/.test(e))[0] }); } catch (e) { out.set(n, { err: String(e.message).split("\n")[0] }); await p.close(); p = await c.newPage(); listen(); } } }));
  return { b, out };
}
const compare = async ([a, z]) => { // two pictures as a grid of 1,000 soft spots: how many differ clearly, and is there anything to be seen at all
  const im = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; }, [x, y] = [await im(z), a && await im(a)], W0 = x.width, H0 = x.height, k = Math.sqrt(1000 / (W0 * H0)), W = Math.round(W0 * k), H = Math.round(H0 * k), spots = (i) => { let c = document.createElement("canvas"), w = W0, h = H0; c.width = w; c.height = h; c.getContext("2d").drawImage(i, 0, 0, w, h); while (w > W * 2) { const d = document.createElement("canvas"); d.width = w >> 1; d.height = h >> 1; const g = d.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, d.width, d.height); c = d; w = d.width; h = d.height; } const d = document.createElement("canvas"); d.width = W; d.height = H; const g = d.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  const n = spots(x); let lo = 255, hi = 0; for (let i = 0; i < n.length; i += 4) { const l = (n[i] + n[i + 1] + n[i + 2]) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l); } const c = document.createElement("canvas"); c.width = W0 >> 1; c.height = H0 >> 1; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(x, 0, 0, c.width, c.height); const half = c.toDataURL("image/webp", 0.62);
  let off = 0; if (y) { const o = spots(y); for (let i = 0; i < n.length; i += 4) if (Math.max(Math.abs(n[i] - o[i]), Math.abs(n[i + 1] - o[i + 1]), Math.abs(n[i + 2] - o[i + 2])) > 30) off++; } return { empty: hi - lo < 40, off: y ? off / (W * H) : null, half };
};
(async () => {
  if (cmd === "accept") { const by = rest[rest.indexOf("--by") + 1], saw = rest[rest.indexOf("--saw") + 1]; if (!rest.includes("--by") || !rest.includes("--saw") || !by || !saw) { console.log("say who looked (--by) and what was seen (--saw)"); process.exit(2); }
    const t = table(), list = what === "all" ? fs.readdirSync(W).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)) : what.split(",").map((n) => n.replace(":", "-")); fs.mkdirSync(R, { recursive: true }); for (const n of list) { const f = path.join(W, n + ".webp"); if (!fs.existsSync(f)) { console.log("there is no new picture of", n); process.exit(2); } fs.copyFileSync(f, path.join(R, n + ".webp")); t.set(n, [n, mark(f), new Date().toISOString().slice(0, 10), by, saw]); }
    fs.writeFileSync(T, "#screen\tfingerprint\tday\twho\twhat was seen\n" + [...t.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((r) => r.join("\t")).join("\n") + "\n"); console.log(list.length, "approved"); return; }
  const t = table(), v = what === "l" ? "l" : "p", names = process.env.NAMES ? process.env.NAMES.split(",") : NAMES, { b, out } = await shoot(v, names), p = await b.newPage(); let bad = 0; const look = [];
  const refOf = (id) => { const f = path.join(R, file(id)); return fs.existsSync(f) && t.get(id.replace(":", "-"))?.[1] === mark(f) ? "data:image/webp;base64," + fs.readFileSync(f).toString("base64") : null; }, MOST = +(process.env.MOST || 0.2);
  // the little demonstration at the start of a game comes and goes, and a crowded computer takes a page before it has come to rest: a picture that looks different is taken twice more (a game a moment earlier and a moment later), and
  // the most similar one counts. What really changed looks different all three times.
  for (const wait of [3600, 5000]) { const again = []; for (const n of names) { const r = out.get(n), old = refOf(`${n}-${v}`); if (r?.png && !r.err && old) { r.off ??= (await p.evaluate(compare, [old, "data:image/png;base64," + r.png])).off; if (r.off > MOST) again.push(n); } }
    if (!again.length || again.length > 12) break; const more = await shoot(v, again, wait); await more.b.close(); for (const n of again) { const r = more.out.get(n); if (r?.png && !r.err) { r.off = (await p.evaluate(compare, [refOf(`${n}-${v}`), "data:image/png;base64," + r.png])).off; if (r.off < out.get(n).off) out.set(n, r); } } }
  for (const n of names) { const r = out.get(n), id = `${n}-${v}`, ref = path.join(R, file(id)); if (r.err) { bad++; console.log("BAD ", id, "does not open or breaks:", r.err); if (!r.png) continue; }
    const known = fs.existsSync(ref) && t.get(id.replace(":", "-"))?.[1] === mark(ref), old = known ? "data:image/webp;base64," + fs.readFileSync(ref).toString("base64") : null, c = await p.evaluate(compare, [old, "data:image/png;base64," + r.png]); fs.writeFileSync(path.join(W, file(id)), Buffer.from(c.half.split(",")[1], "base64"));
    if (c.empty) { bad++; console.log("BAD ", id, "is empty or all of one color"); } else if (old && c.off <= MOST) { if (!r.err) console.log("ok  ", id, Math.round(c.off * 100) + " % different"); } else { look.push([id, old, c.half, old ? Math.round(c.off * 100) + " % different" : "nobody has approved it"]); console.log("LOOK", id, look.at(-1)[3]); } }
  if (look.length) { await p.setViewportSize({ width: 1600, height: 900 }); await p.setContent(`<body style="margin:8px;font:13px sans-serif;display:flex;flex-wrap:wrap;gap:8px">${look.map(([n, a, z, y]) => `<div><b>${n}</b> ${y}<br>${a ? `<img src="${a}"> ` : ""}<img src="${z}"></div>`).join("")}</body>`); const s = path.join(W, `../screens-${v}.jpg`); await p.screenshot({ path: s, fullPage: true, type: "jpeg", quality: 80 }); console.log("look at", s, "(left approved, right today)"); }
  console.log(names.length, "screens,", bad, "broken,", look.length, "to be looked at"); await b.close(); process.exit(bad ? 1 : look.length ? 3 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
