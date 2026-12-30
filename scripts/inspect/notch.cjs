// THE GAME AS AN APP ON A REAL PHONE: clock, camera and the line at the bottom take their room, and nothing of the game may lie under them. Photos of 30 Dec 2026: the buttons of the map lay under the clock, on an old and on a new iPhone;
// no test had ever told the page that a phone has such places.
//   QUEST_URL=... node scripts/inspect/notch.cjs [number of the phone, 1 to 5]     SHOTS=<folder> the pictures, with the places of the phone drawn in red
const { chromium } = require("playwright"), fs = require("fs"), PART = +process.argv[2] || 0, U = process.env.QUEST_URL, SH = process.env.SHOTS; let bad = 0, n = 0;
// [name, width and height the page gets, insets]: "old icon" = put on the home screen before 30 Dec 2026 (the page begins under the clock and ends as much too early), "icon" = after it (the page begins below the clock)
const PHONES = [["new iPhone, old icon", 440, 894, { top: 62, bottom: 34 }], ["new iPhone, icon", 440, 894, { top: 0, bottom: 34 }], ["old iPhone, old icon", 375, 647, { top: 20, bottom: 0 }], ["new iPhone on its side", 956, 440, { left: 62, right: 62, bottom: 20 }], ["old iPhone on its side", 667, 375, {}]];
const PAGES = ["hub", "world 1", "missions", "shop", "forge", "league", "album", "parent", "settings", "palace", "village", "cross", "letter", "chest", "visitor", "station 1", "game teach", "game neon", "game aventura", "road 1", "game snake", "players", "home", "title"];
const look = (i) => {
  const W = innerWidth, H = innerHeight, t = i.top || 0, l = i.left || 0, r = W - (i.right || 0), b = H - Math.max(0, (i.bottom || 0) - t), out = [];
  for (const e of document.querySelectorAll("button,a,input,[role=button],[data-own],[data-say],[data-line]")) {
    const q = e.getBoundingClientRect(), s = getComputedStyle(e); if (q.width < 4 || q.height < 4 || s.visibility === "hidden" || +s.opacity < 0.1) continue;
    const x = q.x + q.width / 2, y = q.y + q.height / 2; if (x < 0 || y < 0 || x > W || y > H) continue; const top = document.elementFromPoint(x, y); if (!top || !(e.contains(top) || top.contains(e))) continue; // something lies over it, or it has scrolled away
    const box = e.closest("[style*=overflow],.overflow-y-auto,.overflow-auto,.overflow-x-auto"); if (box) { const c = box.getBoundingClientRect(); if (c.top >= t - 1 && c.left >= l - 1 && c.right <= r + 1 && c.bottom <= b + 1) continue; }
    const u = [q.top < t - 1.5 && "clock", q.bottom > b + 1.5 && "line at the bottom", q.left < l - 1.5 && "left edge", q.right > r + 1.5 && "right edge"].filter(Boolean); if (u.length) out.push(`"${(e.ariaLabel || e.innerText || e.tagName).trim().replace(/\s+/g, " ").slice(0, 26)}" under the ${u.join(", ")}`);
  }
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch();
  for (const [phone, W, H, i] of PHONES.filter((_, i) => !PART || i === PART - 1)) {
    const x = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await x.newPage(), c = await x.newCDPSession(p), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
    await c.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: 0, right: 0, bottom: 0, ...i } }); await p.goto(U); await p.waitForFunction(() => window.__quest);
    const told = await p.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; document.body.append(d); const s = getComputedStyle(d), v = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat); d.remove(); return v; });
    if (told.join() !== [i.top || 0, i.right || 0, i.bottom || 0, i.left || 0].join()) throw Error("the browser does not know the edges of the phone: " + told);
    await p.evaluate(() => { const q = __quest; q.fresh(12); Object.assign(q.save(), { gender: "boy", stage: 3, basics: 1, coins: 900 }); q.closeAll(); q.setRoute(12); });
    for (const name of process.env.ONLY ? process.env.ONLY.split(",") : PAGES) {
      if (name !== "title") await p.evaluate(([name]) => { const q = __quest, [k, v] = name.split(" "); q.closeAll(); if (k === "game") return q.play(v, q.words.filter((w) => w.emoji).slice(0, 60), undefined, 2); if (k === "road") return void q.path(+v - 1); q.hub(); if (!["hub", "players", "title", "home", "station"].includes(k)) q.engage(k); }, [name]); const seen = (s) => p.waitForSelector(s, { timeout: 8000 });
      // a page counts only when it is really there
      if (name === "station 1") { await p.waitForTimeout(500); await p.evaluate(() => __quest.openStation(0)); await seen("[data-station-id]"); }
      if (name === "players") { await p.evaluate(() => __quest.engage("settings")); await p.getByText("¿Quién juega?").first().tap(); await seen("[data-players]"); }
      if (name === "home") { await p.evaluate(() => { localStorage.removeItem("familia.home"); }); await p.addInitScript(() => { window.__home = "ios"; window.__palDirect = 0; }); await p.reload(); await seen("[data-home-steps]"); }
      if (name === "title") { await p.evaluate(() => localStorage.clear()); await p.locator("[data-later]").tap(); await seen("[data-name]"); await p.locator("[data-name]").fill("Ana"); await p.locator("[data-name-done]").tap(); await p.locator("[data-animal=gato]").tap(); await seen("[data-pilgrim=boy]"); }
      await p.waitForTimeout(/^(game|road)/.test(name) ? 2600 : 900); const w = [...await p.evaluate(look, i), ...errs.splice(0)]; n++; if (w.length) bad++; console.log(w.length ? "BAD " : "ok  ", `${phone}: ${name}`, w.slice(0, 5).join(" | "));
      if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.evaluate((i) => { const d = document.createElement("div"); d.id = "zz"; d.style.cssText = `position:fixed;inset:0;z-index:99999;pointer-events:none;box-sizing:border-box;border:solid #f008;border-width:${i.top || 0}px ${i.right || 0}px ${Math.max(0, (i.bottom || 0) - (i.top || 0))}px ${i.left || 0}px`; document.body.append(d); }, i); await p.screenshot({ path: `${SH}/${phone}-${name}.png`.replace(/[ ,]+/g, "-") }); await p.evaluate(() => document.getElementById("zz").remove()); }
    }
    await x.close();
  }
  console.log(`notch: ${n} looks, ${bad} faults`); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("BAD  stopped: " + e.message.slice(0, 300)); process.exit(1); });
