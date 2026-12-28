// how much memory one long visit takes: games, roads, map, again and again in the same page (JS heap, pictures decoded, whole renderer process)
const { chromium } = require("playwright"), { execSync } = require("child_process");
(async () => { const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, deviceScaleFactor: 3 }), p = await x.newPage(); p.setDefaultTimeout(60000);
  await p.addInitScript(() => { const all = [], pics = [], mk = document.createElement.bind(document); document.createElement = (n, ...a) => { const e = mk(n, ...a); if (/^canvas$/i.test(n)) all.push([new WeakRef(e), (new Error().stack || "").split("\n").slice(2, 5).map((s) => (/:(\d+:\d+)\)?$/.exec(s) || [])[1]).join(" < ")]); return e; };
    const O = window.OffscreenCanvas; if (O) window.OffscreenCanvas = class extends O { constructor(...a) { super(...a); all.push([new WeakRef(this), "off"]); } };
    const I = window.Image; window.Image = class extends I { constructor(...a) { super(...a); pics.push(new WeakRef(this)); } }; const cb = window.createImageBitmap; window.createImageBitmap = async (...a) => { const r = await cb(...a); pics.push(new WeakRef(r)); return r; };
    window.canv_ = () => { const by = {}; let sum = 0, n = 0, ip = 0, ni = 0; for (const [w, at] of all) { const c = w.deref(); if (!c) continue; const mb = c.width * c.height * 4 / 1e6; sum += mb; n++; by[at] = (by[at] || 0) + mb; } for (const w of pics) { const c = w.deref(); if (!c) continue; ni++; ip += (c.naturalWidth || c.width) * (c.naturalHeight || c.height) * 4 / 1e6; } return `canvases ${n} = ${sum | 0} MB, pictures held ${ni} = ${ip | 0} MB decoded | ` + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ": " + (v | 0)).join(" ; "); }; });
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest?.save); await p.waitForTimeout(3000);
  const cdp = await x.newCDPSession(p); await cdp.send("Performance.enable"); const root = b._connection ? 0 : 0;
  const rss = () => { const l = execSync("ps -eo pid,ppid,rss,args").toString().split("\n").filter((l) => l.includes("--type=renderer") && l.includes(process.env.TAG || "")); return l; };
  const mine = async () => { await cdp.send("HeapProfiler.enable").catch(() => {}); await cdp.send("HeapProfiler.collectGarbage").catch(() => {}); const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((q) => [q.name, q.value])); const sys = await (await b.newBrowserCDPSession()).send("SystemInfo.getProcessInfo").catch(() => null); const r = sys?.processInfo.filter((q) => q.type === "renderer").map((q) => +execSync(`ps -o rss= -p ${q.id}`).toString() / 1024 | 0); return `heap ${(m.JSHeapUsedSize / 1e6).toFixed(0)} MB, nodes ${m.Nodes}, process ${r} | ${await p.evaluate(() => canv_())}`; };
  console.log("map", await mine());
  await p.evaluate(() => { const q = __quest, s = q.save(); s.gender = "boy"; s.route = 20; for (let i = 0; i <= 20; i++) q.learn(i); q.closeAll(); });
  const ids = await p.evaluate(() => __quest.games); const N = +(process.argv[2] || 18);
  for (let i = 0; i < N; i++) { const id = ids[(i * 7) % ids.length];
    if (i % 4 === 3) { await p.evaluate((k) => { __quest.closeAll(); __quest.path(k); }, i % 40); await p.waitForTimeout(3500); }
    else { await p.evaluate((id) => { __quest.closeAll(); id === "aventura" ? __quest.pickLevel(0, 0) : __quest.play(id); }, id).catch((e) => console.log(id, e.message.split("\n")[0])); await p.waitForTimeout(1600); }
    if (i % 5 === 4) { await p.evaluate(() => { __quest.closeAll(); __quest.hub(); }); await p.waitForTimeout(1200); }
    if (i % 3 === 2) console.log(i + 1, await mine()); }
  await b.close(); })();
