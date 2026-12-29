// THE FIRST MINUTES OF A NEW CHILD, to be looked at: a picture of every new place, from the title page over the first lesson and road to the third stop.
//   BUILD=<built site> OUT=<folder> SIZE=393x750 node scripts/final/first-look.cjs [stops=3]        (SIZE=741x323 for sideways)
// The child (test-4/child.cjs) touches only what can be seen and answers by what it has heard. Only the walking of the roads and the playing of the games is shortened (the family's test and the contract walk and play them).
process.env.PORT4 ??= "8224"; const K = require("../inspect/test-4/kit.cjs"), C = require("../inspect/test-4/child.cjs"), fs = require("fs"), out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
(async () => { await K.serve?.(); const x = await K.phone(K.site("look"), { deviceScaleFactor: 1 }); await C.hear(x); const p = await K.open(x), o = { who: "girl" }; let n = 0, last = "", stops = +(process.argv[2] || 3); const log = [];
  const pic = async (name) => { const f = `${String(++n).padStart(3, "0")}-${name.replace(/[^\wáéíóúñü-]+/gi, "_").slice(0, 40)}.png`; await p.screenshot({ path: `${out}/${f}` }).catch(() => {}); };
  o.each = async (s) => { const cards = s.all.filter((b) => b.find || b.word).length, at = [s.title ? "title" + (o.chosen ? "2" : "") : "", s.meet ?? "", s.stage ?? "", s.screen ?? "", cards, s.meet === "basics" ? s.did : ""].join(" "); if (at !== last) { last = at; await K.wait(420); await pic(at.trim() || "page"); log.push(at); } };
  const route = () => p.evaluate(() => __quest.save().route ?? 0), t0 = Date.now(); let roads = 0, plays = 0;
  while ((await route()) < stops && Date.now() - t0 < 230000) {
    const r = await C.go(p, (s) => (s.road && !s.meet) || (s.screen === "play" && !s.meet && !s.road), o, 120000); // a word round of eight words with misses takes more than a minute
    if (!r.ok) { await pic("STANDS-STILL"); console.log("stands still:", JSON.stringify({ screen: r.s.screen, meet: r.s.meet, buttons: r.s.all?.map((b) => b.a) })); break; }
    await K.wait(1600);
    if (r.s.road) { await pic(`road-${++roads}`); await p.waitForFunction(() => window.__path?.win, null, { timeout: 15000 }); await K.wait(2500); await pic(`road-${roads}-later`); await p.evaluate(() => __path.win()); }
    else { const id = await p.evaluate(() => __quest.session()?.def.id); await pic(`game-${++plays}-${id}`); await p.evaluate(() => { const c = __quest.session(); c.progress = c.goal; c.finish(true); }); }
    await p.waitForFunction(() => document.body.dataset.screen === "result" || document.querySelector("[data-result]"), null, { timeout: 20000 }).catch(() => {}); await K.wait(1500); await pic("result"); }
  console.log(`${n} pictures, ${roads} roads, ${plays} games, at stop ${await route()}, page errors: ${JSON.stringify(await p.evaluate(() => window.__errs))}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await x.close(); await K.stop?.(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
