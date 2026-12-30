// AN OLDER IPHONE PLAYS PALABRA. 30 Dec 2026: the first child of the family to open the game had an old iPhone and the first game stopped at once ("Algo ha fallado"); every test until then ran in the newest engines.
//   bash quality/old-engine.sh node scripts/inspect/old-phone.cjs first|pages|games|roads [part/parts]        QUEST_URL=...   SHOTS=<folder> pictures to look at
// first = from an empty phone: name, animal, hero, map, the first game with the finger, to its end · pages, games, roads = every one of them is opened and played for a moment. Any error of the page is a fault.
const { webkit } = require("playwright"), fs = require("fs"), KIND = process.argv[2] || "first", [part, parts] = (process.argv[3] || "0/1").split("/").map(Number), U = process.env.QUEST_URL, SH = process.env.SHOTS, ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0, n = 0; const say = (ok, name, why = "") => { n++; if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", name, why); };
const PAGES = ["hub", "world 1", "world 20", "world 40", "missions", "bakery", "shop", "forge", "celeste", "camino", "league", "album", "parent", "settings", "picker", "palace", "gate", "village", "barrier", "cross", "rest", "letter", "daily", "chest", "card", "visitor", "teach", "station 1", "station 40"];
(async () => {
  const b = await webkit.launch(), x = await b.newContext({ viewport: { width: 375, height: 647 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await x.newPage(), errs = []; p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errs.push(e.message.slice(0, 160))); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|play\(\)|NotAllowed|not supported/i.test(m.text())) errs.push("console: " + m.text().slice(0, 160)); });
  const shot = async (name) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: `${SH}/${name.replace(/ /g, "-")}.png` }); } };
  const fine = async () => { const w = errs.splice(0); if (await p.locator("[data-broke]").count()) w.push("the sign \"Algo ha fallado\""); return [...new Set(w)].slice(0, 3).join(" | "); };
  const quiet = () => { HTMLMediaElement.prototype.play = function () { setTimeout(() => { this.dispatchEvent(new Event("playing")); setTimeout(() => { this.onended && this.onended(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 60); }, 5); return Promise.resolve(); }; };
  await p.addInitScript(quiet); await p.addInitScript((k) => { if (k) window.__palDirect = 0; }, KIND === "first");
  await p.goto(U);
  const facts = await p.evaluate(() => { let look = true; try { new RegExp("(?<=a)b"); } catch { look = false; } return { look, mix: CSS.supports("color", "color-mix(in oklab, red, red)") }; }); if (facts.look || facts.mix) throw Error("this is not an old engine: " + JSON.stringify(facts));
  say(await p.evaluate(() => typeof CanvasRenderingContext2D.prototype.roundRect === "function" && !/native code/.test(String(CanvasRenderingContext2D.prototype.roundRect))), "what an old iPhone does not know is handed to it (src/quest/older.ts)");
  if (KIND === "first") {
    await p.waitForSelector("[data-players],[data-home-steps]"); if (await p.locator("[data-later]").count()) await p.locator("[data-later]").tap();
    await p.locator("[data-name]").fill("Ana"); await shot("1-name"); await p.locator("[data-name-done]").tap(); await p.waitForSelector("[data-animal=conejo]"); await wait(500); await shot("2-animal"); say(true, "a name is written", await fine());
    const veil = await p.evaluate(() => { const g = [...document.querySelectorAll("[data-players] div")].map((e) => getComputedStyle(e).backgroundImage).filter((s) => s.includes("linear-gradient")); return g.length; }); say(veil > 0, "the dark shade behind the title is painted");
    await p.locator("[data-animal=conejo]").tap(); await p.locator("[data-pilgrim=boy]").tap(); await wait(400); await shot("3-hero"); await p.locator(".pal-start .pal-next").tap(); say(!(await fine()), "the hero is chosen");
    let seen = "", at = Date.now(), end = false; const steps = new Set(), scene = () => p.evaluate(() => { const c = window.__quest?.session?.(); return { screen: document.body.dataset.screen ?? "", meet: document.querySelector("[data-meet]") ? 1 : 0, right: c?.correct ?? 0, over: !!c?.over, road: !!document.querySelector("[data-path] canvas") }; });
    while (Date.now() - at < 300e3) { // like a child: what shines is tapped, words are looked at, answers are given
      const s = await scene(), w = await p.locator("[data-broke]").count(); if (w) break; const key = s.screen + (s.meet ? " words" : ""); if (key !== seen) { steps.add(key); seen = key; await shot("4-" + steps.size + "-" + key); }
      if (s.screen === "result") { end = true; await wait(900); await shot("5-end"); break; }
      if (s.meet) { // the finger of silent-lesson.cjs
        const at = await p.evaluate(() => { const m = document.querySelector("[data-meet]"); if (!m) return null; const n = m.dataset.now || m.querySelector("[data-now]")?.dataset.now || "", kind = m.dataset.meet; let el = null; if (kind === "basics") { el = m.querySelector(`[aria-label="${n}"]`); if (!el) return null; } else if (kind === "see") el = m.querySelector("[data-word]"); else if (kind === "recap" || kind === "find") el = [...m.querySelectorAll("[data-match],[data-find]")].find((e) => (e.dataset.match ?? e.dataset.find) === n); el ||= [...m.querySelectorAll("button")].find((e) => /jugar|play|go/i.test(e.getAttribute("aria-label") || e.textContent)) || [...m.querySelectorAll("button")].pop(); const r = el?.getBoundingClientRect(); return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; });
        if (at) await p.touchscreen.tap(...at); await wait(300); continue;
      }
      if (s.road) { // the first road runs; then he goes back and picks the first game of the city, as the child did
        await wait(3500); const w = await fine(); say(!w, "the first lesson and the first road", w); await shot("4-road"); await p.evaluate(() => { __quest.closeAll(); __quest.hub(); }); await wait(900); await p.evaluate(() => __quest.openStation(0)); await p.waitForSelector("[data-station-id=ciudad]"); await shot("4-city"); await p.locator("[data-game]").first().tap(); await wait(600); continue;
      }
      if (s.screen === "play") { await p.evaluate(() => { const c = __quest.session(); if (!c || c.over) return; try { if (c.scene.listening?.()) c.scene.resume(); c.scene.solve?.(); } catch (e) { console.error("solve " + e.message); } }); await wait(160); continue; }
      await wait(400);
    }
    const w = await fine(), r = await scene(); say(end && !w, "the first game is played to its end", w || (end ? `${r.right} right` : "stopped at " + JSON.stringify(r) + " after " + [...steps].join(" > ")));
    { const y = await b.newContext({ viewport: { width: 375, height: 647 } }), q = await y.newPage(); const sign = async (init) => { if (init) await q.addInitScript(init); await q.goto(U); await wait(700); return q.locator("#oldphone").count(); }; const no = await sign(), yes = await sign(() => { delete window.CSSLayerBlockRule; }); await shot("6"); if (SH) await q.screenshot({ path: SH + "/6-too-old.png" }); say(!no && yes === 1, "a phone that is still older gets a sign what to do, this one does not", `${no}/${yes}`); await y.close(); }
    const saved = await p.evaluate(() => { __quest.closeAll(); __quest.hub(); return __quest.copyNow?.(); }).then(() => p.reload()).then(() => p.waitForSelector("[data-players=who]")).then(() => p.locator("[data-own]").first().innerText()).catch((e) => e.message.slice(0, 90)); say(saved === "Ana", "after closing and opening it is Ana who may go on", saved);
  } else {
    await p.waitForFunction(() => window.__quest); await p.evaluate(() => { const q = __quest; q.fresh(200); Object.assign(q.save(), { gender: "girl", stage: 3, basics: 1, coins: 900, gear: Object.fromEntries(["belt", "shoes", "breastplate", "shield", "helmet", "sword"].map((g) => [g, 8])) }); q.closeAll(); q.setRoute(40); });
    const all = KIND === "pages" ? PAGES : KIND === "games" ? await p.evaluate(() => [...__quest.games]) : Array.from({ length: 40 }, (_, i) => "road " + (i + 1));
    for (const name of ONLY ?? all.filter((_, i) => i % parts === part)) {
      await p.evaluate(([kind, name]) => { const q = __quest, [n, v] = name.split(" "); q.closeAll(); if (kind === "games") return q.play(n, q.words.filter((w) => w.emoji).slice(0, 60), undefined, 5); if (kind === "roads") return void q.path(+v - 1); q.setRoute(n === "world" ? +v : 40); if (n === "station") return q.openStation(+v); q.hub(); if (n !== "hub") q.engage(n); }, [KIND, name]);
      let right = 0, on = false; for (let i = 0; i < (KIND === "pages" ? 5 : KIND === "games" ? 26 : 22); i++) {
        await wait(KIND === "pages" ? 200 : 120);
        if (KIND === "games") { const s = await p.evaluate(() => { const c = __quest.session(); try { if (c && !c.over) { if (c.scene.listening?.()) c.scene.resume(); c.scene.solve?.(); } } catch (e) { console.error("solve " + e.message); } return { on: !!c, right: c?.correct ?? 0 }; }); on ||= s.on; right = Math.max(right, s.right); if (right > 1 && i > 8) break; }
        if (KIND === "roads") { on ||= !!(await p.locator("[data-path] canvas").count()); if (on) await p.keyboard[i % 6 === 5 ? "up" : "down"](i % 2 ? "ArrowRight" : "ArrowUp").catch(() => {}); }
      }
      await shot(name); const paint = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].filter((e) => e.getClientRects().length && e.width > 200).sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!c) return -1; const t = document.createElement("canvas"); t.width = t.height = 16; const g = t.getContext("2d"); g.drawImage(c, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + "," + (d[i + 1] >> 4) + "," + (d[i + 2] >> 4)); return s.size; });
      const w = await fine(), empty = KIND !== "pages" && (!on || paint < 6); say(!w && !empty, name, w || (empty ? `nothing is painted (${paint})` : KIND === "games" ? `${right} right` : ""));
    }
  }
  console.log(`old-phone ${KIND}: ${n} looks, ${bad} faults`); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("BAD  stopped: " + e.message.slice(0, 400)); process.exit(1); });
