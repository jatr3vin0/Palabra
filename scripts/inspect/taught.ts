// @ts-nocheck: a small tool run by bun, not a part of the app
/**
 * THE GENTLE START, MEASURED (bible §12, step 5i): a player who knows no Spanish walks the whole journey, a road and then three games at every stop, one word in seven wrong.
 *   bun scripts/inspect/taught.ts [levels per game = 1] [stops = 41]
 * Must be 0: words asked that he had never been shown · orders of a game he had never been shown · lessons longer than MAX things. Also: how many words he has met at each stop,
 * which of the 55 games explain themselves without a picture or a recording, and how much of every road's first lines he already knows.
 */
const mem = new Map<string, string>(); let clock = Date.parse("2026-01-05T17:00:00Z"); Date.now = () => clock;
Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } });
const { lessonFor, readyPhrases, howWords, HOW, roadPlan } = await import("../../src/quest/lesson");
const st = await import("../../src/quest/store"); const { GAMES } = await import("../../src/quest/games"); const { isNew } = await import("../../src/quest/srs");
const { STATIONS } = await import("../../src/quest/stations"); const { stationGames } = await import("../../src/quest/kits"); const { ALL_WORDS } = await import("../../src/quest/words"); const { pieces } = await import("../../src/quest/gloss");
const { clips } = (await import("../../public/voice-clips/manifest.json")).default as unknown as { clips: Record<string, Record<string, string>> }; const heard = new Set(Object.values(clips).flatMap((c) => Object.keys(c)));
const roadLines = (await import("../link/road-lines.json")).default as unknown as Record<string, string[]>;
const LV = +(process.argv[2] ?? 1), STOPS = +(process.argv[3] ?? 41), MAX = 8, S = st.S(), met = () => ALL_WORDS.filter((w) => !isNew(st.rec(w.id))).length;
const bad: string[] = []; let asked = 0, blind = 0, strangers = 0, wrong = 0, games = 0; const rnd = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
// 1. every game tells how it is played, in words that have a picture and a recording
for (const g of GAMES) { if (g.exam) continue; const h = howWords(g.id); if (h.length < 2 || h.length !== (HOW[g.id] ?? "").split(", ").length) bad.push(`${g.id}: "${HOW[g.id]}" has a word that is not in the list`); for (const w of h) { if (!w.emoji) bad.push(`${g.id}: ${w.es} has no picture`); if (!heard.has(w.es)) bad.push(`${g.id}: ${w.es} has no recording`); } }
// 2. the journey
const meet = (l: ReturnType<typeof lessonFor>) => { if (!l) return 0; const n = l.basics.length + l.items.length; if (l.basics.length) S.basics = 1; if (n > MAX) bad.push(`${l.id}: a lesson of ${n} things`); for (const w of [...l.basics, ...l.items]) st.markSeen(w.id); clock += n * 5000 + 6000; return n; };
let recent: string[] = [];
const ask = (n: number) => { const avoid = recent.slice(-4); let ws = st.pickWords(n, st.pool(), avoid); if (ws.length < n) ws = st.pickWords(n); recent.push(ws[0]?.id); /* as engine.ts round() does */ if (!ws.length) return; asked++; if (isNew(st.rec(ws[0].id))) { blind++; if (blind < 12) bad.push(`asked before it was shown: ${ws[0].es}`); } strangers += ws.slice(1).filter((w) => isNew(st.rec(w.id))).length; const ok = rnd() > 1 / 7; if (!ok) wrong++; st.record(ws[0].id, ok); clock += 6000; };
const row: string[] = [];
for (let i = 0; i < STOPS; i++) {
  if (i < 40) {
    const n = meet(lessonFor(`camino${i}`, { road: i })), own = roadPlan(i).words.map((x) => ALL_WORDS.find((w) => w.es === x)).filter((w): w is (typeof ALL_WORDS)[number] => !!w), lines = (roadLines[i + 1] ?? []).slice(0, 12);
    const know = lines.flatMap((l) => pieces(l)).filter((p) => p.word), k0 = know.filter((p) => !isNew(st.rec(p.word!.id))).length;
    for (let t = 0; t < 5; t++) { for (const w of own.slice(t * 2, t * 2 + 2)) st.markSeen(w.id); for (const w of own.slice(t * 2, t * 2 + 2)) { st.record(w.id, rnd() > 1 / 7); clock += 20000; } ask(3); }
    row.push(`${i + 1}: lesson ${n}, first lines known ${know.length ? Math.round((100 * k0) / know.length) : 100}%`);
  }
  S.route = i; let li = 0;
  for (let lv = 1; lv <= LV; lv++) for (const g of stationGames(STATIONS[i]).slice(0, 3)) {
    const l = lessonFor(g, {}); li += meet(l); games++; S.told = { ...S.told, [g]: (S.told?.[g] ?? 0) + (l?.how.length ? 1 : 0) };
    for (const w of howWords(g)) if (isNew(st.rec(w.id)) && !l?.how.length) bad.push(`stop ${i + 1} ${g}: "${w.es}" was never shown`);
    for (let q = 0; q < 12; q++) ask(4);
  }
  readyPhrases((t) => heard.has(t)); const ph = (await import("../../src/quest/words")).PHRASES;
  row[row.length - 1] += `, ${/^ph-/.test(ph[0].id) ? 0 : ph.length} sentences`; if (i === 2) console.log("sentences at stop 3:", ph.slice(0, 12).map((p) => p.es).join(" · "));
  row[row.length - 1] += `, games +${li}, met ${met()} of ${st.pool().length}`; clock += (i % 2 ? 20 : 3) * 3600e3;
}
console.log(row.join("\n")); console.log(`${games} games, ${asked} questions, ${wrong} wrong; asked before it was shown: ${blind}; strangers among the wrong answers: ${strangers}`); console.log(bad.length ? "FAULTS\n" + [...new Set(bad)].join("\n") : "0 faults");
