// ONE THING TO DO AT A TIME. 30 Dec 2026, the owner's own first evening: "How do I know whether I should go to the arrow or pick one of the three options" ... "gray out the other two, and only make the first one visible ... once it finishes at least one level, it can click on the second one".
//   node scripts/inspect/one-by-one.cjs stops [p|l]     at all 41 stops: one green game, the others grey and shut until a level of the one before is won, then the road; the map's arrow, the big button and the card name the same thing
//   node scripts/inspect/one-by-one.cjs evening [p|l]   a new player, only with the finger: "Empezar", the three games of the city, then the first road; what his thumbs do there is still taught, and no lesson is overloaded
const { chromium } = require("playwright"), fs = require("fs"), KIND = process.argv[2] || "stops", V = process.argv[3] || "p", U = process.env.QUEST_URL, SH = process.env.SHOTS, SIZE = V === "l" ? { width: 852, height: 393 } : { width: 393, height: 852 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0, n = 0; const say = (ok, name, why = "") => { n++; if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", name, why); };
/** The place a child touches in the little lesson: the button that is asked, the right picture, or "¡Jugar!". */
const finger = () => { const m = document.querySelector("[data-meet]"); if (!m) return null; const n = m.dataset.now || m.querySelector("[data-now]")?.dataset.now || "", kind = m.dataset.meet; let el = null; if (kind === "basics") { el = m.querySelector(`[aria-label="${n}"]`); if (!el) return null; } else if (kind === "see") el = m.querySelector("[data-word]"); else if (kind === "recap" || kind === "find") el = [...m.querySelectorAll("[data-match],[data-find]")].find((e) => (e.dataset.match ?? e.dataset.find) === n); el ||= [...m.querySelectorAll("button")].find((e) => /jugar|play|go/i.test(e.getAttribute("aria-label") || e.textContent)) || [...m.querySelectorAll("button")].pop(); const r = el?.getBoundingClientRect(); return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2, kind, n] : null; };
const quiet = () => { HTMLMediaElement.prototype.play = function () { setTimeout(() => { this.dispatchEvent(new Event("playing")); setTimeout(() => { this.onended && this.onended(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 60); }, 5); return Promise.resolve(); }; };
(async () => {
  const b = await chromium.launch(), x = await b.newContext({ viewport: SIZE, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await x.newPage(), errs = []; p.setDefaultTimeout(15000); p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
  const shot = async (name) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: `${SH}/${V}-${name}.png` }); } };
  await p.addInitScript(quiet); await p.goto(U); await p.waitForFunction(() => window.__quest);
  const card = () => p.evaluate(() => { const c = document.querySelector("[data-station-id]"); return c && { id: c.dataset.stationId, games: [...c.querySelectorAll("[data-game]")].map((e) => ({ id: e.dataset.game, shut: "shut" in e.dataset, green: e.classList.contains("pal-next"), level: +e.dataset.level })), road: [...c.querySelectorAll("button")].find((e) => /Camino/.test(e.textContent))?.classList.contains("pal-next"), told: !!c.querySelector("[data-line^='Gana tres juegos']"), lamps: +(c.querySelector("[data-wins]")?.dataset.wins ?? -1) }; });
  if (KIND === "stops") {
    const stops = await p.evaluate(() => __quest.stations.map((s) => s.id));
    const covered = new Set();
    for (let i = 0; i < stops.length; i++) {
      const last = i === stops.length - 1, why = []; await p.evaluate((i) => { const q = __quest; q.fresh(0); const s = q.save(); Object.assign(s, { route: i, stage: i > 7 ? 1 : 0, basics: 1, stops: {}, cleared: {} }); q.closeAll(); q.setRoute(i); q.hub(); }, i); await wait(120);
      for (let won = 0; won <= 3; won++) {
        await p.evaluate((i) => { __quest.closeAll(); __quest.openStation(i); }, i); await p.waitForSelector(`[data-station-id="${stops[i]}"]`); await wait(60); const c = await card(), G = c.games;
        if (G.length !== 3) why.push(G.length + " games"); const free = won === 3, want = G.map((_, k) => !free && k > won), green = G.map((_, k) => !free && k === won);
        if (G.some((g, k) => g.shut !== want[k])) why.push(`after ${won} won: shut ${G.map((g) => +g.shut).join("")}, it should be ${want.map(Number).join("")}`);
        if (!(free && last) && G.some((g, k) => g.green !== green[k])) why.push(`after ${won} won: green ${G.map((g) => +g.green).join("")}`);
        if (!last && (!!c.road !== free || c.told === free || c.lamps !== won)) why.push(`after ${won} won: road ${c.road}, explained ${c.told}, lamps ${c.lamps}`);
        if (i % 20 === 0) await shot(`${stops[i]}-${won}`);
        if (won === 0 && G.some((g) => g.shut)) { // a tap on a grey one: nothing opens, he hears why
          await p.evaluate(() => { __quest.captions && (window.__cap = [...(__quest.captions ?? [])]); }); await p.locator("[data-shut]").first().tap({ force: true }); await wait(160); const on = await p.evaluate(() => ({ meet: !!document.querySelector("[data-meet]"), screen: document.body.dataset.screen, card: !!document.querySelector("[data-station-id]") })); if (on.meet || on.screen === "play" || !on.card) why.push("a grey game opens"); if (i === 0) await shot("ciudad-grey");
        }
        const next = await p.evaluate(() => { __quest.closeAll(); return null; }); await wait(90); const btn = await p.evaluate(() => { const e = document.querySelector("[data-next]"); return e && { kind: e.dataset.next, label: e.getAttribute("aria-label") }; });
        if (btn && !(free && last) && btn.kind !== (free ? "road" : "game")) why.push(`after ${won} won the big button says ${btn.kind}`); if (!btn) why.push("no big button on the map"); void next;
        if (won < 3) await p.evaluate(([id, g]) => { const s = __quest.save(); s.cleared[`${id}|${g}|1`] ??= 1; s.stops[id] = (s.stops[id] ?? 0) + 1; return Object.keys(s.cleared); }, [stops[i], G[won].id]);
      }
      // An imported save with level 1 and 8, but no 2, must never offer 9 in Otra vez.
      await p.evaluate(i => {
        const q = __quest, s = q.save(), id = q.stations[i].id;
        for (const key of Object.keys(s.cleared)) if (key.startsWith(id + "|") && key.endsWith("|1")) s.cleared[key.slice(0,-1)+"8"] = 3;
        q.openStation(i);
      }, i);
      await p.waitForSelector(`[data-station-id="${stops[i]}"]`);
      const menus = await p.evaluate(() => [...document.querySelectorAll("[data-station-id] [data-game]")].map(b => ({
        game: b.dataset.game, level: b.dataset.level, replay: [...b.parentElement.querySelectorAll("details button")].map(r => r.getAttribute("aria-label")),
      })));
      for (const m of menus) {
        covered.add(m.game);
        if (m.level !== "2" || m.replay.join() !== "Nivel 1") why.push(m.game + " offered " + m.level + " and " + m.replay.join());
      }
      const w = errs.splice(0); say(!why.length && !w.length, `stop ${i + 1} ${stops[i]}`, [...why, ...w].slice(0, 4).join(" | "));
    }
    say(covered.size === 55, "Replay menu checked for every game", covered.size);
    for (const gap of [0, 3, 4, 17, 30, 31, 32]) {
      await p.evaluate(gap => {
        const q = __quest;
        q.closeAll(); q.hub();
        q.save().lv = {};
        for (let i = 0; i < 32; i++) if (i !== gap) q.save().lv[Math.floor(i/4) + "-" + i%4] = 2;
        q.launch("aventura");
      }, gap);
      await p.waitForSelector("[data-adventure-level]");
      const levels = await p.evaluate(() => [...document.querySelectorAll("[data-adventure-level]:enabled")].map(b => +b.dataset.adventureLevel));
      say(levels.length === Math.min(32, gap + 1) && levels.every((n,i) => n === i), "Adventure first gap " + gap, levels.join());
      await p.evaluate(() => __quest.closeAll());
      await p.waitForSelector("[data-adventure-level]", {state:"detached"});
    }
  } else {
    await p.locator('.pal-title button:has-text("Soy una niña")').tap(); await p.locator('.pal-title button:has-text("Empezar")').tap();
    const order = [], words = []; let now = null, at = Date.now(), road = false, seen = "";
    while (Date.now() - at < 240e3) {
      const s = await p.evaluate(() => { const c = window.__quest?.session?.(); return { screen: document.body.dataset.screen ?? "", meet: document.querySelector("[data-meet]")?.dataset.meet, id: c?.def?.id, over: !!c?.over, road: !!document.querySelector("[data-path] canvas"), next: document.querySelector("[data-next]")?.dataset.next, stage: document.querySelector("[data-stage]")?.dataset.stage }; });
      const key = [s.screen, s.meet, s.id, s.stage].join(" "); if (key !== seen) { seen = key; if (process.env.TALK) console.log("     ", Math.round((Date.now() - at) / 1000) + " s", key, s.next ?? ""); }
      if (s.road && !s.meet) { road = true; await wait(1200); await shot("evening-road"); break; }
      if (s.meet) { const f = await p.evaluate(finger); if (f) { if (!now) { now = { basics: [], see: [], find: [] }; words.push(now); await shot("evening-lesson-" + words.length); } if (now[f[2]] && !now[f[2]].includes(f[3])) now[f[2]].push(f[3]); await p.touchscreen.tap(f[0], f[1]); } await wait(180); continue; }
      if (s.screen === "play" && s.id) { if (now) { order.push(s.id); now = null; } await p.evaluate(() => { const c = __quest.session(); if (!c || c.over) return; if (c.scene.listening?.()) c.scene.resume(); if (c.correct < 1) c.scene.solve?.(); else if (c.progress < c.goal) c.answer(true); else c.finish(true); /* the first answer by hand, the others at once: the games themselves are played by other tests */ }); await wait(120); continue; }
      const go = p.locator("[data-next]:visible").last(); if (await go.count()) { if (s.screen === "result") await shot("evening-won-" + order.length); await go.tap({ timeout: 2500 }).catch(() => {}); await wait(500); continue; }
      const any = p.locator("[data-stage] button:visible").last(); if (await any.count()) await any.tap({ timeout: 2500 }).catch(() => {}); await wait(300);
    }
    const w = errs.splice(0); console.log("      games " + order.join(" > ") + " · lessons " + words.map((w) => `[${w.basics.join(" ")}] ${w.see.join(" ")}`).join(" / "));
    say(!w.length, "no error on the way", w.join(" | ")); say(order.join() === "parejas,conecta,bandejas", "\"Empezar\" leads to the three games of the city, one after the other", order.join(" > ")); say(road, "then the first road runs");
    const l = words[words.length - 1]; say(words.length === 4 && l?.basics.join() === "derecha,izquierda,salta,abre", "before his first road he still learns what his thumbs do", l?.basics.join(" ")); say(words.every((w) => w.see.length + w.basics.length <= 6), "never more than six new words in a lesson", words.map((w) => w.see.length + w.basics.length).join(" ")); say(words[0]?.see.length > 0, "the very first game shows its words before it asks them", words[0]?.see.join(" "));
  }
  console.log(`one-by-one ${KIND} ${V}: ${n} looks, ${bad} faults`); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("BAD  stopped: " + e.message.slice(0, 400)); process.exit(1); });
