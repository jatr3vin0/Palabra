// HOW MUCH MEMORY DOES EVERY PAGE, GAME AND ROAD TAKE? In the iPhone engine (WebKit) the big map took 700 MB more every second, up to 10 GB (30 Dec 2026): a phone throws such a page out, and the other
// tests on the same computer became late "by bad luck". Every page is opened in one browser, one after the other, as in a long evening; it may not grow while it only stands there, and it may not hold too much.
//   node scripts/inspect/page-memory.cjs pages|games|roads      QUEST_URL=...  ENGINES=webkit,chromium
const pw = require("playwright"), { execSync } = require("child_process");
const MOST = 2600, GROWS = 450; // MB at double sharpness; an ordinary page takes 900 to 1,300 and stands still
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** The memory of OUR browser alone: its process and everything it started (other tests run beside this one). */
const memory = () => { const all = execSync("ps -eo pid,ppid,rss", { maxBuffer: 1e8 }).toString().trim().split("\n").slice(1).map((l) => l.trim().split(/\s+/).map(Number)); const mine = new Set([process.pid]); for (let n = 0; n !== mine.size;) { n = mine.size; for (const [p, pp] of all) if (mine.has(pp)) mine.add(p); } return Math.round(all.reduce((s, [p, , r]) => s + (mine.has(p) && p !== process.pid ? r / 1024 : 0), 0)); };
const PAGES = ["hub", "world 1", "world 20", "world 40", "missions", "bakery", "shop", "forge", "celeste", "camino", "league", "album", "parent", "settings", "picker", "palace", "gate", "village", "barrier", "cross", "rest", "letter", "daily", "chest", "card", "visitor", "teach", "station 2", "station 40", "hub"];
let bad = 0, done = 0;
async function one(kind, engine) {
  const b = await pw[engine].launch(), x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true, serviceWorkers: "block", deviceScaleFactor: 2 }), p = await x.newPage(); p.setDefaultTimeout(40000);
  await p.goto(process.env.QUEST_URL); await p.waitForFunction(() => window.__quest);
  await p.evaluate(() => { const q = __quest; q.fresh(200); Object.assign(q.save(), { gender: "girl", stage: 3, basics: 1, coins: 900 }); q.closeAll(); q.setRoute(40); });
  const all = kind === "pages" ? PAGES : kind === "games" ? await p.evaluate(() => __quest.games) : Array.from({ length: 40 }, (_, i) => "road " + (i + 1));
  await wait(1500); if (!(memory() > 100)) { console.log("the memory of this browser cannot be read on this computer"); process.exit(4); }
  for (const name of all) {
    await p.evaluate(([kind, name]) => { const q = __quest, [n, v] = name.split(" "); q.closeAll(); if (kind === "games") return q.play(n, q.words.filter((w) => w.emoji).slice(0, 60), undefined, 5); if (kind === "roads") return void q.path(+v - 1); q.setRoute(n === "world" ? +v : 40); if (n === "station") return q.openStation(+v); q.hub(); if (n !== "hub") q.engage(n); }, [kind, name]);
    const seen = []; for (let i = 0; i < 4; i++) { await wait(i ? 1300 : 2200); seen.push(memory()); if (seen.at(-1) > 6000) break; }
    const grows = seen.at(-1) - seen[0], ok = grows < GROWS && Math.max(...seen) < MOST; done++; if (!ok) bad++;
    console.log(ok ? "ok  " : "BAD ", engine, name, "MB:", seen.join(" ")); if (seen.at(-1) > 6000) break;
  }
  await Promise.race([b.close(), wait(10000)]);
}
(async () => { for (const e of (process.env.ENGINES || "webkit,chromium").split(",")) await one(process.argv[2] || "pages", e); console.log(`memory: ${done} places, ${bad} faults`); process.exit(bad ? 1 : 0); })().catch((e) => { console.log("BAD  stopped: " + e.message.slice(0, 300)); process.exit(1); });
