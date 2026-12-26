// THE INSPECTOR for the music: every place of the app, all 55 games and all 40 roads get their own piece; it stays far under the voice, stops when switched off or when the app is left.
//   QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/music.cjs [part/of]
const { chromium } = require("playwright"); const [a, n] = (process.argv[2] || "0/1").split("/").map(Number);
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); const x = await b.newContext({ viewport: { width: 741, height: 323 }, hasTouch: true, isMobile: true }); const p = await x.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); await p.goto(process.env.QUEST_URL); await p.waitForFunction(() => window.__quest); await p.touchscreen.tap(5, 5);
  const Q = (f, v) => p.evaluate(f, v), st = () => Q(() => __quest.music()), wait = (ms) => p.waitForTimeout(ms); let bad = 0; const used = {};
  await Q(() => { const q = __quest, s = q.save(); s.gender = "boy"; s.muted = true; s.coins = 900; for (let i = 0; i < 12; i++) q.learn(i); q.unlockAll?.(); q.closeAll(); q.hub(); });
  const settle = async (want) => { let s; for (let i = 0; i < 60; i++) { await wait(100); s = await st(); if (s.place === want && s.name && s.own > 0.2) break; } return s; };
  const look = async (label, want) => { const s = await settle(want); await wait(250); const t = await st(); const why = s.place !== want ? `place is "${s.place}"` : !s.name ? "no music" : t.sec <= s.sec ? "stands still" : t.level > 0.26 ? "too loud" : t.open.length > 2 ? "too many open" : ""; if (why) bad++; (used[t.name] ??= []).push(label); console.log(`${label.padEnd(14)} ${String(t.name).padEnd(10)} ${why ? "BAD: " + why : "ok"}`); };
  if (a === 0) {
    await look("map", "map");
    for (const [k, want] of [["palace", "palace"], ["shop", "palace"], ["cross", "cross"], ["celeste", "city"]]) { await Q((k) => { __quest.closeAll(); __quest.hub(); __quest.engage(k); }, k); await look(k, want); }
    await Q(() => { __quest.closeAll(); __quest.hub(); }); await look("map again", "map");
    // the voice on top: while somebody speaks the music is almost gone, afterwards it comes back
    const before = (await st()).level; await Q(() => __quest.tell("hola")); let low = 1, seen = false; for (let i = 0; i < 40; i++) { await wait(60); const s = await st(); if (s.ducked) { seen = true; low = Math.min(low, s.level); } } await wait(3200); const after = (await st()).level;
    const ok = seen && low < 0.1 && after > 0.22; if (!ok) bad++; console.log(`voice          before ${before.toFixed(2)} · while speaking ${low.toFixed(2)} · after ${after.toFixed(2)} ${ok ? "ok" : "BAD"}`);
    // leaving the app and coming back
    const set = (v) => Q((v) => { Object.defineProperty(document, "visibilityState", { value: v, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, v);
    const s1 = await st(); await set("hidden"); await wait(300); const s2 = await st(); await set("visible"); const s3 = await settle("map"); const ok2 = !s2.name && !!s3.name && (s3.name !== s1.name || s3.sec >= s1.sec - 1); if (!ok2) bad++; console.log(`left the app   ${s2.name ? "BAD: still playing" : "quiet"} · back: ${s3.name} at ${s3.sec.toFixed(1)} s (was ${s1.name} ${s1.sec.toFixed(1)}) ${ok2 ? "ok" : "BAD"}`);
  }
  const games = await Q(() => __quest.games.map((g) => g.id ?? g)), jobs = [...games.map((g) => ["game", g]), ...Array.from({ length: 40 }, (_, k) => ["road", k])].filter((_, i) => i % n === a);
  for (const [k, v] of jobs) { await Q(([k, v]) => { const q = __quest; q.closeAll(); if (v === "aventura") q.pickLevel(0, 0); else if (k === "game") q.play(v, undefined, undefined, 1); else q.path(v, true); }, [k, v]); await look(`${k} ${v}`, `${k}:${v}`); if (k === "road") await Q(() => { __quest.closeAll(); __quest.hub(); }); }
  console.log(`MUSIC ${a}/${n}: ${jobs.length} games and roads, ${bad} with something to look at · errors ${errs.length} ${errs.slice(0, 3).join(" | ")}`); console.log(Object.entries(used).map(([k, v]) => `${k} ${v.length}`).join(" · ")); await b.close();
})();
