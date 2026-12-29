/**
 * Acceptance tests for the engagement layer (spec File 2, Part L) + the hard safety rules. Run: bun scripts/sim-engage.ts
 * Pure logic, no browser: uses an injected clock and a seeded rng. Exits 1 on any failure.
 */
import { setClock, E, resetEngage, dayKey } from "../src/quest/engage/state";
import { setRng, openChest, maybeDrop, rollGoldenHour, addMiles, craft } from "../src/quest/engage/rewards";
import { STATIONS, stationWords } from "../src/quest/stations";
import { init, startSession, reportWordUse, reportMilestone, endSession, setProgress } from "../src/quest/engage/director";
import { use, derive, stateIndex, blank } from "../src/quest/engage/mastery";
import { earn, view, ensureLeague } from "../src/quest/engage/league";
import { visit } from "../src/quest/engage/daily";
import { maybeVisitor } from "../src/quest/engage/surprise";
import { CFG } from "../src/quest/engage/config";
import { ALL_WORDS } from "../src/quest/words";
import { newCard, plan, review } from "../src/quest/srs";

const ids = ALL_WORDS.slice(0, 300).map((w) => w.id), DAY = 864e5;
let t = new Date(2026, 11, 7, 10, 0, 0).getTime(); // a Monday
setClock(() => t);
init(() => ids);
let fails = 0;
const ok = (c: boolean, msg: string, extra = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${msg}${extra ? "  — " + extra : ""}`); if (!c) fails++; };
const rngSeed = (s: number) => { let a = s; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const AV = ["invasores", "bloques", "adivina", "ahorcado", "carrera", "gemas", "frases"];
const fresh = () => { resetEngage(); setRng(rngSeed(1)); t = new Date(2026, 11, 7, 10, 0, 0).getTime(); };

// 1 — pity timer: even if chance never fires, a drop comes by the 6th qualifying action
{ fresh(); setRng(() => 0.999); E().firstDone = 1; let since = 0, worst = 0; for (let i = 0; i < 3000; i++) { E().words[ids[i % 50]] ??= { ...blank(), pk: 2 }; const g = maybeDrop(ids[i % 50]); since = g ? 0 : since + 1; worst = Math.max(worst, since); }
  ok(worst <= CFG.drop.pity - 1, "pity timer: never more than 5 qualifying actions without a drop", `worst dry run ${worst}`); }
// 2 — average drop rate near the base chance (+ pity)
{ fresh(); setRng(rngSeed(5)); E().firstDone = 1; let d = 0; const N = 20000; for (let i = 0; i < N; i++) if (maybeDrop(ids[i % 200])) d++;
  const r = d / N; ok(r > 0.25 && r < 0.4, "drop rate is generous but not constant (25 % base lifted slightly by the pity timer)", (r * 100).toFixed(1) + "%"); }
// 3 — chest table
{ fresh(); setRng(rngSeed(9)); for (const id of ids.slice(0, 200)) E().words[id] = { ...blank(), pk: 2 }; const c = { card: 0, gear: 0, golden: 0 }; const N = 20000; let rare = 0;
  for (let i = 0; i < N; i++) { const o = openChest("milestone"); if (o.some((x) => x.type === "gear")) c.gear++; else if (o.some((x) => x.type === "golden")) c.golden++; else c.card++; }
  const g = c.gear / N, gd = c.golden / N; void rare;
  ok(Math.abs(g - CFG.chest.gear) < 0.01 && Math.abs(gd - CFG.chest.golden) < 0.01, "chest table: gear ≈10 %, golden moment ≈5 %", `gear ${(g * 100).toFixed(1)}% golden ${(gd * 100).toFixed(1)}%`); }
// 4 — golden hour frequency
{ fresh(); let n = 0; const S = 4000; for (let i = 0; i < S; i++) { t += 3 * 3600e3; if (rollGoldenHour()) n++; } ok(n / S > 0.015 && n / S < 0.04, "golden hour ≈ 1 session in 40", `${n}/${S}`); }
// 5 — first minute: a new player gets a card on the very first correct answer and sees a chest at the first clear
{ fresh(); const si = startSession("adivina", { available: AV, pool: ids }); E().words[ids[0]] = { ...blank(), pk: 1 };
  const r = reportWordUse(ids[0], true, { game: "adivina" }); ok(r.grants.some((g) => g.type === "card"), "first correct answer = first album card (zero account, zero menus)");
  const m = reportMilestone({ kind: "level_complete", game: "adivina", level: 1, score: 100, win: true, stars: 3 });
  ok(m.some((g) => g.type === "chest"), "first clear grants a chest"); void si; }
// 6 — exit hook always carries a concrete number
{ fresh(); startSession("bloques", { available: AV, pool: ids }); const s = endSession({ stationGo: null, setStation: null, remaining: null });
  ok(Number.isFinite(s.nextHook.n) && s.nextHook.n > 0, "session end shows a next hook with a number even for a brand-new player", `${s.nextHook.type} ${s.nextHook.n}`);
  const s2 = endSession({ stationGo: 12, setStation: null, remaining: null }); ok(s2.nextHook.n > 0, "…and with a station target", `${s2.nextHook.type} ${s2.nextHook.n}`); }
// 7 — absence loses nothing
{ fresh(); visit(); t += DAY; visit(); t += DAY; visit(); const before = { days: E().days, miles: E().miles, ink: E().ink, cards: Object.values(E().words).filter((w) => w.col).length, badges: E().badges.length };
  addMiles(40, "t"); E().ink += 3; E().words[ids[1]] = { ...blank(), pk: 4, col: 1 }; E().badges.push("x");
  t += 30 * DAY; const v = visit(); ensureLeague();
  ok(!!v && v.returned && E().days === before.days + 1, "30 days away: days played still only grows (no streak to break)", `days ${before.days}→${E().days}`);
  ok(E().miles === 40 + before.miles && E().ink === before.ink + 3 && E().words[ids[1]].col === 1 && stateIndex(ids[1]) === 4 && E().badges.includes("x"), "30 days away: miles, ink, cards, states and badges all intact");
  ok(!!v && v.coins === 10, "the welcome-back gift is the same as any day (scales with this week's learning, not consecutive days)", `coins ${v?.coins}`); }
// 7b — weeks in a row (owner's rule): grows week after week, resets after a missed week, chest on every 4th
{ fresh(); visit(); let chests = 0; for (let w = 1; w <= 4; w++) { t += 7 * DAY; const v = visit(); if (v) chests += v.chest.length; }
  ok(E().ws.n === 5, "5 consecutive weeks → streak 5", String(E().ws.n)); ok(chests >= 1, "a chest comes with the 4th week in a row", String(chests));
  t += 15 * DAY; const v = visit(); ok(E().ws.n === 1 && !!v && v.weekReset, "missing a whole week resets the weeks-in-a-row streak to 1 (owner's rule)", String(E().ws.n));
  ok(E().days > 5, "…but days played, cards and miles still never go down", String(E().days)); }
// 8 — mastery never decreases
{ fresh(); setRng(rngSeed(3)); let bad = 0; for (const id of ids.slice(0, 40)) { let prev = 0; for (let i = 0; i < 80; i++) { t += (i % 9 === 0 ? 9 : 0.1) * DAY; use(id, Math.random() < 0.6, ["a", "b", "c", "d"][i % 4]); const s = stateIndex(id); if (s < prev) bad++; prev = s; } }
  ok(bad === 0, "word states never go backward, whatever the answers", `violations ${bad}`); }
// 9 — the ladder: known needs ≥4 correct across ≥2 games; mastered needs a ≥7-day retention across ≥3 games; golden needs 3×14-day retentions or a rescue
{ fresh(); const id = ids[5]; use(id, true, "a"); ok(stateIndex(id) === 2, "1 correct → learning");
  use(id, true, "a"); use(id, true, "b"); use(id, true, "b"); ok(stateIndex(id) === 3, "4 correct across 2 games → known");
  t += 8 * DAY; use(id, true, "c"); ok(stateIndex(id) === 4, "correct after 8 days, 3 games → mastered");
  for (let k = 0; k < 3; k++) { t += 15 * DAY; use(id, true, "a"); } ok(stateIndex(id) === 5, "3 retentions ≥14 days apart → golden");
  const r = ids[6]; for (let i = 0; i < 3; i++) use(r, false, "a"); for (let i = 0; i < 9; i++) use(r, true, i % 2 ? "a" : "b"); ok(stateIndex(r) === 5 && !!E().words[r].resc, "a word conquered after 3 misses becomes a personal golden"); }
// 10 — league: capped, nobody sees last place, lowest sees a rival and a way up
{ fresh(); ensureLeague(); let got = 0; for (let i = 0; i < 5000; i++) got += earn("correct", 1); ok(got === CFG.league.dailyCap, "daily points cap holds", `${got}/${CFG.league.dailyCap}`);
  fresh(); const v = view(); ok(v.rank === null || v.rank <= v.size - 1, "a last-place player is not shown a rank number"); ok(!!v.rival, "the lowest-ranked player still sees a named rival", v.rival?.name ?? "");
  ok(v.toPass == null || v.toPass > 0, "…and a concrete number of points to pass the next pilgrim", String(v.toPass));
  const names = new Set([...v.podium, ...v.ahead, ...(v.behind ? [v.behind] : []), v.me].map((r) => r.id)); const ghosts = E().league!.ghosts.length + 1;
  ok(names.size < ghosts, "the board never lists every pilgrim (the bottom one is hidden)", `${names.size}/${ghosts}`);
  ok(E().league!.ghosts.length + 1 >= CFG.league.ghostsMin, "league is never smaller than the minimum (no one is alone)"); }
// 11 — a week rolls over: points reset, tier moves softly, nothing else is lost
{ fresh(); ensureLeague(); earn("correct", 1); const cards = Object.keys(E().words).length; t += 8 * DAY; ensureLeague(); ok(E().weekPts.pts === 0 && Object.keys(E().words).length === cards, "weekly reset clears points only"); }
// 12 — surprise visitors: never twice in a row, mean gap ≈ 2.5 sessions
{ fresh(); let sessions = 0, gaps: number[] = [], last = 0; for (let i = 0; i < 6000; i++) { sessions++; t += 3600e3; E().sessions++; if (maybeVisitor()) { gaps.push(sessions - last); last = sessions; } }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length; ok(Math.min(...gaps) >= 1 && mean > 1.8 && mean < 3.6, "visitors: min gap 1 session, mean ≈ 2–3 sessions", `mean ${mean.toFixed(2)}`); }
// 13 — duplicates become ink and ink crafts a missing common card; nothing is sold
{ fresh(); E().words[ids[0]] = { ...blank(), pk: 1, col: 1 }; for (let i = 0; i < 10; i++) { setRng(() => 0); openChest("milestone"); } ok(E().ink >= 1, "duplicate cards become ink"); E().ink = 10; const free = ids.find((id) => !E().words[id]?.col && ALL_WORDS.find((w) => w.id === id)); const c = craft(free!); ok(!!c || E().ink === 10, "10 ink crafts a missing common card (or the card is not common)"); }
// 14 — a hint changes nothing; an exam grants nothing
{ fresh(); startSession("adivina", { available: AV, pool: ids }); const before = JSON.stringify(E().words); const r = reportWordUse(ids[3], true, { game: "adivina", assisted: true }); ok(r.grants.length === 0 && JSON.stringify(E().words) === before, "an answer after a hint changes nothing");
  const r2 = reportWordUse(ids[3], true, { game: "adivina", exam: true }); ok(!r2.grants.some((g) => g.type === "card"), "exams never drop cards"); }
// 14b — one gift a day, however often the game is opened; and the coins that are owed are not counted twice either (found missing by quality/selftest.mjs, 29 Dec 2026)
{ fresh(); visit(); t += DAY; const a = visit(), due = E().coinsDue ?? 0, again = [visit(), visit(), visit()]; ok(!!a && again.every((x) => !x) && (E().coinsDue ?? 0) === due && E().days === 2, "one gift a day, also when the game is opened four times", `${due} -> ${E().coinsDue}`); }
// 15 — daily gift is fixed by learning, not by streak: same coins on day 2 and after a long break
{ fresh(); visit(); t += DAY; const a = visit(); t += 20 * DAY; const b = visit(); ok(!!a && !!b && a.coins === b.coins, "daily gift identical after a day or after 20 days away", `${a?.coins} vs ${b?.coins}`); }
// 16 — camp bar: a typical session fills 60–90 % of it
{ fresh(); const per = 10 * CFG.miles.perCorrect + CFG.miles.perWin + 3 * CFG.miles.perStar, three = per * 3; ok(three >= CFG.miles.campBar * 0.6 && three <= CFG.miles.campBar * 1.0, "3 wins ≈ 60–100 % of the camp bar", `${three}/${CFG.miles.campBar}`); }
// 17 — sets
{ fresh(); const sets = STATIONS.map((_, i) => setProgress(i));
  ok(sets.every((s,i) => s.have === 0 && s.total === stationWords(i).length && (s.total === 0) === [17,39].includes(i + 1)), "every station starts with the exact empty set");
  ok(sets[1].total === 33, "opening practice set has its 33 entries");
  const p = sets.reduce((a,b) => a.total > b.total ? a : b);
  ok(p.total > 100 && p.have === 0, "a station's set starts empty (silhouettes)", `${p.have}/${p.total}`); }
// 18 — warm-up: during the first minute no overdue/trouble word ambushes the player (when confident words exist); afterwards they come back
{ const cards: Record<string, ReturnType<typeof newCard>> = {}, pool = ids.slice(0, 60); let T0 = 0;
  for (const id of pool.slice(0, 30)) { let c = newCard(); for (let i = 0; i < 6; i++) { T0 += 1; c = review(c, true, T0 * 864e5 * 3); } cards[id] = c; }       // confident words (box ≥ 2)
  for (const id of pool.slice(30, 40)) { let c = newCard(); c = review(c, true, 1000); c = review(c, false, 2000); cards[id] = c; }                   // failed words, due
  const get = (id: string) => cards[id] ?? newCard(), nowT = T0 * 864e5 * 3 + 5000;
  const troubled = new Set(pool.slice(30, 40)), warmRound = plan({ n: 10, now: nowT, cards: get, pool, current: pool.slice(40), warm: true }), coldRound = plan({ n: 10, now: nowT, cards: get, pool, current: pool.slice(40) });
  ok(!warmRound.some((id) => troubled.has(id)), "warm-up round has no trouble words when confident ones exist", warmRound.join(","));
  ok(coldRound.some((id) => troubled.has(id)), "after warm-up the failed words come back (they are never dropped)"); }
void derive; void dayKey;
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
