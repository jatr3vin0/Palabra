/**
 * THE CAMPFIRE in the real app: a player walks a road, earns the fire, loses, and begins again. QUEST_URL=... node scripts/inspect/campfire.cjs [road] [out]
 * 1 the fire lights when he comes to it with three of four words right   2 after a loss the road begins at the fire, with all hearts, and he can finish it
 * 3 leaving with ✕ keeps it   4 a guesser gets no fire   5 after two more tries it has burnt down   6 a finished road has no fire left
 */
const { chromium } = require("playwright"), F = require("./family-year.cjs"), fs = require("fs");
const [W, H] = (process.env.SIZE || "393x750").split("x").map(Number); // SIZE=741x323: sideways
const K = +(process.argv[2] || 1), OUT = process.argv[3], k = K - 1, U = process.env.QUEST_URL; let bad = 0, taught = "";
const say = (ok, what, more = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", what, more); };
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, deviceScaleFactor: 2 }); await x.addInitScript(F.hands, F.VOICES); const p = await x.newPage(), errors = []; p.on("pageerror", (e) => errors.push(e.message));
  if (OUT) fs.mkdirSync(OUT, { recursive: true }); const shot = (n) => OUT && p.screenshot({ path: `${OUT}/${K}-${n}.png` });
  await p.goto(U + "favicon.png"); await p.evaluate(() => { sessionStorage.T0 = String(Date.UTC(2027, 0, 9, 16)); sessionStorage.seed = "5"; }); await p.goto(U); for (let i = 0; i < 200 && !(await p.evaluate(() => !!window.__quest)); i++) await p.waitForTimeout(100);
  await p.evaluate((k) => { const q = __quest, s = q.save(); s.gender = "girl"; s.route = k; q.closeAll(); for (let i = 0; i < k; i++) q.learn(i); q.closeAll(); }, k);
  const begin = async () => { await p.evaluate((k) => { __quest.closeAll(); window.__path = undefined; __quest.path(k); }, k); for (let i = 0; i < 200 && !(await p.evaluate(() => fam.where() === "road" && !!window.__path?.run)); i++) await p.evaluate(() => fam.run(300)); taught = await lesson(); };
  /** walks with this many wrong answers until the test of the page is true or the road is over */
  const walk = async (err, seed, until) => { await p.evaluate(F.fair, { policy: "walk", seed }); await p.evaluate(F.thumb, { offset: seed % 5, skip: seed % 10, slips: seed }); await p.evaluate((u) => { window.enough = u ? new Function("return " + u) : null; window.trap = (d) => { if (window.enough?.()) window.quit = true; }; }, until); return p.evaluate(F.road, { err, seed, stop: Infinity }); };
  const st = () => p.evaluate(() => { const r = window.__path?.run.state(); return { fires: r?.fires, task: r?.task, lives: r?.lives, max: r?.maxLives, camp: __quest.save().camp ?? null }; });
  // The opening lesson: a player has seen the picture of every word of his backpack just before the road. The tester gets the same: what the right sign of each word looks like, before every try.
  // (Until 29 Dec it only learned by walking, met the new words of road 40 unprepared and lost there by chance.)
  const lesson = () => p.evaluate(() => { const { link } = window.__path, own = Object.keys(link.pics), seen = new Map(JSON.parse(sessionStorage.getItem("word-images") || "[]")); let n = 0;
    const sig = (url) => { const d = url.match(/data:image[^")]+/)?.[0] || ""; let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d.charCodeAt(i), 16777619); return String(h); };
    for (const es of own) { const right = link.config.host.pair(es, "", own).find((o) => o.right); if (!right || right.label) continue; let img = null; const pen = new Proxy({}, { get: (_, k) => k === "drawImage" ? (i) => { img ??= i; } : k === "measureText" ? () => ({ width: 9 }) : k === "getTransform" ? () => new DOMMatrix() : () => {}, set: () => true }); right.paint(pen, 0, 0, 100); if (img?.toDataURL) { seen.set(es, sig(img.toDataURL())); n++; } }
    sessionStorage.setItem("word-images", JSON.stringify([...seen])); return n + " of " + own.length; });
  await p.evaluate(() => { window.immortal = false; delete __quest.save().camp; __quest.save().fell = {}; });
  await begin(); console.log("     the lesson showed", taught); const a = await st(), fires = a.fires.split(" "); say(fires.length === 2 && fires.every((f) => f.endsWith("-")) && a.task === 0, "a new road: two grey fires, first step", JSON.stringify(a)); await p.evaluate(() => fam.run(1500)); await shot("1-new");
  const first = parseInt(fires[0]);
  // walks well until he has the first fire, then loses all hearts by wrong answers
  await p.evaluate(() => { window.lost = false; window.trap = null; });
  await p.evaluate(F.fair, { policy: "walk", seed: 3 }); await p.evaluate(F.thumb, { offset: 1, skip: 2, slips: 3 });
  const w1 = await p.evaluate(async ([src]) => { const road = eval("(" + src + ")"); window.trap = (d) => { const f = __path.run.state().fires; if (f.includes("+") && !window.seenFire) { window.seenFire = d.s.n; window.fireAt = performance.now(); } if (window.seenFire && d.s.n > window.seenFire) { d.s.lives = 1; d.s.answerHearts = 1; window.slipRate = 1; } }; return road({ err: 0.01, seed: 3, stop: Infinity }); }, [F.road.toString().replace("window.slipRate = err;", "window.slipRate ??= err;")]);
  const c = await p.evaluate(() => ({ seen: window.seenFire, camp: __quest.save().camp ?? null })); say(c.seen === first && c.camp?.n === first && c.camp.k === k && c.camp.left === 2, "the fire burns when he comes to it", JSON.stringify(c)); say(!w1.won, "then he loses", JSON.stringify({ won: w1.won, where: w1.where, wrong: w1.wrong })); await p.evaluate(() => fam.run(2500)); await shot("2-lost");
  await p.evaluate(() => { window.slipRate = undefined; window.trap = null; window.seenFire = undefined; });
  await begin(); const d = await st(); say(d.task === first && d.fires.startsWith(first + "+") && d.lives === d.max && d.camp.left === 1, "he goes on from the fire with all hearts", JSON.stringify(d)); await p.evaluate(() => fam.run(1600)); await shot("3-goes-on"); await p.evaluate(() => fam.run(2500)); await shot("4-walks");
  await p.evaluate(() => { document.querySelector("[data-path] [aria-label=Salir]")?.click(); fam.run(1500); }); const e = await st(); say(e.camp?.left === 1, "leaving keeps it", JSON.stringify(e.camp));
  await begin(); const g = await st(); say(g.task === first && g.camp.left === 0, "second time from the fire", JSON.stringify(g)); await p.evaluate(() => { window.trap = (d) => { d.s.lives = 1; d.s.answerHearts = 1; }; window.slipRate = 1; });
  await p.evaluate(F.fair, { policy: "walk", seed: 4 }); await p.evaluate(F.thumb, { offset: 1, skip: 2, slips: 4 }); const w2 = await p.evaluate(F.road, { err: 1, seed: 4, stop: Infinity }); await p.evaluate(() => fam.run(2500)); say(!w2.won && !(await st()).camp, "two tries and it has burnt down", JSON.stringify([w2.won, (await st()).camp]));
  // a guesser: every answer a coin
  await p.evaluate(() => { window.trap = null; window.immortal = true; window.slipRate = undefined; }); await begin(); const h = await st(); say(h.task === 0, "without a fire the road begins at the first step", JSON.stringify(h)); await p.evaluate(F.fair, { policy: "walk", seed: 6 }); await p.evaluate(F.thumb, { offset: 1, skip: 2, slips: 6 });
  const w3 = await p.evaluate(F.road, { err: 0.95, seed: 6, stop: Infinity }); say(true, "who answers nearly all wrong (hearts held up by the test)", JSON.stringify({ won: w3.won, asked: w3.asked, wrong: w3.wrong })); say(!(await st()).camp, "gets no fire");
  await p.evaluate(() => { window.immortal = false; }); await p.evaluate((k) => { __quest.save().camp = { k, n: +0, t: 60, left: 2 }; }, k); await p.evaluate((n) => { __quest.save().camp.n = n; }, parseInt(fires[1])); await begin(); const m = await st(); say(m.task === parseInt(fires[1]) && m.fires === fires.map((f) => parseInt(f) + "+").join(" "), "the second fire", JSON.stringify(m)); await p.evaluate(() => fam.run(1600)); await shot("5-second");
  await p.evaluate(F.fair, { policy: "walk", seed: 8 }); await p.evaluate(F.thumb, { offset: 1, skip: 2, slips: 8 }); const w4 = await p.evaluate(F.road, { err: 0, seed: 8, stop: Infinity }); await p.evaluate(() => fam.run(3500)); const z = await p.evaluate((k) => ({ camp: __quest.save().camp ?? null, stars: Object.entries(__quest.save().stars).filter(([n]) => n.startsWith("camino-")) }), k); say(w4.won && !z.camp, "from the second fire to the end; no fire is left", JSON.stringify({ ...z, asked: w4.asked, seconds: w4.seconds })); await shot("6-won");
  say(!errors.length, "no page errors", errors.slice(0, 3).join(" | ")); console.log("FAULTS", bad); await b.close(); process.exit(bad ? 1 : 0);
})();
