const { chromium, webkit } = require("playwright");
// Exit code 1 when the game or the road does not come. (Until 29 Dec 2026 it only printed what it saw.)
let bad = 0;
(async () => { for (const [engine, kind] of [["chromium", chromium], ["webkit", webkit]]) { const b = await kind.launch().catch((e) => { if (engine === "webkit" && /Executable doesn.t exist/.test(e.message)) return null; throw e; }); if (!b) { console.log("no WebKit on this computer"); continue; }
for (const [what, re, times] of [["game file missing once", /assets\/quest-.*\.js/, 1], ["game file missing twice", /assets\/quest-.*\.js/, 2], ["style missing once", /assets\/quest-.*\.css/, 1], ["roads missing once", /road\.gen/, 1], ["roads missing three times", /road\.gen/, 3], ["nothing missing", /xxxx/, 0]]) {
  const x = await b.newContext({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" }), p = await x.newPage(); let n = 0, loads = 0; const said = []; p.on("load", () => loads++); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) said.push(m.text().slice(0, 120)); });
  await p.route(re, (r) => n++ < times ? r.fulfill({ status: 404, body: "gone" }) : r.continue()); await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/");
  const ok = await p.waitForFunction(() => window.__quest && document.getElementById("root").childElementCount && getComputedStyle(document.documentElement).height, null, { timeout: 30000 }).then(() => true, () => false); await p.waitForTimeout(9000);
  const road = await p.evaluate(async () => { const q = __quest, s = q.save(); s.gender = "boy"; s.route = 1; q.learn(0); q.learn(1); q.closeAll(); q.path(1); for (let i = 0; i < 400; i++) { if (window.__path?.run && document.querySelector('[data-path="2"]')) return "road opens"; await new Promise((r) => setTimeout(r, 100)); } return "no road, session " + q.session()?.def?.id; }).catch((e) => e.message.slice(0, 90));
  const left = await p.evaluate(() => sessionStorage.getItem("again"));
  // A renamed file can make the route miss every request. Require all
  // deliberate losses and at least one more request for recovery.
  if (!ok || road !== "road opens" || left !== null || (times ? n <= times : n !== 0)) {
    bad++;
    console.log("BAD", engine, what, "expected losses", times, "saw requests", n, said.slice(-3).join(" / "));
  }
  console.log(engine, what, "| game there:", ok, "| page loads:", loads, "| requests:", n, "|", road, "| left behind:", left); await x.close(); }
await b.close(); } process.exit(bad ? 1 : 0); })();
